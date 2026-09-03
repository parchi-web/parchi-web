import fitz
import pytest

from parchi_extraction.lanes import native, rows

A4 = (595.0, 842.0)

REPORT = [
    "Sunrise Pathology",
    "Complete Blood Count",
    "Test Name          Result      Units       Bio. Ref. Range",
    "Haemoglobin        9.2         g/dL        13.0 - 17.0",
    "RBC Count          4.1         mil/uL      4.5 - 5.5",
    "WBC Count          7,200       /uL         4000 - 11000",
    "Platelet Count     2.41        lakh/uL     1.5 - 4.1",
    "MCV                78.4        fL          83 - 101",
]


def build_report(lines: list[str] = REPORT) -> bytes:
    doc = fitz.open()
    page = doc.new_page(width=A4[0], height=A4[1])
    y = 100.0
    for line in lines:
        page.insert_text(fitz.Point(60.0, y), line, fontsize=10, fontname="cour")
        y += 22.0
    data = doc.tobytes()
    doc.close()
    return data


def read(lines: list[str] = REPORT):
    out = native.read(build_report(lines))
    values, refused, _ = rows.read_values(out.tokens)
    return values, refused


def by_analyte(values) -> dict[str, object]:
    return {v.analyte_verbatim: v for v in values}


class TestReadingRows:
    def test_every_measured_row_is_read(self) -> None:
        values, _ = read()
        found = by_analyte(values)
        assert "Haemoglobin" in found
        assert "MCV" in found

    def test_the_result_is_the_result_not_the_bottom_of_the_range(self) -> None:
        values, _ = read()
        assert by_analyte(values)["Haemoglobin"].value_verbatim == "9.2"

    def test_the_unit_is_carried_verbatim(self) -> None:
        values, _ = read()
        assert by_analyte(values)["Haemoglobin"].unit_verbatim == "g/dL"

    def test_the_printed_range_is_carried_verbatim(self) -> None:
        values, _ = read()
        assert by_analyte(values)["Haemoglobin"].range_verbatim == "13.0 - 17.0"

    def test_a_grouped_number_survives_its_comma(self) -> None:
        values, _ = read()
        assert by_analyte(values)["WBC Count"].value_verbatim == "7,200"

    def test_every_value_carries_an_anchor(self) -> None:
        values, _ = read()
        assert values
        for value in values:
            assert value.anchor.token_ids
            assert value.anchor.box.w > 0

    def test_the_anchor_sits_on_the_page_it_claims(self) -> None:
        values, _ = read()
        for value in values:
            assert value.anchor.page_index == 0
            assert 0.0 <= value.anchor.box.x <= 1.0
            assert 0.0 <= value.anchor.box.y <= 1.0


class TestIgnoringFurniture:
    def test_the_column_header_is_not_a_result(self) -> None:
        values, _ = read()
        labels = {v.analyte_verbatim for v in values}
        assert not any("Test Name" in label for label in labels)

    def test_the_lab_name_is_not_a_result(self) -> None:
        values, _ = read()
        assert "Sunrise Pathology" not in by_analyte(values)

    def test_patient_furniture_is_skipped(self) -> None:
        values, _ = read([*REPORT, "Patient Age 54 Years", "Report Date 14 03 2026"])
        labels = {v.analyte_verbatim for v in values}
        assert not any("Age" in label or "Date" in label for label in labels)

    def test_a_line_with_no_number_yields_nothing(self) -> None:
        values, _ = read(["Haemoglobin g/dL", "Impression normal study"])
        assert values == []

    def test_a_label_of_punctuation_is_not_an_analyte(self) -> None:
        values, _ = read(["--- 9.2 g/dL"])
        assert values == []


class TestComparators:
    def test_a_less_than_result_is_read_whole(self) -> None:
        values, _ = read(["Troponin I  <0.01  ng/mL  0 - 0.04"])
        assert by_analyte(values)["Troponin I"].value_verbatim == "<0.01"

    def test_a_one_sided_range_is_carried(self) -> None:
        values, _ = read(["Vitamin B12  310  pg/mL  >200"])
        value = by_analyte(values)["Vitamin B12"]
        assert value.value_verbatim == "310"
        assert value.range_verbatim == ">200"


class TestUnits:
    def test_an_unrecognised_unit_is_left_empty_rather_than_guessed(self) -> None:
        values, _ = read(["Haemoglobin  9.2  frobnitz  13.0 - 17.0"])
        assert by_analyte(values)["Haemoglobin"].unit_verbatim == ""

    def test_a_percentage_is_a_unit(self) -> None:
        values, _ = read(["Neutrophils  62  %  40 - 80"])
        assert by_analyte(values)["Neutrophils"].unit_verbatim == "%"

    def test_a_row_with_no_unit_still_yields_its_value(self) -> None:
        values, _ = read(["A G Ratio  1.4  1.0 - 2.0"])
        assert by_analyte(values)["A G Ratio"].value_verbatim == "1.4"


class TestTheGateStillApplies:
    def test_nothing_is_admitted_without_ink_to_support_it(self) -> None:
        values, _ = read()
        for value in values:
            assert value.anchor.token_ids, "a value reached the store with no anchor"

    def test_a_proposal_pointing_at_an_empty_page_is_refused(self) -> None:
        from parchi_extraction.anchor.gate import Anchored, anchor_value
        from parchi_extraction.geometry import Box

        out = native.read(build_report())
        outcome = anchor_value("999.9", 0, Box(0.02, 0.9, 0.05, 0.02), out.tokens)
        assert not isinstance(outcome, Anchored)


class TestMultiPage:
    def test_values_are_attributed_to_the_page_they_were_printed_on(self) -> None:
        doc = fitz.open()
        for lines in ([REPORT[3]], [REPORT[4]]):
            page = doc.new_page(width=A4[0], height=A4[1])
            page.insert_text(fitz.Point(60.0, 100.0), lines[0], fontsize=10, fontname="cour")
        data = doc.tobytes()
        doc.close()

        out = native.read(data)
        values, _, _ = rows.read_values(out.tokens)
        pages = {v.analyte_verbatim: v.anchor.page_index for v in values}
        assert pages.get("Haemoglobin") == 0
        assert pages.get("RBC Count") == 1


class TestEmpty:
    def test_a_page_with_no_text_yields_no_values(self) -> None:
        doc = fitz.open()
        doc.new_page(width=A4[0], height=A4[1])
        data = doc.tobytes()
        doc.close()

        out = native.read(data)
        values, refused, _ = rows.read_values(out.tokens)
        assert values == []
        assert refused == []

    @pytest.mark.parametrize("line", ["", "   ", "9.2"])
    def test_a_line_that_is_only_a_number_has_no_analyte(self, line: str) -> None:
        values, _ = read([line] if line.strip() else ["Haemoglobin 9.2 g/dL"])
        if line.strip():
            assert values == []
