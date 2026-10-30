from __future__ import annotations

import fitz

from parchi_extraction.lanes import native, rows

A4 = (595.0, 842.0)

REPORT = [
    (60, "BOMBAY HOSPITAL TRUST"),
    (300, "Tel : 22067676"),
    (200, "COMPLETE   BLOOD   COUNT"),
    (60, "TEST"),
    (250, "RESULT"),
    (390, "REFERENCE INTERVAL"),
    (60, "Erythrocytes"),
    (250, "5.52"),
    (390, "4.5 -5.5 (Mill/C.mm.)"),
    (60, "Haemoglobin"),
    (250, "15.70"),
    (390, "13 - 17 (g/dl)"),
    (60, "Differential Leucocyte Count"),
    (60, "Neutrophils"),
    (250, "59 %"),
    (390, "40 - 80%"),
    (60, "Abnormalities of Erythrocytes:-"),
    (250, "Mild Hypochromasia"),
    (100, "A Few Microcytes"),
    (60, "Abnormalities of Leucocytes:-"),
    (250, "Nil"),
    (60, "HIV Antibody, Rapid Card"),
    (250, "Non Reactive"),
    (390, "Non Reactive"),
    (60, "Platelet Count"),
    (250, "102000"),
    (390, "150000 to 500000 / c.mm."),
    (60, "Low"),
    (60, "Remarks:-"),
    (150, "Trophozoites Of Plasmodium Falciparum Seen-Occassional"),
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


def read(cells: list[tuple[int, str]] = REPORT):
    return rows.read_values(native.read(build(cells)).tokens)


def readings(cells: list[tuple[int, str]] = REPORT) -> dict[str, str]:
    values, _, _ = read(cells)
    return {v.analyte_verbatim: v.value_verbatim for v in values}


def unread(cells: list[tuple[int, str]] = REPORT) -> list[str]:
    _, _, lines = read(cells)
    return [line.text for line in lines]


def test_a_finding_written_in_words_is_a_reading() -> None:
    assert readings()["Abnormalities of Erythrocytes"] == "Mild Hypochromasia"


def test_a_one_word_finding_is_a_reading() -> None:
    assert readings()["Abnormalities of Leucocytes"] == "Nil"


def test_a_finding_stops_at_the_next_column() -> None:
    assert readings()["HIV Antibody, Rapid Card"] == "Non Reactive"


def test_the_numbers_are_still_read() -> None:
    found = readings()
    assert found["Haemoglobin"] == "15.70"
    assert found["Platelet Count"] == "102000"


def test_a_column_header_is_not_a_finding() -> None:
    assert "TEST" not in readings()


def test_a_letterhead_is_not_a_finding() -> None:
    assert not any("BOMBAY" in name for name in readings())


def test_a_line_the_reader_could_not_use_is_declared() -> None:
    left = unread()
    assert "Low" in left
    assert "A Few Microcytes" in left
    assert any("Plasmodium" in line for line in left)


def test_the_letterhead_is_not_declared_as_a_missed_reading() -> None:
    assert not any("BOMBAY" in line or "MARINE" in line for line in unread())


def test_a_page_with_nothing_read_declares_all_of_it() -> None:
    barren = [(60, "Consultation notes"), (60, "Follow up in three weeks")]
    assert len(unread(barren)) == 2


def test_a_heading_that_crosses_the_column_is_not_a_finding() -> None:
    found = readings()
    assert "COMPLETE" not in found
    assert "Differential Leucocyte" not in found


def test_a_remark_is_declared_rather_than_split() -> None:
    assert not any("Trophozoites" in name for name in readings())
    assert any("Plasmodium" in line for line in unread())


URINE = [
    (60, "BOMBAY HOSPITAL TRUST"),
    (300, "Tel : 22067676"),
    (40, "Date"),
    (90, ": 11/11/2025"),
    (40, "User ID"),
    (90, ": PB1 11/11/2025 19:49"),
    (60, "PHYSICAL EXAMINATION"),
    (230, "RESULTS"),
    (60, "QUANTITY"),
    (140, ":"),
    (230, "60"),
    (280, "ml."),
    (60, "pH"),
    (120, ":"),
    (230, "6.0"),
    (60, "SP.GRAVITY"),
    (140, ":"),
    (230, "1.020"),
    (60, "CHEMICAL EXAMINATION"),
    (60, "ALBUMIN"),
    (140, ":"),
    (230, "Absent"),
    (60, "SUGAR"),
    (140, ":"),
    (230, "Absent"),
    (60, "KETONE BODIES"),
    (150, ":"),
    (230, "Absent"),
    (60, "PUS CELLS"),
    (140, ":"),
    (230, "0-1/High Power Field"),
    (60, "EPITHELIAL CELLS"),
    (230, "Occasional Squamous"),
]


def test_a_name_colon_result_form_is_read_without_ranges() -> None:
    found = readings(URINE)
    assert found["QUANTITY"] == "60"
    assert found["pH"] == "6.0"
    assert found["SP.GRAVITY"] == "1.020"
    assert found["ALBUMIN"] == "Absent"
    assert found["PUS CELLS"] == "0-1/High Power Field"
    assert found["EPITHELIAL CELLS"] == "Occasional Squamous"


def test_a_header_with_a_colon_is_not_a_form_reading() -> None:
    found = readings(URINE)
    assert "Tel" not in found
    assert "User ID" not in found
    assert "PHYSICAL EXAMINATION" not in found


def test_a_word_repeated_down_the_form_anchors_to_its_own_row() -> None:
    values, _, lines = read(URINE)
    rows_by_name = {v.analyte_verbatim: v.anchor.box.y for v in values}
    assert rows_by_name["ALBUMIN"] < rows_by_name["SUGAR"] < rows_by_name["KETONE BODIES"]
    assert not any("Absent" in line for line in (line.text for line in lines))


def test_a_section_heading_is_not_declared_as_a_missed_reading() -> None:
    assert "CHEMICAL EXAMINATION" not in unread(URINE)
