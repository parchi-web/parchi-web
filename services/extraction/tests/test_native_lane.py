from __future__ import annotations

import fitz
import pytest

from parchi_extraction.anchor.gate import Anchored, anchor_value
from parchi_extraction.geometry import Box
from parchi_extraction.lanes import native

A4 = (595.0, 842.0)
LINE = "Haemoglobin 9.2 g/dL 13.0 - 17.0"

ORIGIN = {0: (60.0, 90.0), 90: (60.0, 780.0), 180: (535.0, 90.0), 270: (60.0, 90.0)}


def build_pdf(
    pages: int = 1,
    rotation: int = 0,
    crop: tuple[float, float, float, float] | None = None,
    text: str | None = LINE,
    at: tuple[float, float] | None = None,
    text_rotation: int | None = None,
) -> bytes:
    drawn = rotation if text_rotation is None else text_rotation
    point = at if at is not None else ORIGIN[drawn % 360]

    doc = fitz.open()
    for _ in range(pages):
        page = doc.new_page(width=A4[0], height=A4[1])
        if text:
            page.insert_text(fitz.Point(*point), text, fontsize=11, rotate=drawn)
        if crop:
            page.set_cropbox(fitz.Rect(*crop))
        if rotation:
            page.set_rotation(rotation)
    data = doc.tobytes()
    doc.close()
    return data


def find_token_run(tokens, needle: str) -> Box | None:
    from parchi_extraction.tokens import Haystack

    hay = Haystack.build(tokens)
    span = hay.find(needle)
    if span is None:
        return None
    ids = set(hay.owners_between(*span))
    boxes = [t.box for t in tokens if t.id in ids]
    box = boxes[0]
    for other in boxes[1:]:
        box = box.union(other)
    return box


class TestReadingText:
    def test_a_single_page_pdf_yields_its_characters(self) -> None:
        out = native.read(build_pdf())
        assert len(out.pages) == 1
        assert out.pages[0].text_length >= len(LINE.replace(" ", ""))

    def test_the_text_is_found_where_it_was_written(self) -> None:
        out = native.read(build_pdf())
        box = find_token_run(out.pages[0].tokens, "9.2")
        assert box is not None
        assert 0.0 < box.x < 0.5
        assert 0.0 < box.y < 0.3

    def test_both_parsers_report_the_same_page_count(self) -> None:
        out = native.read(build_pdf(pages=4))
        assert out.completeness.page_count_by_parser == {"pymupdf": 4, "pdfplumber": 4}
        assert out.completeness.parsers_agree
        assert out.completeness.page_count == 4

    def test_every_page_is_accounted_for(self) -> None:
        out = native.read(build_pdf(pages=3))
        assert [p.page_index for p in out.pages] == [0, 1, 2]
        assert out.completeness.coverage == pytest.approx(1.0)


class TestParserAgreement:
    @pytest.mark.parametrize("rotation", [0, 90, 180, 270])
    def test_the_two_parsers_place_the_ink_in_the_same_place(self, rotation: int) -> None:
        data = build_pdf(rotation=rotation)
        mu = native.read_with_pymupdf(data)
        pl = native.read_with_pdfplumber(data, [p.geometry for p in mu])
        assert native.agreement(mu, pl) == []

    def test_a_crop_box_away_from_the_origin_does_not_split_them(self) -> None:
        data = build_pdf(crop=(20.0, 30.0, 575.0, 812.0))
        mu = native.read_with_pymupdf(data)
        pl = native.read_with_pdfplumber(data, [p.geometry for p in mu])
        assert native.agreement(mu, pl) == []

    def test_a_page_count_mismatch_is_reported_rather_than_ignored(self) -> None:
        data = build_pdf(pages=2)
        mu = native.read_with_pymupdf(data)
        problems = native.agreement(mu, mu[:1])
        assert problems and "page count differs" in problems[0]


class TestRotation:
    def test_rotation_is_read_off_the_page(self) -> None:
        out = native.read(build_pdf(rotation=90))
        assert out.pages[0].geometry.rotation == 90

    def test_a_rotated_page_reports_a_landscape_render(self) -> None:
        out = native.read(build_pdf(rotation=90))
        width, height = out.pages[0].geometry.rendered_size
        assert width > height

    @pytest.mark.parametrize("rotation", [0, 90, 180, 270])
    def test_the_value_stays_on_the_page_whatever_the_rotation(self, rotation: int) -> None:
        out = native.read(build_pdf(rotation=rotation))
        box = find_token_run(out.pages[0].tokens, "9.2")
        assert box is not None
        assert 0.0 <= box.x and box.x1 <= 1.0
        assert 0.0 <= box.y and box.y1 <= 1.0

    def test_turning_the_page_moves_the_ink(self) -> None:
        upright = find_token_run(native.read(build_pdf()).pages[0].tokens, "9.2")
        turned = find_token_run(native.read(build_pdf(rotation=90)).pages[0].tokens, "9.2")
        assert upright is not None and turned is not None
        assert (upright.x, upright.y) != pytest.approx((turned.x, turned.y), abs=0.02)

    @pytest.mark.parametrize("rotation", [0, 90, 180, 270])
    def test_a_line_of_text_stays_one_line_after_the_page_turns(self, rotation: int) -> None:
        from parchi_extraction.tokens import reading_lines

        out = native.read(build_pdf(rotation=rotation))
        assert len(reading_lines(out.pages[0].tokens)) == 1

    def test_ink_written_at_the_top_left_of_an_unrotated_page_stays_there(self) -> None:
        out = native.read(build_pdf(at=(40.0, 60.0)))
        box = find_token_run(out.pages[0].tokens, "Haemoglobin")
        assert box is not None
        assert box.x < 0.5 and box.y < 0.5

    def test_text_drawn_upright_on_a_turned_page_genuinely_reads_sideways(self) -> None:
        from parchi_extraction.tokens import reading_lines

        out = native.read(build_pdf(rotation=90, text_rotation=0))
        assert len(reading_lines(out.pages[0].tokens)) > 1
        assert find_token_run(out.pages[0].tokens, "9.2") is None


class TestInputClass:
    def test_a_pdf_with_a_text_layer_is_native(self) -> None:
        assert native.read(build_pdf()).input_class == "native_text"

    def test_a_pdf_with_no_text_at_all_is_a_scan(self) -> None:
        assert native.read(build_pdf(text=None)).input_class == "scan"

    def test_a_stray_header_stamp_does_not_make_a_scan_look_native(self) -> None:
        out = native.read(build_pdf(text="A1"))
        assert out.input_class == "scan"

    def test_coverage_counts_pages_that_actually_carry_text(self) -> None:
        doc = fitz.open()
        page = doc.new_page(width=A4[0], height=A4[1])
        page.insert_text(fitz.Point(72, 120), LINE, fontsize=11)
        doc.new_page(width=A4[0], height=A4[1])
        data = doc.tobytes()
        doc.close()

        out = native.read(data)
        assert out.completeness.page_count == 2
        assert out.completeness.pages_with_text == 1
        assert out.completeness.coverage == pytest.approx(0.5)


class TestEndToEnd:
    def test_a_value_on_the_page_passes_the_gate(self) -> None:
        out = native.read(build_pdf())
        region = find_token_run(out.pages[0].tokens, "Haemoglobin9.2")
        assert region is not None
        result = anchor_value("9.2", 0, region, out.pages[0].tokens)
        assert isinstance(result, Anchored)

    def test_a_value_absent_from_the_page_is_refused(self) -> None:
        out = native.read(build_pdf())
        region = find_token_run(out.pages[0].tokens, "Haemoglobin")
        assert region is not None
        result = anchor_value("11.4", 0, region, out.pages[0].tokens)
        assert not isinstance(result, Anchored)

    @pytest.mark.parametrize("rotation", [0, 90, 180, 270])
    def test_the_gate_works_on_a_rotated_page(self, rotation: int) -> None:
        out = native.read(build_pdf(rotation=rotation))
        region = find_token_run(out.pages[0].tokens, "9.2")
        assert region is not None
        result = anchor_value("9.2", 0, region, out.pages[0].tokens)
        assert isinstance(result, Anchored)


class TestBrokenInput:
    def test_bytes_that_are_not_a_pdf_raise_rather_than_return_nothing(self) -> None:
        with pytest.raises(fitz.FileDataError):
            native.read(b"this is not a pdf")

    def test_an_empty_pdf_reports_zero_pages_and_no_coverage(self) -> None:
        doc = fitz.open()
        doc.new_page(width=A4[0], height=A4[1])
        data = doc.tobytes()
        doc.close()

        out = native.read(data)
        assert out.completeness.page_count == 1
        assert out.completeness.coverage == 0.0
        assert out.input_class == "scan"
