from __future__ import annotations

import fitz

from parchi_extraction.geometry import Box
from parchi_extraction.lanes import native, rows
from parchi_extraction.tokens import DetectedToken, Haystack, dedupe_overprint

A4 = (595.0, 842.0)

FAKE_BOLD = [(0.0, 0.0), (0.25, 0.0), (0.0, 0.25), (0.25, 0.25)]


def token(x: float, y: float, text: str, w: float = 0.01, h: float = 0.02) -> DetectedToken:
    return DetectedToken(id=f"{text}@{x},{y}", page_index=0, box=Box(x, y, w, h), text=text)


def build_pdf(lines: list[str], bold: set[int] | None = None, font: str = "helv") -> bytes:
    bold = bold or set()
    doc = fitz.open()
    page = doc.new_page(width=A4[0], height=A4[1])
    y = 100.0
    for index, line in enumerate(lines):
        passes = FAKE_BOLD if index in bold else [(0.0, 0.0)]
        for dx, dy in passes:
            page.insert_text(fitz.Point(60.0 + dx, y + dy), line, fontsize=10, fontname=font)
        y += 22.0
    data = doc.tobytes()
    doc.close()
    return data


def text_of(tokens: list[DetectedToken]) -> str:
    return Haystack.build(tokens).text


def test_coincident_copies_collapse_to_one_mark() -> None:
    copies = [token(0.1 + n * 0.0002, 0.2 + n * 0.0002, "H") for n in range(4)]
    assert len(dedupe_overprint(copies)) == 1


def test_neighbouring_identical_letters_are_two_marks() -> None:
    pair = [token(0.10, 0.2, "l"), token(0.11, 0.2, "l")]
    assert len(dedupe_overprint(pair)) == 2


def test_a_word_the_page_prints_once_is_read_once() -> None:
    out = native.read(build_pdf(["Haemoglobin 12.6 g/dL"], bold={0}))
    assert "Haemoglobin" in text_of(out.tokens)
    assert "HH" not in text_of(out.tokens)


def test_both_parsers_collapse_the_same_overprint() -> None:
    data = build_pdf(["Haemoglobin 12.6 g/dL"], bold={0})
    mu = native.read_with_pymupdf(data)
    pl = native.read_with_pdfplumber(data, [p.geometry for p in mu])
    assert "HH" not in text_of(pl[0].tokens)
    assert not native.agreement(mu, pl)


def test_an_overprinted_value_is_not_multiplied() -> None:
    out = native.read(build_pdf(["Absolute Basophil Count 00 /uL 20 - 100"], bold={0}))
    values, _, _ = rows.read_values(out.tokens)
    assert [v.value_verbatim for v in values] == ["00"]


def test_single_spaces_in_a_proportional_face_end_a_word() -> None:
    out = native.read(build_pdf(["Total Leucocyte Count 4200 4000 - 10000"]))
    values, _, _ = rows.read_values(out.tokens)
    assert [(v.analyte_verbatim, v.value_verbatim) for v in values] == [
        ("Total Leucocyte Count", "4200")
    ]


def test_a_bold_label_still_names_its_row() -> None:
    out = native.read(build_pdf(["Platelet Count 102000 150000 - 500000"], bold={0}))
    values, _, _ = rows.read_values(out.tokens)
    assert [(v.analyte_verbatim, v.value_verbatim) for v in values] == [
        ("Platelet Count", "102000")
    ]
