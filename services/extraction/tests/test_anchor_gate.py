import pytest

from parchi_extraction.anchor.gate import Anchored, Refusal, Rejected, anchor_value
from parchi_extraction.geometry import Box
from parchi_extraction.tokens import DetectedToken

ROW = Box(0.10, 0.40, 0.60, 0.03)


def tok(id: str, x: float, text: str, y: float = 0.405, w: float = 0.05) -> DetectedToken:
    return DetectedToken(id=id, page_index=0, box=Box(x, y, w, 0.02), text=text)


CBC_ROW = [
    tok("t1", 0.11, "Haemoglobin", w=0.14),
    tok("t2", 0.40, "9.2"),
    tok("t3", 0.48, "g/dL"),
    tok("t4", 0.58, "13.0"),
    tok("t5", 0.63, "-", w=0.01),
    tok("t6", 0.65, "17.0"),
]


class TestAdmitting:
    def test_a_value_printed_inside_the_region_is_anchored(self) -> None:
        out = anchor_value("9.2", 0, ROW, CBC_ROW)
        assert isinstance(out, Anchored)
        assert out.anchor.token_ids == ["t2"]

    def test_the_anchor_box_covers_the_matched_ink_not_the_claimed_region(self) -> None:
        out = anchor_value("9.2", 0, ROW, CBC_ROW)
        assert isinstance(out, Anchored)
        assert out.anchor.box.x == pytest.approx(0.40)
        assert out.anchor.box.w == pytest.approx(0.05)

    def test_a_value_split_across_tokens_is_still_found(self) -> None:
        split = [tok("a", 0.40, "9", w=0.02), tok("b", 0.42, "."), tok("c", 0.44, "2")]
        out = anchor_value("9.2", 0, ROW, split)
        assert isinstance(out, Anchored)
        assert out.anchor.token_ids == ["a", "b", "c"]

    def test_the_anchor_box_spans_every_token_the_value_touched(self) -> None:
        split = [tok("a", 0.40, "9", w=0.02), tok("b", 0.42, "."), tok("c", 0.44, "2")]
        out = anchor_value("9.2", 0, ROW, split)
        assert isinstance(out, Anchored)
        assert out.anchor.box.x == pytest.approx(0.40)
        assert out.anchor.box.x1 == pytest.approx(0.49)

    def test_spacing_in_the_proposal_does_not_have_to_match_the_page(self) -> None:
        out = anchor_value("13.0 - 17.0", 0, ROW, CBC_ROW)
        assert isinstance(out, Anchored)
        assert out.anchor.token_ids == ["t4", "t5", "t6"]

    def test_a_unicode_minus_is_the_same_minus(self) -> None:
        out = anchor_value("13.0−17.0", 0, ROW, CBC_ROW)
        assert isinstance(out, Anchored)

    def test_a_unit_is_anchored_like_any_other_string(self) -> None:
        out = anchor_value("g/dL", 0, ROW, CBC_ROW)
        assert isinstance(out, Anchored)
        assert out.anchor.token_ids == ["t3"]


class TestRefusingHallucinations:
    def test_a_value_that_is_not_on_the_page_is_refused(self) -> None:
        out = anchor_value("11.4", 0, ROW, CBC_ROW)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NOT_FOUND_IN_INK

    def test_a_value_printed_elsewhere_is_refused_for_this_region(self) -> None:
        far = [tok("z", 0.40, "9.2", y=0.80)]
        out = anchor_value("9.2", 0, ROW, far)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NO_TOKENS_IN_REGION

    def test_a_region_with_no_ink_at_all_is_refused(self) -> None:
        out = anchor_value("9.2", 0, Box(0.01, 0.01, 0.05, 0.02), CBC_ROW)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NO_TOKENS_IN_REGION

    def test_a_value_on_another_page_does_not_count(self) -> None:
        other = [DetectedToken("p2", 1, Box(0.40, 0.405, 0.05, 0.02), "9.2")]
        out = anchor_value("9.2", 0, ROW, other)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NO_TOKENS_IN_REGION

    def test_a_number_hidden_inside_a_longer_number_is_refused(self) -> None:
        longer = [tok("t", 0.40, "19.24")]
        out = anchor_value("9.2", 0, ROW, longer)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NOT_FOUND_IN_INK

    def test_a_leading_digit_dropped_from_the_page_value_is_refused(self) -> None:
        longer = [tok("t", 0.40, "119.2")]
        out = anchor_value("19.2", 0, ROW, longer)
        assert isinstance(out, Rejected)

    def test_a_trailing_digit_dropped_from_the_page_value_is_refused(self) -> None:
        longer = [tok("t", 0.40, "9.25")]
        out = anchor_value("9.2", 0, ROW, longer)
        assert isinstance(out, Rejected)

    def test_the_whole_number_still_matches_when_it_stands_alone(self) -> None:
        out = anchor_value("19.24", 0, ROW, [tok("t", 0.40, "19.24")])
        assert isinstance(out, Anchored)

    def test_a_number_next_to_a_word_is_not_blocked_by_the_boundary_rule(self) -> None:
        page = [tok("a", 0.40, "page", w=0.04), tok("b", 0.45, "2", w=0.01)]
        out = anchor_value("2", 0, ROW, page)
        assert isinstance(out, Anchored)

    def test_removing_the_decimal_point_is_not_a_match(self) -> None:
        out = anchor_value("92", 0, ROW, CBC_ROW)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NOT_FOUND_IN_INK


class TestMalformedProposals:
    def test_an_empty_value_is_refused(self) -> None:
        out = anchor_value("", 0, ROW, CBC_ROW)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.EMPTY_VALUE

    def test_a_value_of_only_whitespace_is_refused(self) -> None:
        out = anchor_value("   ", 0, ROW, CBC_ROW)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.EMPTY_VALUE

    def test_a_region_with_no_area_is_refused(self) -> None:
        out = anchor_value("9.2", 0, Box(0.4, 0.4, 0.0, 0.0), CBC_ROW)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.REGION_OFF_PAGE

    def test_no_tokens_at_all_is_refused(self) -> None:
        out = anchor_value("9.2", 0, ROW, [])
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NO_TOKENS_IN_REGION


class TestSlack:
    def test_a_token_clipped_by_a_hair_is_still_admitted(self) -> None:
        just_outside = [tok("t", 0.695, "9.2", w=0.02)]
        out = anchor_value("9.2", 0, ROW, just_outside, slack=0.01)
        assert isinstance(out, Anchored)

    def test_slack_does_not_reach_across_the_page(self) -> None:
        elsewhere = [tok("t", 0.90, "9.2")]
        out = anchor_value("9.2", 0, ROW, elsewhere, slack=0.01)
        assert isinstance(out, Rejected)

    def test_zero_slack_is_honoured(self) -> None:
        touching = [tok("t", 0.705, "9.2", w=0.02)]
        assert isinstance(anchor_value("9.2", 0, ROW, touching, slack=0.0), Rejected)


class TestReadingOrder:
    def test_tokens_given_out_of_order_are_read_left_to_right(self) -> None:
        jumbled = [tok("c", 0.44, "2"), tok("a", 0.40, "9", w=0.02), tok("b", 0.42, ".")]
        out = anchor_value("9.2", 0, ROW, jumbled)
        assert isinstance(out, Anchored)
        assert out.anchor.token_ids == ["a", "b", "c"]

    def test_a_value_does_not_form_across_two_separate_lines(self) -> None:
        stacked = [
            tok("top", 0.40, "9", y=0.402, w=0.02),
            DetectedToken("bottom", 0, Box(0.40, 0.60, 0.02, 0.02), ".2"),
        ]
        wide = Box(0.10, 0.39, 0.60, 0.25)
        out = anchor_value("9.2", 0, wide, stacked)
        assert isinstance(out, Rejected)
        assert out.reason is Refusal.NOT_FOUND_IN_INK

    def test_a_value_on_one_line_is_unaffected_by_the_line_break(self) -> None:
        stacked = [
            tok("top", 0.40, "9.2", y=0.402),
            DetectedToken("bottom", 0, Box(0.40, 0.60, 0.02, 0.02), "4.1"),
        ]
        wide = Box(0.10, 0.39, 0.60, 0.25)
        out = anchor_value("9.2", 0, wide, stacked)
        assert isinstance(out, Anchored)
        assert out.anchor.token_ids == ["top"]
