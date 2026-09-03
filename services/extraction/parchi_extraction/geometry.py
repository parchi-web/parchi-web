from __future__ import annotations

from dataclasses import dataclass

POINTS_PER_INCH = 72.0
RENDER_DPI = 200


@dataclass(frozen=True)
class Box:
    x: float
    y: float
    w: float
    h: float

    def __post_init__(self) -> None:
        if self.w < 0 or self.h < 0:
            raise ValueError(f"box has negative extent: {self}")

    @property
    def x1(self) -> float:
        return self.x + self.w

    @property
    def y1(self) -> float:
        return self.y + self.h

    def intersects(self, other: Box) -> bool:
        return not (
            self.x1 <= other.x or other.x1 <= self.x or self.y1 <= other.y or other.y1 <= self.y
        )

    def contains(self, other: Box, slack: float = 0.0) -> bool:
        return (
            other.x >= self.x - slack
            and other.y >= self.y - slack
            and other.x1 <= self.x1 + slack
            and other.y1 <= self.y1 + slack
        )

    def union(self, other: Box) -> Box:
        x0 = min(self.x, other.x)
        y0 = min(self.y, other.y)
        x1 = max(self.x1, other.x1)
        y1 = max(self.y1, other.y1)
        return Box(x0, y0, x1 - x0, y1 - y0)


@dataclass(frozen=True)
class PageGeometry:
    page_index: int
    crop: tuple[float, float, float, float]
    rotation: int = 0
    dpi: int = RENDER_DPI

    def __post_init__(self) -> None:
        x0, y0, x1, y1 = self.crop
        if x1 <= x0 or y1 <= y0:
            raise ValueError(f"page {self.page_index} has an empty crop box: {self.crop}")
        if self.rotation not in (0, 90, 180, 270):
            raise ValueError(f"page {self.page_index} has rotation {self.rotation}")

    @property
    def crop_width(self) -> float:
        return self.crop[2] - self.crop[0]

    @property
    def crop_height(self) -> float:
        return self.crop[3] - self.crop[1]

    @property
    def displayed_size(self) -> tuple[float, float]:
        if self.rotation in (90, 270):
            return self.crop_height, self.crop_width
        return self.crop_width, self.crop_height

    @property
    def rendered_size(self) -> tuple[int, int]:
        w, h = self.displayed_size
        scale = self.dpi / POINTS_PER_INCH
        return max(1, round(w * scale)), max(1, round(h * scale))

    def point(self, x: float, y: float) -> tuple[float, float]:
        cx0, cy0, _, _ = self.crop
        w, h = self.crop_width, self.crop_height

        a = x - cx0
        b = h - (y - cy0)

        if self.rotation == 0:
            px, py, dw, dh = a, b, w, h
        elif self.rotation == 90:
            px, py, dw, dh = h - b, a, h, w
        elif self.rotation == 180:
            px, py, dw, dh = w - a, h - b, w, h
        else:
            px, py, dw, dh = b, w - a, h, w

        return px / dw, py / dh

    def box(self, x0: float, y0: float, x1: float, y1: float) -> Box:
        corners = [
            self.point(x0, y0),
            self.point(x1, y0),
            self.point(x1, y1),
            self.point(x0, y1),
        ]
        xs = [c[0] for c in corners]
        ys = [c[1] for c in corners]
        nx0, nx1 = min(xs), max(xs)
        ny0, ny1 = min(ys), max(ys)
        return Box(nx0, ny0, nx1 - nx0, ny1 - ny0)

    def box_from_top_left(self, x0: float, top: float, x1: float, bottom: float) -> Box:
        cx0, cy0 = self.crop[0], self.crop[1]
        h = self.crop_height
        return self.box(
            cx0 + x0,
            cy0 + (h - bottom),
            cx0 + x1,
            cy0 + (h - top),
        )


def clamp_unit(value: float) -> float:
    return min(max(value, 0.0), 1.0)


def clamp_box(box: Box) -> Box:
    x0 = clamp_unit(box.x)
    y0 = clamp_unit(box.y)
    x1 = clamp_unit(box.x1)
    y1 = clamp_unit(box.y1)
    return Box(x0, y0, max(0.0, x1 - x0), max(0.0, y1 - y0))
