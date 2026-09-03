import pytest

from parchi_extraction.geometry import Box, PageGeometry, clamp_box

A4 = (0.0, 0.0, 595.0, 842.0)
OFFSET_CROP = (20.0, 50.0, 615.0, 892.0)


def approx(a: float, b: float, tol: float = 1e-9) -> bool:
    return abs(a - b) < tol


class TestOrigin:
    def test_bottom_left_of_user_space_is_top_of_nothing(self) -> None:
        g = PageGeometry(page_index=0, crop=A4)
        assert g.point(0.0, 0.0) == pytest.approx((0.0, 1.0))

    def test_top_left_of_the_page(self) -> None:
        g = PageGeometry(page_index=0, crop=A4)
        assert g.point(0.0, 842.0) == pytest.approx((0.0, 0.0))

    def test_top_right_of_the_page(self) -> None:
        g = PageGeometry(page_index=0, crop=A4)
        assert g.point(595.0, 842.0) == pytest.approx((1.0, 0.0))

    def test_centre(self) -> None:
        g = PageGeometry(page_index=0, crop=A4)
        assert g.point(297.5, 421.0) == pytest.approx((0.5, 0.5))


class TestCropBoxOffset:
    def test_a_crop_box_away_from_the_origin_still_maps_to_the_unit_square(self) -> None:
        g = PageGeometry(page_index=0, crop=OFFSET_CROP)
        assert g.point(20.0, 892.0) == pytest.approx((0.0, 0.0))
        assert g.point(615.0, 50.0) == pytest.approx((1.0, 1.0))

    def test_ignoring_the_offset_would_have_shifted_the_page(self) -> None:
        offset = PageGeometry(page_index=0, crop=OFFSET_CROP)
        origin = PageGeometry(page_index=0, crop=A4)
        assert offset.point(300.0, 400.0) != pytest.approx(origin.point(300.0, 400.0))

    def test_the_same_page_size_gives_the_same_normalised_centre(self) -> None:
        offset = PageGeometry(page_index=0, crop=OFFSET_CROP)
        assert offset.point(317.5, 471.0) == pytest.approx((0.5, 0.5))


class TestRotation:
    def test_ninety_sends_the_top_left_corner_to_the_top_right(self) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=90)
        assert g.point(0.0, 842.0) == pytest.approx((1.0, 0.0))

    def test_ninety_sends_the_bottom_left_corner_to_the_top_left(self) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=90)
        assert g.point(0.0, 0.0) == pytest.approx((0.0, 0.0))

    def test_one_eighty_sends_the_top_left_corner_to_the_bottom_right(self) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=180)
        assert g.point(0.0, 842.0) == pytest.approx((1.0, 1.0))

    def test_two_seventy_sends_the_top_left_corner_to_the_bottom_left(self) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=270)
        assert g.point(0.0, 842.0) == pytest.approx((0.0, 1.0))

    @pytest.mark.parametrize("rotation", [0, 90, 180, 270])
    def test_the_four_page_corners_always_land_on_the_four_unit_corners(
        self, rotation: int
    ) -> None:
        g = PageGeometry(page_index=0, crop=OFFSET_CROP, rotation=rotation)
        x0, y0, x1, y1 = OFFSET_CROP
        landed = {
            tuple(round(c, 9) for c in g.point(px, py))
            for px, py in [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        }
        assert landed == {(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)}

    @pytest.mark.parametrize("rotation", [0, 90, 180, 270])
    def test_the_centre_is_the_centre_under_every_rotation(self, rotation: int) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=rotation)
        assert g.point(297.5, 421.0) == pytest.approx((0.5, 0.5))

    def test_rotation_must_be_a_right_angle(self) -> None:
        with pytest.raises(ValueError, match="rotation"):
            PageGeometry(page_index=0, crop=A4, rotation=45)


class TestDisplayedAndRenderedSize:
    def test_ninety_swaps_the_axes(self) -> None:
        upright = PageGeometry(page_index=0, crop=A4)
        turned = PageGeometry(page_index=0, crop=A4, rotation=90)
        assert upright.displayed_size == (595.0, 842.0)
        assert turned.displayed_size == (842.0, 595.0)

    def test_one_eighty_does_not(self) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=180)
        assert g.displayed_size == (595.0, 842.0)

    def test_a4_at_two_hundred_dpi(self) -> None:
        g = PageGeometry(page_index=0, crop=A4)
        assert g.rendered_size == (1653, 2339)

    def test_rendered_size_follows_the_rotation(self) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=270)
        assert g.rendered_size == (2339, 1653)


class TestBox:
    def test_a_box_keeps_its_shape_at_rotation_zero(self) -> None:
        g = PageGeometry(page_index=0, crop=A4)
        b = g.box(0.0, 421.0, 297.5, 842.0)
        assert (b.x, b.y, b.w, b.h) == pytest.approx((0.0, 0.0, 0.5, 0.5))

    def test_a_box_is_carried_round_by_the_rotation(self) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=180)
        b = g.box(0.0, 421.0, 297.5, 842.0)
        assert (b.x, b.y, b.w, b.h) == pytest.approx((0.5, 0.5, 0.5, 0.5))

    @pytest.mark.parametrize("rotation", [0, 90, 180, 270])
    def test_area_is_preserved_because_right_angles_are_exact(self, rotation: int) -> None:
        g = PageGeometry(page_index=0, crop=A4, rotation=rotation)
        b = g.box(100.0, 200.0, 300.0, 500.0)
        assert b.w * b.h == pytest.approx((200.0 / 595.0) * (300.0 / 842.0))

    def test_top_left_input_agrees_with_user_space_input(self) -> None:
        g = PageGeometry(page_index=0, crop=OFFSET_CROP, rotation=90)
        from_user_space = g.box(20.0 + 10.0, 50.0 + 642.0, 20.0 + 110.0, 50.0 + 742.0)
        from_top_left = g.box_from_top_left(10.0, 100.0, 110.0, 200.0)
        assert (from_top_left.x, from_top_left.y, from_top_left.w, from_top_left.h) == (
            pytest.approx(
                (from_user_space.x, from_user_space.y, from_user_space.w, from_user_space.h)
            )
        )

    def test_a_negative_extent_is_rejected_rather_than_normalised(self) -> None:
        with pytest.raises(ValueError, match="negative extent"):
            Box(0.5, 0.5, -0.1, 0.2)


class TestBoxAlgebra:
    def test_overlapping_boxes_intersect(self) -> None:
        assert Box(0.0, 0.0, 0.5, 0.5).intersects(Box(0.4, 0.4, 0.5, 0.5))

    def test_touching_edges_do_not_count_as_intersecting(self) -> None:
        assert not Box(0.0, 0.0, 0.5, 0.5).intersects(Box(0.5, 0.0, 0.5, 0.5))

    def test_containment_is_strict_without_slack(self) -> None:
        outer = Box(0.1, 0.1, 0.5, 0.5)
        assert outer.contains(Box(0.2, 0.2, 0.1, 0.1))
        assert not outer.contains(Box(0.05, 0.2, 0.1, 0.1))

    def test_slack_admits_a_box_that_pokes_out_slightly(self) -> None:
        outer = Box(0.1, 0.1, 0.5, 0.5)
        assert outer.contains(Box(0.09, 0.2, 0.1, 0.1), slack=0.02)

    def test_union_covers_both(self) -> None:
        u = Box(0.1, 0.1, 0.2, 0.2).union(Box(0.5, 0.4, 0.1, 0.1))
        assert (u.x, u.y, u.x1, u.y1) == pytest.approx((0.1, 0.1, 0.6, 0.5))


class TestClamping:
    def test_a_character_just_off_the_page_is_trimmed_not_dropped(self) -> None:
        b = clamp_box(Box(-0.01, 0.5, 0.1, 0.1))
        assert b.x == 0.0
        assert b.x1 == pytest.approx(0.09)

    def test_a_box_entirely_off_the_page_collapses_to_zero(self) -> None:
        b = clamp_box(Box(1.2, 0.5, 0.1, 0.1))
        assert b.w == 0.0

    def test_a_box_inside_the_page_is_untouched(self) -> None:
        original = Box(0.2, 0.3, 0.1, 0.1)
        b = clamp_box(original)
        assert (b.x, b.y, b.w, b.h) == pytest.approx((0.2, 0.3, 0.1, 0.1))


class TestRejectedGeometry:
    def test_an_empty_crop_box_is_refused(self) -> None:
        with pytest.raises(ValueError, match="empty crop box"):
            PageGeometry(page_index=0, crop=(10.0, 10.0, 10.0, 200.0))

    def test_an_inverted_crop_box_is_refused(self) -> None:
        with pytest.raises(ValueError, match="empty crop box"):
            PageGeometry(page_index=0, crop=(100.0, 0.0, 10.0, 200.0))
