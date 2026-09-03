from __future__ import annotations

import fitz

from parchi_extraction.lanes import native, rows

A4 = (595.0, 842.0)

LETTERHEAD = [
    (60, "BOMBAY HOSPITAL TRUST"),
    (300, "Tel : 22067676"),
    (60, "12,MARINE LINES,MUMBAI - 400 020"),
    (60, "User ID : PB1 11/11/2025 19:49"),
    (300, "Lab No : 234299"),
]

TABLE = [
    (60, "TEST"),
    (250, "RESULT"),
    (390, "REFERENCE INTERVAL"),
    (60, "Erythrocytes"),
    (250, "5.52"),
    (390, "4.5 -5.5 (Mill/C.mm.)"),
    (60, "Haemoglobin"),
    (250, "15.70"),
    (390, "13 - 17 (g/dl)"),
    (60, "Total Leucocyte Count"),
    (250, "4200"),
    (390, "4000 - 10,000/C.mm"),
    (60, "Neutrophils"),
    (250, "59   %"),
    (390, "40 - 80%"),
    (70, "Segmented forms"),
    (190, "57 %"),
    (70, "Band Forms"),
    (190, "02 %"),
    (60, "Lymphocytes"),
    (250, "28 %"),
    (390, "20 - 40%"),
    (60, "Platelet Count"),
    (250, "102000"),
    (390, "150000 to 500000 / c.mm."),
]


def build(cells: list[tuple[int, str]]) -> bytes:
    doc = fitz.open()
    page = doc.new_page(width=A4[0], height=A4[1])
    y = 80.0
    previous: int | None = None
    for x, text in cells:
        if previous is not None and x <= previous:
            y += 17.0
        page.insert_text(fitz.Point(float(x), y), text, fontsize=9)
        previous = x
    data = doc.tobytes()
    doc.close()
    return data


def read(cells: list[tuple[int, str]]):
    return rows.read_values(native.read(build(cells)).tokens)[0]


def analytes(cells: list[tuple[int, str]]) -> list[str]:
    return [v.analyte_verbatim for v in read(cells)]


def test_a_telephone_number_is_not_a_result() -> None:
    assert not any("Tel" in name for name in analytes(LETTERHEAD + TABLE))


def test_a_postal_address_is_not_a_result() -> None:
    assert not any("MARINE" in name for name in analytes(LETTERHEAD + TABLE))


def test_an_accession_line_is_not_a_result() -> None:
    assert not any("Lab No" in name for name in analytes(LETTERHEAD + TABLE))


def test_the_table_underneath_is_read_whole() -> None:
    assert analytes(LETTERHEAD + TABLE) == [
        "Erythrocytes",
        "Haemoglobin",
        "Total Leucocyte Count",
        "Neutrophils",
        "Segmented forms",
        "Band Forms",
        "Lymphocytes",
        "Platelet Count",
    ]


def test_a_range_keeps_the_unit_the_page_printed_on_it() -> None:
    found = {v.analyte_verbatim: v.range_verbatim for v in read(LETTERHEAD + TABLE)}
    assert found["Neutrophils"] == "40 - 80%"
    assert found["Total Leucocyte Count"] == "4000 - 10,000/C.mm"
    assert found["Erythrocytes"] == "4.5 -5.5 (Mill/C.mm.)"


def test_a_row_with_no_unit_and_no_range_needs_a_column_around_it() -> None:
    assert analytes(LETTERHEAD) == []
