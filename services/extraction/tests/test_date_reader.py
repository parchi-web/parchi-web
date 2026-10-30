from __future__ import annotations

import datetime as dt

import fitz

from parchi_extraction.lanes import dates, native

A4 = (595.0, 842.0)


def build(lines: list[tuple[int, str]]) -> bytes:
    doc = fitz.open()
    page = doc.new_page(width=A4[0], height=A4[1])
    y = 90.0
    previous: int | None = None
    for x, text in lines:
        if previous is not None and x <= previous:
            y += 18.0
        page.insert_text(fitz.Point(float(x), y), text, fontsize=9)
        previous = x
    data = doc.tobytes()
    doc.close()
    return data


def read(lines: list[tuple[int, str]]) -> list[dates.ReadDate]:
    return dates.read_dates(native.read(build(lines)).tokens)[0]


def days(lines: list[tuple[int, str]]) -> list[dt.date]:
    return [d.on for d in read(lines)]


def test_a_day_first_date_is_read_the_indian_way() -> None:
    assert days([(60, "Sample Collected on : 10/07/2023 10:01:31")]) == [dt.date(2023, 7, 10)]


def test_a_day_past_the_twelfth_settles_the_order_itself() -> None:
    assert days([(60, "Report Released on : 20/07/2023")]) == [dt.date(2023, 7, 20)]


def test_a_month_past_the_twelfth_is_read_as_written() -> None:
    assert days([(60, "Printed : 07/20/2023")]) == [dt.date(2023, 7, 20)]


def test_an_undecidable_order_says_so_rather_than_resolving_quietly() -> None:
    found = read([(60, "Date : 07/08/2023")])
    assert [d.on for d in found] == [dt.date(2023, 8, 7)]
    assert found[0].ambiguous

    settled = read([(60, "Date : 20/07/2023")])
    assert not settled[0].ambiguous


def test_a_day_equal_to_its_month_reads_the_same_either_way() -> None:
    found = read([(60, "Date : 11/11/2025")])
    assert not found[0].ambiguous


def test_a_colon_that_labels_something_else_does_not_label_the_date() -> None:
    found = read([(60, "User ID : PB1 11/11/2025 19:49")])
    assert found[0].label_verbatim == ""


def test_a_named_month_is_read_in_either_order() -> None:
    assert days([(60, "Date : 11 Nov 2025")]) == [dt.date(2025, 11, 11)]
    assert days([(60, "Date : Nov 11, 2025")]) == [dt.date(2025, 11, 11)]


def test_a_two_digit_year_lands_in_this_century() -> None:
    assert days([(60, "Date : 11-11-25")]) == [dt.date(2025, 11, 11)]


def test_the_label_the_page_prints_travels_with_the_date() -> None:
    found = read([(60, "Sample Collected on : 10/07/2023")])
    assert found[0].label_verbatim == "Sample Collected on"
    assert found[0].text_verbatim == "10/07/2023"


def test_an_impossible_date_is_not_read() -> None:
    assert days([(60, "Ref : 32/13/2023")]) == []


def test_an_accession_number_is_not_a_date() -> None:
    assert days([(60, "Accession No : 10002304958-02")]) == []


def test_a_telephone_number_is_not_a_date() -> None:
    assert days([(60, "Tel : 22067676")]) == []


def test_the_document_is_dated_by_the_earliest_date_of_its_episode() -> None:
    found = read(
        [
            (60, "Billing Date : 07/07/2023 12:30:22"),
            (60, "Sample Collected on : 06/07/2023 10:01:31"),
            (60, "Report Released on : 20/07/2023 20:18:12"),
        ]
    )
    assert dates.observed_on(found) == dt.date(2023, 7, 6)


def test_a_date_of_birth_does_not_date_the_document() -> None:
    found = read(
        [
            (60, "D.O.B : 14/03/1990"),
            (60, "Sample Collected on : 06/07/2023"),
            (60, "Report Released on : 20/07/2023"),
        ]
    )
    assert dt.date(1990, 3, 14) in [d.on for d in found]
    assert dates.observed_on(found) == dt.date(2023, 7, 6)


def test_a_document_with_no_date_claims_none() -> None:
    assert dates.observed_on(read([(60, "Haemoglobin 12.6 g/dL")])) is None


def test_a_stray_future_date_does_not_drag_the_window_forward() -> None:
    found = read(
        [
            (60, "Sample Collected on : 06/07/2023"),
            (60, "Report Released on : 20/07/2023"),
            (60, "User ID : PB1 11/11/2025 19:49"),
        ]
    )
    assert dates.observed_on(found) == dt.date(2023, 7, 6)


def test_a_footer_stamped_on_every_page_does_not_outvote_the_report() -> None:
    found = read(
        [
            (60, "Sample Collected on : 06/07/2023"),
            (60, "Report Released on : 20/07/2023"),
            (60, "Printed 11/11/2025"),
            (60, "Printed 11/11/2025"),
            (60, "Printed 11/11/2025"),
        ]
    )
    assert dates.observed_on(found) == dt.date(2023, 7, 6)


def test_two_dates_on_one_line_keep_their_own_labels() -> None:
    found = read([(60, "Billing Date : 07/07/2023 Report Released on : 20/07/2023")])
    assert [d.label_verbatim for d in found] == ["Billing Date", "Report Released on"]
