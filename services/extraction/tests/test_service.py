import fitz
import pytest
from fastapi.testclient import TestClient

from parchi_extraction.service import app

TOKEN = "test-token-not-a-real-secret"
A4 = (595.0, 842.0)

REPORT = [
    "Sunrise Pathology",
    "Complete Blood Count",
    "Haemoglobin        9.2         g/dL        13.0 - 17.0",
    "RBC Count          4.1         mil/uL      4.5 - 5.5",
    "Platelet Count     2.41        lakh/uL     1.5 - 4.1",
]


@pytest.fixture(autouse=True)
def token(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("EXTRACTION_SERVICE_TOKEN", TOKEN)


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


def report_bytes(lines: list[str] = REPORT, pages: int = 1) -> bytes:
    doc = fitz.open()
    for _ in range(pages):
        page = doc.new_page(width=A4[0], height=A4[1])
        y = 100.0
        for line in lines:
            page.insert_text(fitz.Point(60.0, y), line, fontsize=10, fontname="cour")
            y += 22.0
    data = doc.tobytes()
    doc.close()
    return data


def post(
    client: TestClient, data: bytes, *, token: str | None = TOKEN, mime: str = "application/pdf"
):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    return client.post(
        "/extract",
        files={"file": ("report.pdf", data, mime)},
        headers=headers,
    )


class TestAuth:
    def test_the_token_can_ride_its_own_header_behind_a_gateway(self, client: TestClient) -> None:
        response = client.post(
            "/extract",
            files={"file": ("report.pdf", report_bytes(), "application/pdf")},
            headers={"Authorization": "Bearer gateway-token", "X-Parchi-Token": TOKEN},
        )
        assert response.status_code == 200

    def test_a_wrong_token_in_its_own_header_is_refused(self, client: TestClient) -> None:
        response = client.post(
            "/extract",
            files={"file": ("report.pdf", report_bytes(), "application/pdf")},
            headers={"Authorization": f"Bearer {TOKEN}", "X-Parchi-Token": "wrong"},
        )
        assert response.status_code == 401

    def test_a_request_with_no_token_is_refused(self, client: TestClient) -> None:
        assert post(client, report_bytes(), token=None).status_code == 401

    def test_a_wrong_token_is_refused(self, client: TestClient) -> None:
        assert post(client, report_bytes(), token="wrong").status_code == 401

    def test_a_token_that_is_a_prefix_of_the_real_one_is_refused(self, client: TestClient) -> None:
        assert post(client, report_bytes(), token=TOKEN[:-1]).status_code == 401

    def test_the_service_refuses_to_run_with_no_token_configured(
        self, client: TestClient, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.delenv("EXTRACTION_SERVICE_TOKEN", raising=False)
        assert post(client, report_bytes()).status_code == 503

    def test_health_needs_no_token(self, client: TestClient) -> None:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"


class TestExtracting:
    def test_a_report_comes_back_with_its_values(self, client: TestClient) -> None:
        body = post(client, report_bytes()).json()
        analytes = {v["analyteVerbatim"] for v in body["values"]}
        assert "Haemoglobin" in analytes
        assert "RBC Count" in analytes

    def test_the_value_and_its_unit_are_verbatim(self, client: TestClient) -> None:
        body = post(client, report_bytes()).json()
        hb = next(v for v in body["values"] if v["analyteVerbatim"] == "Haemoglobin")
        assert hb["valueVerbatim"] == "9.2"
        assert hb["unitVerbatim"] == "g/dL"
        assert hb["rangeVerbatim"] == "13.0 - 17.0"

    def test_every_value_carries_an_anchor_the_client_can_draw(self, client: TestClient) -> None:
        body = post(client, report_bytes()).json()
        assert body["values"]
        for value in body["values"]:
            anchor = value["anchor"]
            assert anchor["tokenIds"]
            assert 0.0 <= anchor["box"]["x"] <= 1.0
            assert anchor["box"]["w"] > 0

    def test_the_input_class_is_reported(self, client: TestClient) -> None:
        assert post(client, report_bytes()).json()["inputClass"] == "native_text"

    def test_the_engine_version_is_reported(self, client: TestClient) -> None:
        assert post(client, report_bytes()).json()["engineVersion"] == "native/0.1"


class TestCompleteness:
    def test_both_parsers_are_counted_and_agree(self, client: TestClient) -> None:
        completeness = post(client, report_bytes(pages=3)).json()["completeness"]
        assert completeness["pageCountByParser"] == {"pymupdf": 3, "pdfplumber": 3}
        assert completeness["parsersAgree"] is True
        assert completeness["pageCount"] == 3

    def test_coverage_is_reported_not_assumed(self, client: TestClient) -> None:
        completeness = post(client, report_bytes()).json()["completeness"]
        assert completeness["coverage"] == pytest.approx(1.0)
        assert completeness["pagesWithText"] == 1

    def test_a_page_with_no_text_lowers_the_coverage(self, client: TestClient) -> None:
        doc = fitz.open()
        page = doc.new_page(width=A4[0], height=A4[1])
        page.insert_text(fitz.Point(60.0, 100.0), REPORT[2], fontsize=10, fontname="cour")
        doc.new_page(width=A4[0], height=A4[1])
        data = doc.tobytes()
        doc.close()

        completeness = post(client, data).json()["completeness"]
        assert completeness["coverage"] == pytest.approx(0.5)

    def test_a_clean_read_reports_no_disagreements(self, client: TestClient) -> None:
        assert post(client, report_bytes()).json()["completeness"]["disagreements"] == []

    def test_pages_report_their_rendered_size(self, client: TestClient) -> None:
        pages = post(client, report_bytes()).json()["pages"]
        assert pages[0]["renderedWidth"] == 1653
        assert pages[0]["renderedHeight"] == 2339
        assert pages[0]["rotationApplied"] == 0


class TestRejectedInput:
    def test_an_empty_upload_is_refused(self, client: TestClient) -> None:
        assert post(client, b"").status_code == 422

    def test_bytes_that_are_not_a_pdf_are_refused(self, client: TestClient) -> None:
        assert post(client, b"this is not a pdf at all").status_code == 422

    def test_a_file_type_with_no_lane_says_so_plainly(self, client: TestClient) -> None:
        response = post(client, b"MZ\x90\x00", mime="application/zip")
        assert response.status_code == 415
        assert "lane" in response.json()["detail"]

    def test_bytes_claiming_to_be_an_image_are_refused(self, client: TestClient) -> None:
        response = post(client, b"\x89PNG\r\n\x1a\n", mime="image/png")
        assert response.status_code == 422

    def test_an_oversized_upload_is_refused(self, client: TestClient) -> None:
        assert post(client, b"%PDF-1.4\n" + b"0" * (25 * 1024 * 1024)).status_code == 413


class TestNoLeakage:
    def test_a_scanned_page_yields_nothing_rather_than_inventing_values(
        self, client: TestClient
    ) -> None:
        doc = fitz.open()
        doc.new_page(width=A4[0], height=A4[1])
        data = doc.tobytes()
        doc.close()

        body = post(client, data).json()
        assert body["values"] == []
        assert body["inputClass"] == "scan"
        assert body["completeness"]["coverage"] == 0.0


def post_page(client: TestClient, data: bytes, page: int, token: str = TOKEN):
    return client.post(
        "/page",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("report.pdf", data, "application/pdf")},
        data={"page": str(page)},
    )


def test_a_page_renders_as_a_png(client: TestClient) -> None:
    response = post_page(client, report_bytes(pages=2), 1)
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    assert response.content[:8] == b"\x89PNG\r\n\x1a\n"


def test_a_page_past_the_end_is_not_invented(client: TestClient) -> None:
    response = post_page(client, report_bytes(pages=2), 7)
    assert response.status_code == 404
    assert "2 pages" in response.json()["detail"]


def test_a_page_render_needs_the_token(client: TestClient) -> None:
    response = post_page(client, report_bytes(), 0, token="wrong")
    assert response.status_code == 401


def test_a_rendered_page_carries_the_rotation_the_reader_used(client: TestClient) -> None:
    doc = fitz.open()
    page = doc.new_page(width=A4[0], height=A4[1])
    page.insert_text(fitz.Point(60.0, 780.0), "Haemoglobin 9.2", fontsize=11, rotate=90)
    page.set_rotation(90)
    data = doc.tobytes()
    doc.close()

    response = post_page(client, data, 0)
    assert response.status_code == 200

    rendered = fitz.open(stream=response.content, filetype="png")
    assert rendered[0].rect.width > rendered[0].rect.height
    rendered.close()


def test_money_on_a_bill_is_not_stored_as_a_test_reading(client: TestClient) -> None:
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)
    rows = [
        ("Ruby Hall Clinic", ""),
        ("Invoice No 4471", ""),
        ("Bill Date : 14/03/2026", ""),
        ("Consultation", "800.00"),
        ("CGST", "0.00"),
        ("Net Payable Amount", "Rs. 800"),
    ]
    for i, (label, amount) in enumerate(rows):
        page.insert_text((50.0, 60.0 + i * 19), label, fontsize=10)
        if amount:
            page.insert_text((400.0, 60.0 + i * 19), amount, fontsize=10)
    data = doc.tobytes()
    doc.close()

    body = post(client, data).json()
    assert body["kind"] == "bill"
    assert body["values"] == []
    assert body["quality"]["grade"] == "check"
