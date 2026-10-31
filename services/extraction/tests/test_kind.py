from __future__ import annotations

from parchi_extraction.lanes import kind, native, rows
from tests.test_findings import REPORT, URINE, build


def sorted_as(cells: list[tuple[int, str]]) -> kind.Sorted:
    tokens = native.read(build(cells)).tokens
    values, _, _ = rows.read_values(tokens)
    return kind.sort(tokens, values)


PRESCRIPTION = [
    (60, "Dr. Meera Kulkarni MD"),
    (60, "Shanti Clinic, Pune"),
    (60, "C/O fever and cough for 3 days"),
    (60, "Rx"),
    (60, "Tab. Paracetamol 650"),
    (250, "1-0-1"),
    (330, "after food x 5 days"),
    (60, "Syp. Ascoril"),
    (250, "BD"),
    (60, "Follow up after one week"),
]

PHARMACY = [
    (60, "Sai Medical Stores"),
    (60, "D.L. No 20B/MH/123"),
    (60, "Item"),
    (200, "Batch"),
    (260, "Exp"),
    (320, "Qty"),
    (380, "MRP"),
    (60, "Dolo 650"),
    (200, "DL2291"),
    (260, "08/27"),
    (320, "10"),
    (380, "30.91"),
    (60, "Total"),
    (380, "309.10"),
]

HOSPITAL_BILL = [
    (60, "Ruby Hall Clinic"),
    (60, "Invoice No 4471"),
    (60, "Consultation"),
    (300, "800.00"),
    (60, "CGST"),
    (300, "0.00"),
    (60, "Net Payable Amount"),
    (300, "Rs. 800"),
]


def test_a_lab_table_is_a_lab_report() -> None:
    assert sorted_as(REPORT).kind == "lab_report"


def test_a_urine_form_is_a_lab_report() -> None:
    assert sorted_as(URINE).kind == "lab_report"


def test_a_prescription_is_told_by_its_dosing() -> None:
    found = sorted_as(PRESCRIPTION)
    assert found.kind == "prescription"
    assert any("Tab" in cue for cue in found.cues)


def test_a_pharmacy_bill_is_not_filed_as_a_plain_bill() -> None:
    assert sorted_as(PHARMACY).kind == "pharmacy_bill"


def test_a_hospital_bill_is_a_bill() -> None:
    assert sorted_as(HOSPITAL_BILL).kind == "bill"


def test_a_paper_with_no_cues_says_it_is_unsure() -> None:
    found = sorted_as([(60, "Consultation notes"), (60, "Patient was seen today")])
    assert found.kind == "unsure"


def test_every_cue_was_printed_on_the_page() -> None:
    printed = " ".join(text for _, text in PRESCRIPTION).lower()
    for cue in sorted_as(PRESCRIPTION).cues:
        assert cue.lower() in printed


def test_the_letterhead_names_the_facility() -> None:
    tokens = native.read(build(URINE)).tokens
    assert kind.origin(tokens).facility == "BOMBAY HOSPITAL TRUST"


def test_the_doctor_is_read_where_the_page_names_one() -> None:
    tokens = native.read(build(PRESCRIPTION)).tokens
    assert kind.origin(tokens).doctor == "Dr. Meera Kulkarni MD"


def test_no_doctor_is_invented_when_none_is_printed() -> None:
    tokens = native.read(build(URINE)).tokens
    assert kind.origin(tokens).doctor == ""


def test_a_word_after_dr_has_to_be_a_person() -> None:
    for line in ("Dr. Report Status", "Dr. Lal PathLabs"):
        tokens = native.read(build([(60, line), (60, "Sample Collected on : 10/07/2023")])).tokens
        assert kind.origin(tokens).doctor == ""


def test_a_form_label_is_not_a_facility() -> None:
    tokens = native.read(build([(60, "PO No : 4471"), (60, "Consultation notes")])).tokens
    assert kind.origin(tokens).facility == ""
