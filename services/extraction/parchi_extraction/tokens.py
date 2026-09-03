from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field, replace

from parchi_extraction.geometry import Box


@dataclass(frozen=True)
class DetectedToken:
    id: str
    page_index: int
    box: Box
    text: str
    raw_score: float = 1.0
    starts_word: bool = False
    detected_box: Box | None = None

    @property
    def anchor_box(self) -> Box:
        return self.detected_box or self.box


_FOLD = {
    "−": "-",
    "–": "-",
    "—": "-",
    "‐": "-",
    "‑": "-",
    "µ": "μ",
    "⁄": "/",
    " ": " ",
    " ": " ",
    " ": " ",
    "“": '"',
    "”": '"',
    "‘": "'",
    "’": "'",
}


def fold(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    return "".join(_FOLD.get(ch, ch) for ch in text)


def strip_spaces(text: str) -> str:
    return "".join(ch for ch in text if not ch.isspace())


OVERPRINT_OVERLAP = 0.6


def _overlap(a: Box, b: Box) -> float:
    across = min(a.x1, b.x1) - max(a.x, b.x)
    down = min(a.y1, b.y1) - max(a.y, b.y)
    if across <= 0 or down <= 0:
        return 0.0
    shared = across * down
    union = a.w * a.h + b.w * b.h - shared
    return shared / union if union > 0 else 0.0


def dedupe_overprint(tokens: list[DetectedToken]) -> list[DetectedToken]:
    groups: dict[tuple[int, str], list[DetectedToken]] = {}
    for token in tokens:
        groups.setdefault((token.page_index, fold(token.text)), []).append(token)

    dropped: set[str] = set()
    inherits_word_start: set[str] = set()

    for group in groups.values():
        group.sort(key=lambda t: (t.box.x, t.box.y))
        for index, token in enumerate(group):
            if token.id in dropped:
                continue
            for other in group[index + 1 :]:
                if other.box.x - token.box.x >= token.box.w:
                    break
                if other.id in dropped:
                    continue
                if _overlap(token.box, other.box) >= OVERPRINT_OVERLAP:
                    dropped.add(other.id)
                    if other.starts_word:
                        inherits_word_start.add(token.id)

    kept: list[DetectedToken] = []
    for token in tokens:
        if token.id in dropped:
            continue
        if token.id in inherits_word_start and not token.starts_word:
            token = replace(token, starts_word=True)
        kept.append(token)

    return kept


def reading_lines(tokens: list[DetectedToken]) -> list[list[DetectedToken]]:
    if not tokens:
        return []

    lines: list[list[DetectedToken]] = []

    for page_index in sorted({t.page_index for t in tokens}):
        on_page = [t for t in tokens if t.page_index == page_index]
        seeds: list[Box] = []
        page_lines: list[list[DetectedToken]] = []

        for token in sorted(on_page, key=lambda t: (t.box.y, t.box.x)):
            placed = False
            for seed, line in zip(seeds, page_lines, strict=True):
                if _boxes_share_a_line(token.box, seed):
                    line.append(token)
                    placed = True
                    break
            if not placed:
                seeds.append(token.box)
                page_lines.append([token])

        lines.extend(sorted(line, key=lambda t: t.box.x) for line in page_lines)

    return lines


FLATNESS = 0.75


def is_flat(line: list[DetectedToken]) -> bool:
    seen: dict[tuple[float, float, float, float], Box] = {}

    for token in line:
        box = token.detected_box
        if box is not None:
            seen[(box.x, box.y, box.w, box.h)] = box

    boxes = list(seen.values())
    if len(boxes) < 2:
        return True

    centres = [box.y + box.h / 2 for box in boxes]
    heights = sorted(box.h for box in boxes)
    middle = heights[len(heights) // 2]

    return middle > 0 and max(centres) - min(centres) <= FLATNESS * middle


def reading_order(tokens: list[DetectedToken]) -> list[DetectedToken]:
    return [token for line in reading_lines(tokens) for token in line]


def _continues_a_number(ch: str) -> bool:
    return ch.isdigit() or ch in ".,"


def _boxes_share_a_line(a: Box, b: Box, ratio: float = 0.5) -> bool:
    overlap = min(a.y1, b.y1) - max(a.y, b.y)
    if overlap <= 0:
        return False
    shorter = min(a.h, b.h)
    return shorter > 0 and overlap / shorter >= ratio


LINE_BREAK = "\n"
WORD_BREAK = " "

WORD_GAP_RATIO = 0.6


def is_word_gap(previous: DetectedToken, token: DetectedToken) -> bool:
    if token.starts_word:
        return True
    widest = max(previous.box.w, token.box.w)
    return widest > 0 and token.box.x - previous.box.x1 > widest * WORD_GAP_RATIO


@dataclass
class Haystack:
    text: str
    owners: list[str] = field(default_factory=list)

    @classmethod
    def build(cls, tokens: list[DetectedToken]) -> Haystack:
        chars: list[str] = []
        owners: list[str] = []

        for line in reading_lines(tokens):
            if chars:
                chars.append(LINE_BREAK)
                owners.append("")

            previous: DetectedToken | None = None
            for token in line:
                if previous is not None and is_word_gap(previous, token):
                    chars.append(WORD_BREAK)
                    owners.append("")
                for ch in strip_spaces(fold(token.text)):
                    chars.append(ch)
                    owners.append(token.id)
                previous = token

        return cls("".join(chars), owners)

    def find(self, needle: str) -> tuple[int, int] | None:
        wanted = strip_spaces(fold(needle))
        if not wanted:
            return None

        pattern = "[ ]*".join(re.escape(ch) for ch in wanted)
        for match in re.finditer(pattern, self.text):
            if self._boundaries_hold(wanted, match.start(), match.end()):
                return match.start(), match.end()
        return None

    def _boundaries_hold(self, wanted: str, at: int, end: int) -> bool:
        opens_a_number = wanted[0].isdigit() and at > 0 and _continues_a_number(self.text[at - 1])
        closes_a_number = (
            wanted[-1].isdigit() and end < len(self.text) and _continues_a_number(self.text[end])
        )
        return not (opens_a_number or closes_a_number)

    def owners_between(self, start: int, end: int) -> list[str]:
        seen: list[str] = []
        for owner in self.owners[start:end]:
            if owner and owner not in seen:
                seen.append(owner)
        return seen
