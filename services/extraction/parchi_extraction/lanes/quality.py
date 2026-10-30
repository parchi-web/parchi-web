from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

Grade = Literal["clear", "check", "unread"]

UNREAD_SHARE = 0.2

UNREAD_FLOOR = 2


@dataclass(frozen=True)
class Quality:
    grade: Grade
    reasons: list[str]


def grade(
    *,
    input_class: str,
    kind: str,
    coverage: float,
    parsers_agree: bool,
    values: int,
    refused: int,
    unread: int,
    dated: bool,
    date_ambiguous: bool,
) -> Quality:
    if coverage <= 0:
        return Quality("unread", ["no text was found on any page"])

    if values == 0 and kind in {"lab_report", "unsure"}:
        return Quality("unread", ["no readings were found on this paper"])

    reasons: list[str] = []

    if input_class != "native_text":
        reasons.append("read from an image by one reader, so nothing cross checked the digits")
    elif not parsers_agree:
        reasons.append("the two PDF readers saw this file differently")

    if coverage < 1:
        reasons.append(f"text was found on {round(coverage * 100)}% of the pages")

    if refused:
        reasons.append(
            f"{refused} {'reading was' if refused == 1 else 'readings were'} "
            "dropped because they were not found in the ink"
        )

    if unread > max(UNREAD_FLOOR, values * UNREAD_SHARE):
        reasons.append(f"{unread} lines on the page were not read")

    if not dated:
        reasons.append("no date was found on the paper")
    elif date_ambiguous:
        reasons.append("the date could be read day first or month first")

    if kind == "unsure":
        reasons.append("the type of paper could not be told")
    elif values == 0:
        reasons.append("only the type and date were read from this paper")

    return Quality("check" if reasons else "clear", reasons)
