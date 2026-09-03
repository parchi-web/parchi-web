from __future__ import annotations

import math
from dataclasses import dataclass

import cv2
import numpy as np

MIN_PAGE_SHARE = 0.25
MAX_PAGE_SHARE = 0.995
APPROX_EPSILON = 0.02
WORK_EDGE = 1400
CANDIDATES = 6


@dataclass(frozen=True)
class Paper:
    image: np.ndarray
    found: bool
    share: float
    corners: list[tuple[float, float]] | None


def _order(points: np.ndarray) -> np.ndarray:
    ordered = np.zeros((4, 2), dtype=np.float32)
    total = points.sum(axis=1)
    diff = np.diff(points, axis=1).ravel()
    ordered[0] = points[np.argmin(total)]
    ordered[2] = points[np.argmax(total)]
    ordered[1] = points[np.argmin(diff)]
    ordered[3] = points[np.argmax(diff)]
    return ordered


def _edges(image: np.ndarray) -> np.ndarray:
    grey = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    grey = cv2.GaussianBlur(grey, (5, 5), 0)
    grey = cv2.morphologyEx(grey, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    return cv2.Canny(grey, 40, 140)


def _quadrilateral(image: np.ndarray) -> tuple[np.ndarray, float] | None:
    height, width = image.shape[:2]
    area = float(height * width)

    contours, _ = cv2.findContours(_edges(image), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:CANDIDATES]:
        found_area = cv2.contourArea(contour)
        share = found_area / area
        if share < MIN_PAGE_SHARE or share > MAX_PAGE_SHARE:
            continue

        approximate = cv2.approxPolyDP(contour, APPROX_EPSILON * cv2.arcLength(contour, True), True)
        if len(approximate) == 4 and cv2.isContourConvex(approximate):
            return approximate.reshape(4, 2).astype(np.float32), share

    return None


def find(image: np.ndarray) -> Paper:
    height, width = image.shape[:2]
    scale = min(1.0, WORK_EDGE / max(height, width))
    small = cv2.resize(image, (int(width * scale), int(height * scale))) if scale < 1.0 else image

    hit = _quadrilateral(small)
    if hit is None:
        return Paper(image=image, found=False, share=1.0, corners=None)

    quad, share = hit
    corners = _order(quad / scale)

    top = np.linalg.norm(corners[1] - corners[0])
    bottom = np.linalg.norm(corners[2] - corners[3])
    left = np.linalg.norm(corners[3] - corners[0])
    right = np.linalg.norm(corners[2] - corners[1])

    flat_width = round(max(top, bottom))
    flat_height = round(max(left, right))
    if flat_width < 32 or flat_height < 32:
        return Paper(image=image, found=False, share=1.0, corners=None)

    target = np.array(
        [[0, 0], [flat_width - 1, 0], [flat_width - 1, flat_height - 1], [0, flat_height - 1]],
        dtype=np.float32,
    )
    flat = cv2.warpPerspective(
        image, cv2.getPerspectiveTransform(corners, target), (flat_width, flat_height)
    )

    return Paper(
        image=flat,
        found=True,
        share=share,
        corners=[(float(x), float(y)) for x, y in corners],
    )


SKEW_FLOOR = 0.35
SKEW_LIMIT = 15.0
SKEW_MIN_RUN = 12.0
SKEW_MIN_SAMPLES = 12


def skew_angle(quads) -> float:
    angles: list[float] = []

    for quad in quads:
        points = np.asarray(quad, dtype=np.float64)
        if points.shape != (4, 2):
            continue
        for start, end in ((points[0], points[1]), (points[3], points[2])):
            run = end - start
            if abs(run[0]) < SKEW_MIN_RUN:
                continue
            angle = math.degrees(math.atan2(run[1], run[0]))
            if abs(angle) <= SKEW_LIMIT:
                angles.append(angle)

    if len(angles) < SKEW_MIN_SAMPLES:
        return 0.0

    return float(np.median(angles))


def deskew(image: np.ndarray, angle: float) -> np.ndarray:
    if abs(angle) < SKEW_FLOOR:
        return image

    height, width = image.shape[:2]
    centre = (width / 2.0, height / 2.0)
    matrix = cv2.getRotationMatrix2D(centre, angle, 1.0)

    cos = abs(matrix[0, 0])
    sin = abs(matrix[0, 1])
    wide = int(height * sin + width * cos)
    tall = int(height * cos + width * sin)
    matrix[0, 2] += wide / 2.0 - centre[0]
    matrix[1, 2] += tall / 2.0 - centre[1]

    return cv2.warpAffine(
        image,
        matrix,
        (wide, tall),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_REPLICATE,
    )
