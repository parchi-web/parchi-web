from __future__ import annotations

import cv2
import fitz
import numpy as np
import pytest

from parchi_extraction import paper
from parchi_extraction.lanes import photo, rows

A4 = (595.0, 842.0)

REPORT = [
    (60, "SUNRISE DIAGNOSTICS"),
    (60, "Test Name"),
    (250, "Result"),
    (390, "Bio. Ref. Interval"),
    (60, "Haemoglobin"),
    (250, "9.2"),
    (390, "13.0 - 17.0 g/dL"),
    (60, "RBC Count"),
    (250, "4.1"),
    (390, "4.5 - 5.5 mil/uL"),
    (60, "Platelet Count"),
    (250, "210"),
    (390, "150 - 410"),
]


def render(cells: list[tuple[int, str]] = REPORT, dpi: int = 170) -> np.ndarray:
    doc = fitz.open()
    page = doc.new_page(width=A4[0], height=A4[1])
    y = 90.0
    previous: int | None = None
    for x, text in cells:
        if previous is not None and x <= previous:
            y += 26.0
        page.insert_text(fitz.Point(float(x), y), text, fontsize=13)
        previous = x
    pixmap = page.get_pixmap(dpi=dpi)
    doc.close()

    frame = np.frombuffer(pixmap.samples, dtype=np.uint8).reshape(
        pixmap.height, pixmap.width, pixmap.n
    )
    return cv2.cvtColor(frame, cv2.COLOR_RGB2BGR)


def photograph(page: np.ndarray, skew: bool = True) -> np.ndarray:
    height, width = page.shape[:2]
    canvas = np.full((int(height * 1.35), int(width * 1.5), 3), 70, np.uint8)

    source = np.float32([[0, 0], [width, 0], [width, height], [0, height]])
    target = (
        np.float32([[130, 60], [width + 40, 150], [width - 30, height + 70], [80, height - 20]])
        if skew
        else np.float32(
            [[120, 60], [width + 60, 60], [width + 60, height + 60], [120, height + 60]]
        )
    )

    matrix = cv2.getPerspectiveTransform(source, target)
    size = (canvas.shape[1], canvas.shape[0])
    warped = cv2.warpPerspective(page, matrix, size)
    mask = cv2.warpPerspective(np.full((height, width), 255, np.uint8), matrix, size)
    canvas[mask > 0] = warped[mask > 0]
    return canvas


def as_jpeg(image: np.ndarray) -> bytes:
    ok, buffer = cv2.imencode(".jpg", image)
    assert ok
    return buffer.tobytes()


@pytest.fixture(scope="module")
def snapshot() -> np.ndarray:
    return photograph(render())


def test_the_edge_of_the_paper_is_found_in_a_photograph(snapshot: np.ndarray) -> None:
    found = paper.find(snapshot)
    assert found.found
    assert 0.25 < found.share < 0.9


def test_the_flattened_page_is_taller_than_it_is_wide(snapshot: np.ndarray) -> None:
    found = paper.find(snapshot)
    assert found.image.shape[0] > found.image.shape[1]


def test_a_photograph_with_no_page_in_it_says_so() -> None:
    noise = np.full((600, 800, 3), 90, np.uint8)
    found = paper.find(noise)
    assert not found.found
    assert found.corners is None


def test_a_photographed_report_is_read(snapshot: np.ndarray) -> None:
    seen = photo.read(as_jpeg(snapshot), "image/jpeg")
    values, _, _ = rows.read_values(seen.tokens)
    found = {v.analyte_verbatim: v.value_verbatim for v in values}

    assert found["Haemoglobin"] == "9.2"
    assert found["RBC Count"] == "4.1"
    assert found["Platelet Count"] == "210"


def test_the_lane_reports_what_it_saw(snapshot: np.ndarray) -> None:
    seen = photo.read(as_jpeg(snapshot), "image/jpeg")
    assert seen.input_class == "photo"
    assert seen.pages_found == 1
    assert seen.lines_read > 5


def test_an_anchor_is_the_region_the_detector_drew(snapshot: np.ndarray) -> None:
    seen = photo.read(as_jpeg(snapshot), "image/jpeg")
    values, _, _ = rows.read_values(seen.tokens)
    lines = {(line.box.x, line.box.y, line.box.w, line.box.h) for line in seen.pages[0].lines}

    for value in values:
        box = value.anchor.box
        assert (box.x, box.y, box.w, box.h) in lines


def test_a_blank_photograph_yields_nothing_rather_than_inventing_values() -> None:
    blank = np.full((900, 700, 3), 245, np.uint8)
    seen = photo.read(as_jpeg(blank), "image/jpeg")
    values, _, _ = rows.read_values(seen.tokens)
    assert values == []


def test_the_page_served_back_is_the_one_the_anchors_were_measured_on(
    snapshot: np.ndarray,
) -> None:
    from parchi_extraction.service import _flattened_page

    seen = photo.read(as_jpeg(snapshot), "image/jpeg")
    served = _flattened_page(as_jpeg(snapshot), "image/jpeg", 0)
    decoded = cv2.imdecode(np.frombuffer(served, np.uint8), cv2.IMREAD_COLOR)

    assert decoded.shape[:2] == seen.pages[0].image.shape[:2]
