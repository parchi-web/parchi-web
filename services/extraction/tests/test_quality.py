from __future__ import annotations

from parchi_extraction.lanes.quality import grade

CLEAN = {
    "input_class": "native_text",
    "kind": "lab_report",
    "coverage": 1.0,
    "parsers_agree": True,
    "values": 20,
    "refused": 0,
    "unread": 1,
    "dated": True,
    "date_ambiguous": False,
}


def with_(**changes):
    return grade(**{**CLEAN, **changes})


def test_a_fully_read_digital_report_is_clear() -> None:
    found = with_()
    assert found.grade == "clear"
    assert found.reasons == []


def test_a_photo_is_never_clear_while_one_reader_reads_it() -> None:
    found = with_(input_class="photo")
    assert found.grade == "check"
    assert any("one reader" in r for r in found.reasons)


def test_a_lab_report_with_no_readings_is_unread() -> None:
    assert with_(values=0).grade == "unread"


def test_a_blank_file_is_unread() -> None:
    assert with_(coverage=0.0).grade == "unread"


def test_a_prescription_without_readings_is_kept_but_checked() -> None:
    found = with_(kind="prescription", values=0)
    assert found.grade == "check"
    assert any("only the type and date" in r for r in found.reasons)


def test_dropped_readings_are_counted_in_the_reason() -> None:
    found = with_(refused=2)
    assert found.grade == "check"
    assert "2 readings were dropped" in " ".join(found.reasons)


def test_many_unread_lines_send_it_for_a_check() -> None:
    assert with_(unread=9).grade == "check"


def test_a_missing_or_two_way_date_is_said() -> None:
    assert "no date" in " ".join(with_(dated=False).reasons)
    assert "day first or month first" in " ".join(with_(date_ambiguous=True).reasons)
