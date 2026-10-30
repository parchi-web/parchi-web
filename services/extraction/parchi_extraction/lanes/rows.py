from __future__ import annotations

import itertools
import re
import statistics
from dataclasses import dataclass

from parchi_extraction.anchor.gate import Anchor, Anchored, anchor_value
from parchi_extraction.geometry import Box
from parchi_extraction.tokens import (
    DetectedToken,
    fold,
    is_flat,
    is_word_gap,
    reading_lines,
    strip_spaces,
)

NUMBER = r"[<>≤≥]?\s?\d{1,3}(?:[,\d]{0,12})?(?:\.\d+)?"

VALUE_RE = re.compile(rf"^{NUMBER}$")

RANGE_TAIL = r"[%A-Za-zμ/.,()^\-\s]{0,16}"

RANGE_RE = re.compile(
    rf"^(?:{NUMBER})\s*(?:-|to|–)\s*(?:{NUMBER})\s*{RANGE_TAIL}$|^(?:[<>≤≥]\s?{NUMBER})$",
    re.IGNORECASE,
)

COLUMN_TOLERANCE = 0.03

COLUMN_QUORUM = 2

COLUMN_REACH_LINES = 3.0

COLUMN_GUTTER = 0.02

UNITS = {
    "%",
    "g/dl",
    "g/l",
    "mg/dl",
    "mg/l",
    "mg",
    "ug/dl",
    "μg/dl",
    "ng/ml",
    "ng/dl",
    "pg",
    "pg/ml",
    "fl",
    "iu/l",
    "u/l",
    "miu/l",
    "uiu/ml",
    "μiu/ml",
    "mmol/l",
    "umol/l",
    "μmol/l",
    "meq/l",
    "cells/ul",
    "cells/μl",
    "/ul",
    "/μl",
    "mil/ul",
    "mil/μl",
    "lakh/ul",
    "lakh/μl",
    "thou/ul",
    "10^3/ul",
    "10^6/ul",
    "mm/hr",
    "ml",
    "sec",
    "ratio",
}

FURNITURE = re.compile(
    r"\b(page|report|patient|name|age|sex|ref|referred|date|sample|collected|"
    r"registered|printed|address|phone|email|lab|laboratory|pathologist|"
    r"signature|method|interpretation|comment|note|end of|test\s+name|"
    r"results?|units?|reference|range|bio\.?\s*ref|dr|md|tests?\s+done)\b",
    re.IGNORECASE,
)

JOINED = re.compile(
    r"reportremarks|testsdone|labcode|referencerange|pleasecorrelate|"
    r"derivedfrom|endofreport|printedon|guidelines",
    re.IGNORECASE,
)

DEFINITION = re.compile(r"^[A-Z][A-Z/]{1,7}\s*-\s*\S+[\s,]\S")

CLASSIFICATION = {
    "desirable",
    "undesirable",
    "borderline",
    "borderlinehigh",
    "borderlinelow",
    "optimal",
    "nearoptimal",
    "aboveoptimal",
    "high",
    "veryhigh",
    "low",
    "verylow",
    "normal",
    "moderate",
    "severe",
    "risk",
    "highrisk",
    "lowrisk",
}


def is_classification(label: str) -> bool:
    return strip_spaces(label).lower().strip(":.-") in CLASSIFICATION


def is_furniture(text: str) -> bool:
    stripped = text.strip()
    return bool(
        FURNITURE.search(stripped)
        or JOINED.search(strip_spaces(stripped))
        or DEFINITION.match(stripped)
    )


@dataclass(frozen=True)
class ProposedValue:
    analyte_verbatim: str
    value_verbatim: str
    unit_verbatim: str
    range_verbatim: str
    page_index: int
    region: Box
    value_box: Box


@dataclass(frozen=True)
class ReadValue:
    analyte_verbatim: str
    value_verbatim: str
    unit_verbatim: str
    range_verbatim: str
    anchor: Anchor


@dataclass(frozen=True)
class Refused:
    proposal: ProposedValue
    reason: str
    detail: str


@dataclass(frozen=True)
class UnreadLine:
    page_index: int
    text: str
    box: Box


FINDING_MAX_WORDS = 6

FINDING_MIN_LETTERS = 2

FINDING_RE = re.compile(r"^[A-Za-z][A-Za-z0-9 .,'()/+&-]*$")

FORM_VALUE_RE = re.compile(r"^[A-Za-z0-9<>][A-Za-z0-9 .,'()/+&%<>-]*$")

FORM_QUORUM = 3

LABEL_MIN_LETTERS = 2

HEADING_MAX_WORDS = 4

UNREAD_MIN_LETTERS = 3

UNREAD_CAP = 60


def propose(tokens: list[DetectedToken]) -> list[ProposedValue]:
    lines = [line for line in reading_lines(tokens) if is_flat(line)]
    form = _form_columns(lines)
    measured = _in_a_table(
        [p for p in (_read_line(line) for line in lines) if p is not None], form
    )
    columns = _columns(measured)
    for page, xs in form.items():
        lane = columns.setdefault(page, [])
        lane.extend(x for x in xs if all(abs(x - y) > COLUMN_TOLERANCE for y in lane))
    return measured + _read_findings(lines, columns, form)


def _columns(proposals: list[ProposedValue]) -> dict[int, list[float]]:
    found: dict[int, list[float]] = {}

    for proposal in proposals:
        lane = found.setdefault(proposal.page_index, [])
        if all(abs(x - proposal.value_box.x) > COLUMN_TOLERANCE for x in lane):
            lane.append(proposal.value_box.x)

    return found


def _after_colon(words: list[tuple[str, Box]]) -> int | None:
    if sum(w.count(":") for w, _ in words) != 1:
        return None

    for index, (word, _) in enumerate(words):
        if ":" not in word:
            continue
        if index == 0 and word.rstrip("-") == ":":
            return None
        if not word.rstrip("-").endswith(":") or index + 1 >= len(words):
            return None
        return index + 1

    return None


def _form_columns(lines: list[list[DetectedToken]]) -> dict[int, list[float]]:
    starts: dict[int, list[float]] = {}

    for line in lines:
        words = _words(line)
        at = _after_colon(words)
        if at is None:
            continue
        label = " ".join(w for w, _ in words[:at]).strip(" :.-")
        if is_furniture(label):
            continue
        starts.setdefault(line[0].page_index, []).append(words[at][1].x)

    found: dict[int, list[float]] = {}
    for page, xs in starts.items():
        for x in xs:
            if sum(1 for other in xs if abs(other - x) <= COLUMN_TOLERANCE) < FORM_QUORUM:
                continue
            lane = found.setdefault(page, [])
            if all(abs(x - y) > COLUMN_TOLERANCE for y in lane):
                lane.append(x)

    return found


def _on(columns: dict[int, list[float]], page: int, x: float) -> bool:
    return any(abs(x - y) <= COLUMN_TOLERANCE for y in columns.get(page, []))


def _read_findings(
    lines: list[list[DetectedToken]],
    columns: dict[int, list[float]],
    form: dict[int, list[float]],
) -> list[ProposedValue]:
    findings: list[ProposedValue] = []

    for line in lines:
        page = line[0].page_index
        lane = columns.get(page)
        if not lane:
            continue

        words = _words(line)
        if len(words) < 2:
            continue
        if _first_measurement(words) is not None:
            continue

        text = " ".join(w for w, _ in words)
        if is_furniture(text):
            continue

        at = next(
            (
                index
                for index, (_, box) in enumerate(words)
                if index > 0
                and any(abs(box.x - x) <= COLUMN_TOLERANCE for x in lane)
                and box.x - words[index - 1][1].x1 > COLUMN_GUTTER
            ),
            None,
        )
        if at is None:
            continue

        label = " ".join(w for w, _ in words[:at]).strip(" :.-")
        if len(re.sub(r"[^A-Za-z]", "", label)) < LABEL_MIN_LETTERS:
            continue
        if is_classification(label):
            continue

        run = _run_from(words, at)
        value = " ".join(w for w, _ in run)
        pattern = FORM_VALUE_RE if _on(form, page, words[at][1].x) else FINDING_RE
        if not pattern.match(value) or len(run) > FINDING_MAX_WORDS:
            continue
        if len(re.sub(r"[^A-Za-z]", "", value)) < FINDING_MIN_LETTERS:
            continue
        if value.lower() in UNITS:
            continue

        region = line[0].box
        for token in line[1:]:
            region = region.union(token.box)

        box = run[0][1]
        for _, other in run[1:]:
            box = box.union(other)

        findings.append(
            ProposedValue(
                analyte_verbatim=label,
                value_verbatim=value,
                unit_verbatim="",
                range_verbatim="",
                page_index=page,
                region=region,
                value_box=box,
            )
        )

    return findings


def _run_from(words: list[tuple[str, Box]], at: int) -> list[tuple[str, Box]]:
    run = [words[at]]

    for word, box in words[at + 1 :]:
        if box.x - run[-1][1].x1 > COLUMN_TOLERANCE:
            break
        run.append((word, box))

    return run


def _in_a_table(
    proposals: list[ProposedValue], form: dict[int, list[float]]
) -> list[ProposedValue]:
    by_page: dict[int, list[ProposedValue]] = {}
    for proposal in proposals:
        by_page.setdefault(proposal.page_index, []).append(proposal)

    admitted: set[int] = set()
    for on_page in by_page.values():
        reach = _line_pitch(on_page) * COLUMN_REACH_LINES
        for proposal in on_page:
            if proposal.unit_verbatim or proposal.range_verbatim:
                admitted.add(id(proposal))
                continue
            if _on(form, proposal.page_index, proposal.value_box.x):
                admitted.add(id(proposal))
                continue
            if _neighbours_in_column(proposal, on_page, reach) >= COLUMN_QUORUM:
                admitted.add(id(proposal))

    return [p for p in proposals if id(p) in admitted]


def _line_pitch(proposals: list[ProposedValue]) -> float:
    tops = sorted(p.value_box.y for p in proposals)
    gaps = [b - a for a, b in itertools.pairwise(tops) if b > a]
    return statistics.median(gaps) if gaps else 0.0


def _neighbours_in_column(
    proposal: ProposedValue, on_page: list[ProposedValue], reach: float
) -> int:
    return sum(
        1
        for other in on_page
        if other is not proposal
        and abs(other.value_box.x - proposal.value_box.x) <= COLUMN_TOLERANCE
        and abs(other.value_box.y - proposal.value_box.y) <= reach
    )


def _read_line(line: list[DetectedToken]) -> ProposedValue | None:
    words = _words(line)
    if len(words) < 2:
        return None

    value_at = _first_measurement(words)
    if value_at is None:
        return None

    label = " ".join(w for w, _ in _label(words[:value_at])).strip(" :.-")
    if len(re.sub(r"[^A-Za-z]", "", label)) < LABEL_MIN_LETTERS:
        return None
    if FURNITURE.search(label) or is_classification(label):
        return None

    tail = words[value_at + 1 :]
    unit = _unit(tail)
    printed_range = _range(tail)

    region = line[0].box
    for token in line[1:]:
        region = region.union(token.box)

    return ProposedValue(
        analyte_verbatim=label,
        value_verbatim=words[value_at][0],
        unit_verbatim=unit,
        range_verbatim=printed_range,
        page_index=line[0].page_index,
        region=region,
        value_box=words[value_at][1],
    )


def _label(head: list[tuple[str, Box]]) -> list[tuple[str, Box]]:
    for index in range(1, len(head)):
        if head[index][1].x - head[index - 1][1].x1 >= COLUMN_GUTTER:
            return head[:index]
    return head


def _words(line: list[DetectedToken]) -> list[tuple[str, Box]]:
    words: list[tuple[str, Box]] = []
    current = ""
    box: Box | None = None
    previous: DetectedToken | None = None

    for token in line:
        breaks = previous is not None and is_word_gap(previous, token)
        if breaks and current:
            words.append((current, box))  # type: ignore[arg-type]
            current, box = "", None

        current += token.text
        box = token.box if box is None else box.union(token.box)
        previous = token

    if current and box is not None:
        words.append((current, box))

    return [(fold(w).strip(), b) for w, b in words if w.strip()]


def _first_measurement(words: list[tuple[str, Box]]) -> int | None:
    for index, (word, _) in enumerate(words):
        if not VALUE_RE.match(word):
            continue
        following = words[index + 1][0] if index + 1 < len(words) else ""
        if following in {"-", "–", "to"} or RANGE_RE.match(f"{word} {following}".strip()):
            continue
        return index
    return None


def _unit(tail: list[tuple[str, Box]]) -> str:
    for word, _ in tail:
        if word.lower().rstrip(".") in UNITS:
            return word
    return ""


def _range(tail: list[tuple[str, Box]]) -> str:
    joined = [w for w, _ in tail]
    for size in (3, 1):
        for start in range(len(joined) - size + 1):
            candidate = " ".join(joined[start : start + size])
            if RANGE_RE.match(candidate):
                return candidate
    return ""


def read_values(
    tokens: list[DetectedToken],
) -> tuple[list[ReadValue], list[Refused], list[UnreadLine]]:
    admitted: list[ReadValue] = []
    refused: list[Refused] = []

    for proposal in propose(tokens):
        outcome = anchor_value(
            proposal.value_verbatim,
            proposal.page_index,
            proposal.region,
            tokens,
        )
        if isinstance(outcome, Anchored):
            admitted.append(
                ReadValue(
                    analyte_verbatim=proposal.analyte_verbatim,
                    value_verbatim=proposal.value_verbatim,
                    unit_verbatim=proposal.unit_verbatim,
                    range_verbatim=proposal.range_verbatim,
                    anchor=outcome.anchor,
                )
            )
        else:
            refused.append(Refused(proposal, outcome.reason.value, outcome.detail))

    return admitted, refused, unread_lines(tokens, admitted)


def _is_heading(words: list[tuple[str, Box]]) -> bool:
    text = " ".join(w for w, _ in words)
    if len(words) > HEADING_MAX_WORDS or ":" in text or any(c.isdigit() for c in text):
        return False
    if not text.isupper():
        return False
    return all(b.x - a.x1 < COLUMN_GUTTER for (_, a), (_, b) in itertools.pairwise(words))


def unread_lines(tokens: list[DetectedToken], admitted: list[ReadValue]) -> list[UnreadLine]:
    claimed = {i for value in admitted for i in value.anchor.token_ids}
    body_starts: dict[int, float] = {}

    for value in admitted:
        page = value.anchor.page_index
        top = value.anchor.box.y
        if page not in body_starts or top < body_starts[page]:
            body_starts[page] = top

    left: list[UnreadLine] = []

    for line in reading_lines(tokens):
        if any(token.id in claimed for token in line):
            continue

        page = line[0].page_index
        if page in body_starts and line[0].box.y1 < body_starts[page]:
            continue

        words = _words(line)
        text = " ".join(w for w, _ in words)
        if len(re.sub(r"[^A-Za-z]", "", text)) < UNREAD_MIN_LETTERS:
            continue
        if is_furniture(text) or _is_heading(words):
            continue

        box = line[0].box
        for token in line[1:]:
            box = box.union(token.box)

        left.append(UnreadLine(page_index=line[0].page_index, text=text, box=box))

    return left[:UNREAD_CAP]
