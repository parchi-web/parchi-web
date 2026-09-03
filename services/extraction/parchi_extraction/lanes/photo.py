from __future__ import annotations

import io
from dataclasses import dataclass, field

import cv2
import fitz
import numpy as np
from PIL import Image, ImageOps

from parchi_extraction import paper
from parchi_extraction.geometry import Box, clamp_box
from parchi_extraction.tokens import DetectedToken

ENGINE_VERSION = "photo/0.1"

OCR_FLOOR = 0.5

RASTER_DPI = 200

MAX_EDGE = 2400

_engine = None


def engine():
    global _engine
    if _engine is None:
        from rapidocr_onnxruntime import RapidOCR

        _engine = RapidOCR()
    return _engine


@dataclass(frozen=True)
class ReadLine:
    box: Box
    text: str
    score: float


@dataclass
class PhotoPage:
    page_index: int
    image: np.ndarray
    tokens: list[DetectedToken] = field(default_factory=list)
    lines: list[ReadLine] = field(default_factory=list)
    unsure: list[ReadLine] = field(default_factory=list)
    page_found: bool = False
    page_share: float = 1.0
    skew: float = 0.0


@dataclass
class PhotoRead:
    pages: list[PhotoPage]
    input_class: str

    @property
    def tokens(self) -> list[DetectedToken]:
        return [t for page in self.pages for t in page.tokens]

    @property
    def lines_read(self) -> int:
        return sum(len(page.lines) for page in self.pages)

    @property
    def lines_unsure(self) -> int:
        return sum(len(page.unsure) for page in self.pages)

    @property
    def pages_found(self) -> int:
        return sum(1 for page in self.pages if page.page_found)

    @property
    def pages_straightened(self) -> int:
        return sum(1 for page in self.pages if abs(page.skew) >= paper.SKEW_FLOOR)


def _fit(image: np.ndarray) -> np.ndarray:
    height, width = image.shape[:2]
    scale = min(1.0, MAX_EDGE / max(height, width))
    if scale >= 1.0:
        return image
    return cv2.resize(image, (int(width * scale), int(height * scale)), cv2.INTER_AREA)


def decode(data: bytes) -> np.ndarray:
    with Image.open(io.BytesIO(data)) as opened:
        turned = ImageOps.exif_transpose(opened)
        rgb = turned.convert("RGB")
        return _fit(cv2.cvtColor(np.array(rgb), cv2.COLOR_RGB2BGR))


def rasterise(data: bytes) -> list[np.ndarray]:
    rendered: list[np.ndarray] = []

    with fitz.open(stream=data, filetype="pdf") as doc:
        for page in doc:
            pixmap = page.get_pixmap(dpi=RASTER_DPI)
            frame = np.frombuffer(pixmap.samples, dtype=np.uint8).reshape(
                pixmap.height, pixmap.width, pixmap.n
            )
            colour = (
                cv2.cvtColor(frame, cv2.COLOR_RGBA2BGR)
                if pixmap.n == 4
                else cv2.cvtColor(frame, cv2.COLOR_RGB2BGR)
            )
            rendered.append(_fit(colour))

    return rendered


def upright(image: np.ndarray) -> tuple[np.ndarray, float]:
    height, width = image.shape[:2]
    if height == 0 or width == 0:
        return image, 0.0

    quads, _ = engine()(image, use_det=True, use_cls=False, use_rec=False)
    if not quads:
        return image, 0.0

    angle = paper.skew_angle(quads)
    return paper.deskew(image, angle), angle


def page_image(raster: np.ndarray) -> tuple[np.ndarray, paper.Paper, float]:
    flat = paper.find(raster)
    straight, angle = upright(flat.image)
    return straight, flat, angle


def detect(image: np.ndarray) -> list[ReadLine]:
    height, width = image.shape[:2]
    if height == 0 or width == 0:
        return []

    found, _ = engine()(image)
    if not found:
        return []

    lines: list[ReadLine] = []
    for quad, text, score in found:
        if not text or not text.strip():
            continue
        points = np.array(quad, dtype=np.float32)
        x0, y0 = points.min(axis=0)
        x1, y1 = points.max(axis=0)
        box = clamp_box(
            Box(
                float(x0) / width,
                float(y0) / height,
                max(0.0, float(x1 - x0)) / width,
                max(0.0, float(y1 - y0)) / height,
            )
        )
        if box.w <= 0 or box.h <= 0:
            continue
        lines.append(ReadLine(box=box, text=text.strip(), score=float(score)))

    return lines


def tokens_from(lines: list[ReadLine], page_index: int) -> list[DetectedToken]:
    tokens: list[DetectedToken] = []
    counter = 0

    for line in lines:
        span = len(line.text)
        if span == 0:
            continue

        cursor = 0
        for word in line.text.split(" "):
            if not word:
                cursor += 1
                continue

            share = line.box.w / span
            box = clamp_box(
                Box(
                    line.box.x + cursor * share,
                    line.box.y,
                    max(share, len(word) * share),
                    line.box.h,
                )
            )
            tokens.append(
                DetectedToken(
                    id=f"ph:{page_index}:{counter}",
                    page_index=page_index,
                    box=box,
                    text=word,
                    raw_score=line.score,
                    starts_word=True,
                    detected_box=line.box,
                )
            )
            counter += 1
            cursor += len(word) + 1

    return tokens


def read(data: bytes, content_type: str) -> PhotoRead:
    rasters = rasterise(data) if content_type == "application/pdf" else [decode(data)]

    pages: list[PhotoPage] = []
    for index, raster in enumerate(rasters):
        straight, flat, angle = page_image(raster)
        lines = detect(straight)
        sure = [line for line in lines if line.score >= OCR_FLOOR]
        unsure = [line for line in lines if line.score < OCR_FLOOR]

        pages.append(
            PhotoPage(
                page_index=index,
                image=straight,
                tokens=tokens_from(sure, index),
                lines=sure,
                unsure=unsure,
                page_found=flat.found,
                page_share=flat.share,
                skew=angle,
            )
        )

    return PhotoRead(
        pages=pages,
        input_class="scan" if content_type == "application/pdf" else "photo",
    )
