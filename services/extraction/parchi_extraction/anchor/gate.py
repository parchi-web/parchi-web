from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

from parchi_extraction.geometry import Box
from parchi_extraction.tokens import DetectedToken, Haystack, fold, strip_spaces


class Refusal(str, Enum):
    EMPTY_VALUE = "empty_value"
    NO_TOKENS_IN_REGION = "no_tokens_in_region"
    NOT_FOUND_IN_INK = "not_found_in_ink"
    REGION_OFF_PAGE = "region_off_page"


@dataclass(frozen=True)
class Anchor:
    page_index: int
    box: Box
    token_ids: list[str]


@dataclass(frozen=True)
class Anchored:
    anchor: Anchor
    matched_text: str


@dataclass(frozen=True)
class Rejected:
    reason: Refusal
    detail: str


Outcome = Anchored | Rejected


def _centre_within(box: Box, region: Box) -> bool:
    cx = box.x + box.w / 2
    cy = box.y + box.h / 2
    return region.x <= cx <= region.x1 and region.y <= cy <= region.y1


def anchor_value(
    value_verbatim: str,
    page_index: int,
    claimed: Box,
    tokens: list[DetectedToken],
    slack: float = 0.01,
) -> Outcome:
    needle = strip_spaces(fold(value_verbatim))
    if not needle:
        return Rejected(Refusal.EMPTY_VALUE, "the proposed value has no characters")

    if claimed.w <= 0 or claimed.h <= 0:
        return Rejected(Refusal.REGION_OFF_PAGE, "the claimed region has no area")

    region = Box(
        max(0.0, claimed.x - slack),
        max(0.0, claimed.y - slack),
        claimed.w + 2 * slack,
        claimed.h + 2 * slack,
    )

    inside = [
        t for t in tokens if t.page_index == page_index and t.box.w > 0 and region.intersects(t.box)
    ]
    if not inside:
        return Rejected(
            Refusal.NO_TOKENS_IN_REGION,
            f"no detected ink inside the region claimed on page {page_index}",
        )

    centred = [t for t in inside if _centre_within(t.box, claimed)]
    haystack = Haystack.build(centred) if centred else None
    span = haystack.find(needle) if haystack else None
    if span is None:
        haystack = Haystack.build(inside)
        span = haystack.find(needle)
    if span is None:
        return Rejected(
            Refusal.NOT_FOUND_IN_INK,
            f"{value_verbatim!r} is not among the characters detected in that region",
        )

    matched_ids = haystack.owners_between(*span)
    by_id = {t.id: t for t in inside}
    boxes = [by_id[i].anchor_box for i in matched_ids]

    box = boxes[0]
    for other in boxes[1:]:
        box = box.union(other)

    return Anchored(
        anchor=Anchor(page_index=page_index, box=box, token_ids=matched_ids),
        matched_text=needle,
    )
