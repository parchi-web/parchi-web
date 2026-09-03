from __future__ import annotations

import io
from dataclasses import dataclass, field

import fitz
import pdfplumber

from parchi_extraction.geometry import Box, PageGeometry, clamp_box
from parchi_extraction.tokens import DetectedToken, dedupe_overprint

ENGINE_VERSION = "native/0.1"

TEXT_LAYER_FLOOR = 24


@dataclass(frozen=True)
class PageTokens:
    page_index: int
    geometry: PageGeometry
    tokens: list[DetectedToken]

    @property
    def text_length(self) -> int:
        return sum(len(t.text) for t in self.tokens)


@dataclass
class Completeness:
    page_count_by_parser: dict[str, int] = field(default_factory=dict)
    pages_with_text: int = 0

    @property
    def parsers_agree(self) -> bool:
        counts = set(self.page_count_by_parser.values())
        return len(counts) == 1

    @property
    def page_count(self) -> int | None:
        return next(iter(self.page_count_by_parser.values())) if self.parsers_agree else None

    @property
    def coverage(self) -> float:
        total = self.page_count
        if not total:
            return 0.0
        return self.pages_with_text / total


@dataclass
class NativeRead:
    pages: list[PageTokens]
    completeness: Completeness
    input_class: str

    @property
    def tokens(self) -> list[DetectedToken]:
        return [t for page in self.pages for t in page.tokens]


def geometry_of(page: fitz.Page, page_index: int) -> PageGeometry:
    crop = page.cropbox
    return PageGeometry(
        page_index=page_index,
        crop=(float(crop.x0), float(crop.y0), float(crop.x1), float(crop.y1)),
        rotation=int(page.rotation) % 360,
    )


def read_with_pymupdf(data: bytes) -> list[PageTokens]:
    pages: list[PageTokens] = []

    with fitz.open(stream=data, filetype="pdf") as doc:
        for index, page in enumerate(doc):
            geometry = geometry_of(page, index)
            tokens: list[DetectedToken] = []
            counter = 0
            opens_word = True

            for block in page.get_text("rawdict").get("blocks", []):
                for line in block.get("lines", []):
                    for span in line.get("spans", []):
                        for char in span.get("chars", []):
                            text = char.get("c", "")
                            if not text:
                                continue
                            if text.isspace():
                                opens_word = True
                                continue
                            x0, top, x1, bottom = char["bbox"]
                            box = clamp_box(
                                geometry.box_from_top_left(
                                    float(x0), float(top), float(x1), float(bottom)
                                )
                            )
                            if box.w <= 0 or box.h <= 0:
                                continue
                            tokens.append(
                                DetectedToken(
                                    id=f"mu:{index}:{counter}",
                                    page_index=index,
                                    box=box,
                                    text=text,
                                    starts_word=opens_word,
                                )
                            )
                            opens_word = False
                            counter += 1

            pages.append(PageTokens(index, geometry, dedupe_overprint(tokens)))

    return pages


def read_with_pdfplumber(data: bytes, geometries: list[PageGeometry]) -> list[PageTokens]:
    pages: list[PageTokens] = []

    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for index, page in enumerate(pdf.pages):
            geometry = (
                geometries[index]
                if index < len(geometries)
                else PageGeometry(index, (0.0, 0.0, float(page.width), float(page.height)))
            )
            cx0, cy0, cx1, cy1 = _window(page)
            width, height = cx1 - cx0, cy1 - cy0
            tokens: list[DetectedToken] = []

            if width <= 0 or height <= 0:
                pages.append(PageTokens(index, geometry, tokens))
                continue

            opens_word = True

            for counter, char in enumerate(page.chars):
                text = char.get("text", "")
                if not text:
                    continue
                if text.isspace():
                    opens_word = True
                    continue

                x0 = (float(char["x0"]) - cx0) / width
                x1 = (float(char["x1"]) - cx0) / width
                y0 = (float(char["top"]) - cy0) / height
                y1 = (float(char["bottom"]) - cy0) / height

                box = clamp_box(Box(x0, y0, max(0.0, x1 - x0), max(0.0, y1 - y0)))
                if box.w <= 0 or box.h <= 0:
                    continue

                tokens.append(
                    DetectedToken(
                        id=f"pl:{index}:{counter}",
                        page_index=index,
                        box=box,
                        text=text,
                        starts_word=opens_word,
                    )
                )
                opens_word = False

            pages.append(PageTokens(index, geometry, dedupe_overprint(tokens)))

    return pages


def _window(page: object) -> tuple[float, float, float, float]:
    box = getattr(page, "cropbox", None) or getattr(page, "bbox", None)
    if box is None:
        return (0.0, 0.0, float(getattr(page, "width", 1)), float(getattr(page, "height", 1)))
    x0, y0, x1, y1 = (float(v) for v in box)
    return (min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))


def read(data: bytes) -> NativeRead:
    mu_pages = read_with_pymupdf(data)
    pl_pages = read_with_pdfplumber(data, [p.geometry for p in mu_pages])

    completeness = Completeness(
        page_count_by_parser={"pymupdf": len(mu_pages), "pdfplumber": len(pl_pages)},
        pages_with_text=sum(1 for p in mu_pages if p.text_length >= TEXT_LAYER_FLOOR),
    )

    input_class = "native_text" if completeness.coverage > 0 else "scan"

    return NativeRead(pages=mu_pages, completeness=completeness, input_class=input_class)


def agreement(a: list[PageTokens], b: list[PageTokens], tolerance: float = 0.02) -> list[str]:
    problems: list[str] = []

    if len(a) != len(b):
        problems.append(f"page count differs: {len(a)} against {len(b)}")
        return problems

    for left, right in zip(a, b, strict=True):
        if not left.tokens and not right.tokens:
            continue
        if bool(left.tokens) != bool(right.tokens):
            problems.append(
                f"page {left.page_index}: one parser found text and the other found none"
            )
            continue

        lb = _ink_bounds(left.tokens)
        rb = _ink_bounds(right.tokens)
        drift = max(abs(lb.x - rb.x), abs(lb.y - rb.y), abs(lb.x1 - rb.x1), abs(lb.y1 - rb.y1))
        if drift > tolerance:
            problems.append(f"page {left.page_index}: ink bounds differ by {drift:.3f} of the page")

    return problems


def _ink_bounds(tokens: list[DetectedToken]) -> Box:
    box = tokens[0].box
    for token in tokens[1:]:
        box = box.union(token.box)
    return box
