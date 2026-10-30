from __future__ import annotations

import datetime as dt
import re
from dataclasses import dataclass

from parchi_extraction.anchor.gate import Anchor, Anchored, anchor_value
from parchi_extraction.geometry import Box
from parchi_extraction.tokens import DetectedToken, Haystack, reading_lines

MONTHS = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}  # fmt: skip

GAP = "[ ]?"

ENDS = r"(?=$|[^\d]|\d{1,2}:\d{2})"

CLOCK = re.compile(r"\d{1,2}:\d{2}(?::\d{2})?")

NUMERIC = re.compile(
    rf"(?<![\d/.\-])(\d{{1,2}}){GAP}([/.\-]){GAP}(\d{{1,2}}){GAP}\2{GAP}(\d{{2,4}}){ENDS}(?![/.\-])"
)
DAY_THEN_MONTH = re.compile(
    rf"(?<![\dA-Za-z])(\d{{1,2}})[ \-]?([A-Za-z]{{3,9}})\.?[ \-,]{{0,2}}(\d{{2,4}}){ENDS}",
)
MONTH_THEN_DAY = re.compile(
    rf"(?<![\dA-Za-z])([A-Za-z]{{3,9}})\.?[ \-]?(\d{{1,2}})(?:st|nd|rd|th)?[ \-,]{{0,2}}(\d{{4}}){ENDS}",
)

CENTURY_PIVOT = 68

SAME_EPISODE_DAYS = 400

EARLIEST_YEAR = 1900
LATEST_YEAR = 2100


@dataclass(frozen=True)
class ProposedDate:
    text_verbatim: str
    label_verbatim: str
    on: dt.date
    ambiguous: bool
    page_index: int
    region: Box


@dataclass(frozen=True)
class ReadDate:
    text_verbatim: str
    label_verbatim: str
    on: dt.date
    ambiguous: bool
    anchor: Anchor


@dataclass(frozen=True)
class RefusedDate:
    proposal: ProposedDate
    reason: str
    detail: str


def _year(digits: str) -> int | None:
    value = int(digits)
    if len(digits) == 4:
        return value
    if len(digits) == 2:
        return 2000 + value if value <= CENTURY_PIVOT else 1900 + value
    return None


def _day_and_month(a: int, b: int) -> tuple[int, int, bool] | None:
    if a > 12 and b > 12:
        return None
    if a > 12:
        return a, b, False
    if b > 12:
        return b, a, False
    return a, b, a != b


def _build(day: int, month: int, year: int | None) -> dt.date | None:
    if year is None or not EARLIEST_YEAR <= year <= LATEST_YEAR:
        return None
    try:
        return dt.date(year, month, day)
    except ValueError:
        return None


def _from_numeric(match: re.Match[str]) -> tuple[dt.date, bool] | None:
    parts = _day_and_month(int(match.group(1)), int(match.group(3)))
    if parts is None:
        return None
    day, month, ambiguous = parts
    on = _build(day, month, _year(match.group(4)))
    return None if on is None else (on, ambiguous)


def _from_named(day_text: str, month_text: str, year_text: str) -> tuple[dt.date, bool] | None:
    month = MONTHS.get(month_text.lower().rstrip("."))
    if month is None:
        return None
    on = _build(int(day_text), month, _year(year_text))
    return None if on is None else (on, False)


def _through_clock(text: str, end: int) -> int:
    if end >= len(text) or not text[end].isdigit():
        return end
    clock = CLOCK.match(text, end)
    return clock.end() if clock else end


def _label(before: str) -> str:
    _, colon, tail = before.rpartition(":")
    if colon and tail.strip(" .-|"):
        return ""
    return before.strip(" :.-|")


def propose(tokens: list[DetectedToken]) -> list[ProposedDate]:
    proposals: list[ProposedDate] = []

    for line in reading_lines(tokens):
        haystack = Haystack.build(line)
        by_id = {t.id: t for t in line}
        seen: set[tuple[int, int]] = set()
        found: list[tuple[int, int]] = []

        for pattern in (NUMERIC, DAY_THEN_MONTH, MONTH_THEN_DAY):
            for match in pattern.finditer(haystack.text):
                if any(start < match.end() and match.start() < end for start, end in seen):
                    continue

                if pattern is NUMERIC:
                    parsed = _from_numeric(match)
                elif pattern is DAY_THEN_MONTH:
                    parsed = _from_named(match.group(1), match.group(2), match.group(3))
                else:
                    parsed = _from_named(match.group(2), match.group(1), match.group(3))

                if parsed is None:
                    continue

                start, end = match.start(), _through_clock(haystack.text, match.end())
                owners = haystack.owners_between(start, end)
                boxes = [by_id[i].box for i in owners if i in by_id]
                if not boxes:
                    continue

                region = boxes[0]
                for other in boxes[1:]:
                    region = region.union(other)

                seen.add((start, end))
                after = max((was for _, was in found if was <= start), default=0)
                found.append((start, end))
                on, ambiguous = parsed
                proposals.append(
                    ProposedDate(
                        text_verbatim=haystack.text[start:end].strip(),
                        label_verbatim=_label(haystack.text[after:start]),
                        on=on,
                        ambiguous=ambiguous,
                        page_index=line[0].page_index,
                        region=region,
                    )
                )

    return proposals


def read_dates(tokens: list[DetectedToken]) -> tuple[list[ReadDate], list[RefusedDate]]:
    admitted: list[ReadDate] = []
    refused: list[RefusedDate] = []

    for proposal in propose(tokens):
        outcome = anchor_value(
            proposal.text_verbatim,
            proposal.page_index,
            proposal.region,
            tokens,
        )
        if isinstance(outcome, Anchored):
            admitted.append(
                ReadDate(
                    text_verbatim=proposal.text_verbatim,
                    label_verbatim=proposal.label_verbatim,
                    on=proposal.on,
                    ambiguous=proposal.ambiguous,
                    anchor=outcome.anchor,
                )
            )
        else:
            refused.append(RefusedDate(proposal, outcome.reason.value, outcome.detail))

    return admitted, refused


def observed_on(dates: list[ReadDate]) -> dt.date | None:
    if not dates:
        return None

    days = sorted({d.on for d in dates})
    best: list[dt.date] = []

    for index, start in enumerate(days):
        window = [d for d in days[index:] if (d - start).days <= SAME_EPISODE_DAYS]
        denser = len(window) > len(best)
        as_dense_and_later = len(window) == len(best) and best and window[-1] > best[-1]
        if denser or as_dense_and_later:
            best = window

    return best[0] if best else None
