from __future__ import annotations

import datetime as dt
import hmac
import logging
import os
from pathlib import Path
from typing import Annotated, Literal

import cv2
import fitz
from fastapi import Depends, FastAPI, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field

from parchi_extraction.lanes import dates, kind, native, photo, quality, rows

log = logging.getLogger("parchi.extraction")

LOCAL_ENV = Path(__file__).resolve().parents[3] / ".env.local"


def _token_from_local_env() -> None:
    if os.environ.get("EXTRACTION_SERVICE_TOKEN") or not LOCAL_ENV.is_file():
        return
    for line in LOCAL_ENV.read_text(encoding="utf-8").splitlines():
        name, _, value = line.partition("=")
        if name.strip() == "EXTRACTION_SERVICE_TOKEN" and value.strip():
            os.environ["EXTRACTION_SERVICE_TOKEN"] = value.strip()
            return


_token_from_local_env()

MAX_BYTES = 25 * 1024 * 1024
ENGINE_VERSION = native.ENGINE_VERSION

PAGE_RENDER_DPI = 130

IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}


class BoxOut(BaseModel):
    x: float
    y: float
    w: float
    h: float


class AnchorOut(BaseModel):
    page_index: int = Field(serialization_alias="pageIndex")
    box: BoxOut
    token_ids: list[str] = Field(serialization_alias="tokenIds")


class ValueOut(BaseModel):
    analyte_verbatim: str = Field(serialization_alias="analyteVerbatim")
    value_verbatim: str = Field(serialization_alias="valueVerbatim")
    unit_verbatim: str = Field(serialization_alias="unitVerbatim")
    range_verbatim: str = Field(serialization_alias="rangeVerbatim")
    anchor: AnchorOut


class DateOut(BaseModel):
    text_verbatim: str = Field(serialization_alias="textVerbatim")
    label_verbatim: str = Field(serialization_alias="labelVerbatim")
    on: dt.date
    ambiguous: bool
    anchor: AnchorOut


class UnreadOut(BaseModel):
    page_index: int = Field(serialization_alias="pageIndex")
    text: str
    box: BoxOut


class RefusedOut(BaseModel):
    analyte_verbatim: str = Field(serialization_alias="analyteVerbatim")
    value_verbatim: str = Field(serialization_alias="valueVerbatim")
    page_index: int = Field(serialization_alias="pageIndex")
    reason: str
    detail: str


class PageOut(BaseModel):
    page_index: int = Field(serialization_alias="pageIndex")
    rendered_width: int = Field(serialization_alias="renderedWidth")
    rendered_height: int = Field(serialization_alias="renderedHeight")
    rotation_applied: int = Field(serialization_alias="rotationApplied")
    has_text: bool = Field(serialization_alias="hasText")


class CompletenessOut(BaseModel):
    page_count_by_parser: dict[str, int] = Field(serialization_alias="pageCountByParser")
    parsers_agree: bool = Field(serialization_alias="parsersAgree")
    page_count: int | None = Field(serialization_alias="pageCount")
    pages_with_text: int = Field(serialization_alias="pagesWithText")
    coverage: float
    disagreements: list[str]


class QualityOut(BaseModel):
    grade: Literal["clear", "check", "unread"]
    reasons: list[str]


class ExtractOut(BaseModel):
    engine_version: str = Field(serialization_alias="engineVersion")
    input_class: Literal["native_text", "scan", "photo"] = Field(serialization_alias="inputClass")
    kind: Literal["lab_report", "prescription", "bill", "pharmacy_bill", "unsure"]
    kind_cues: list[str] = Field(serialization_alias="kindCues")
    facility: str
    doctor: str
    quality: QualityOut
    pages: list[PageOut]
    completeness: CompletenessOut
    observed_on: dt.date | None = Field(serialization_alias="observedOn")
    dates: list[DateOut]
    values: list[ValueOut]
    refused: list[RefusedOut]
    unread: list[UnreadOut]


app = FastAPI(title="parchi-extraction", version=ENGINE_VERSION, docs_url=None, redoc_url=None)


def require_token(
    authorization: Annotated[str | None, Header()] = None,
    x_parchi_token: Annotated[str | None, Header()] = None,
) -> None:
    expected = os.environ.get("EXTRACTION_SERVICE_TOKEN", "")
    if not expected:
        raise HTTPException(503, "extraction service has no token configured")

    supplied = (x_parchi_token or (authorization or "").removeprefix("Bearer ")).strip()
    if not supplied or not hmac.compare_digest(supplied, expected):
        raise HTTPException(401, "unauthorised")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "engine": ENGINE_VERSION}


@app.post("/page")
async def page_image(
    file: UploadFile,
    page: Annotated[int, Form()] = 0,
    flatten: Annotated[bool, Form()] = False,
    _: Annotated[None, Depends(require_token)] = None,
) -> Response:
    data = await file.read()

    if not data:
        raise HTTPException(422, "the upload was empty")
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "the upload is over 25 MB")
    if page < 0:
        raise HTTPException(422, "page index cannot be negative")

    content_type = (file.content_type or "").split(";")[0].strip()
    png = _flattened_page(data, content_type, page) if flatten else _rendered_page(data, page)

    log.info("rendered page index=%s flattened=%s bytes=%s", page, flatten, len(png))
    return Response(png, media_type="image/png")


def _rendered_page(data: bytes, page: int) -> bytes:
    try:
        with fitz.open(stream=data, filetype="pdf") as doc:
            if page >= doc.page_count:
                raise HTTPException(404, f"this document has {doc.page_count} pages")
            return doc[page].get_pixmap(dpi=PAGE_RENDER_DPI).tobytes("png")
    except HTTPException:
        raise
    except Exception as err:
        log.warning("page render failed: %s", type(err).__name__)
        raise HTTPException(422, "that page could not be rendered") from err


def _flattened_page(data: bytes, content_type: str, page: int) -> bytes:
    try:
        rasters = (
            photo.rasterise(data) if content_type == "application/pdf" else [photo.decode(data)]
        )
    except Exception as err:
        log.warning("page decode failed: %s", type(err).__name__)
        raise HTTPException(422, "that page could not be rendered") from err

    if page >= len(rasters):
        raise HTTPException(404, f"this document has {len(rasters)} pages")

    straight, _, _ = photo.page_image(rasters[page])
    ok, buffer = cv2.imencode(".png", straight)
    if not ok:
        raise HTTPException(422, "that page could not be rendered")
    return buffer.tobytes()


@app.post("/extract", response_model=ExtractOut, response_model_by_alias=True)
async def extract(
    file: UploadFile,
    _: Annotated[None, Depends(require_token)] = None,
) -> ExtractOut:
    data = await file.read()

    if not data:
        raise HTTPException(422, "the upload was empty")
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "the upload is over 25 MB")

    content_type = (file.content_type or "").split(";")[0].strip()
    if content_type not in IMAGE_TYPES and content_type != "application/pdf":
        raise HTTPException(415, f"no lane handles {content_type or 'that file type'} yet")

    if content_type in IMAGE_TYPES:
        return _photographed(data, content_type)

    try:
        read = native.read(data)
    except Exception as err:
        log.warning("extraction failed: %s", type(err).__name__)
        raise HTTPException(422, "that PDF could not be read") from err

    if read.completeness.coverage <= 0:
        return _photographed(data, content_type)

    mu_pages = read.pages
    pl_pages = native.read_with_pdfplumber(data, [p.geometry for p in mu_pages])
    disagreements = native.agreement(mu_pages, pl_pages)

    values, refused, unread = rows.read_values(read.tokens)
    values, refused, unread = _only_test_readings(read.tokens, values, refused, unread)
    found_dates, _ = dates.read_dates(read.tokens)
    observed = dates.observed_on(found_dates)

    log.info(
        "extracted document pages=%s values=%s dates=%s refused=%s unread=%s dated=%s",
        read.completeness.page_count,
        len(values),
        len(found_dates),
        len(refused),
        len(unread),
        observed is not None,
    )

    return ExtractOut(
        engine_version=ENGINE_VERSION,
        input_class=read.input_class,  # type: ignore[arg-type]
        **_described(
            read.tokens,
            values,
            input_class=read.input_class,
            coverage=read.completeness.coverage,
            parsers_agree=read.completeness.parsers_agree and not disagreements,
            refused=len(refused),
            unread=len(unread),
            found_dates=found_dates,
            observed=observed,
        ),
        pages=[
            PageOut(
                page_index=page.page_index,
                rendered_width=page.geometry.rendered_size[0],
                rendered_height=page.geometry.rendered_size[1],
                rotation_applied=page.geometry.rotation,
                has_text=page.text_length >= native.TEXT_LAYER_FLOOR,
            )
            for page in mu_pages
        ],
        completeness=CompletenessOut(
            page_count_by_parser=read.completeness.page_count_by_parser,
            parsers_agree=read.completeness.parsers_agree,
            page_count=read.completeness.page_count,
            pages_with_text=read.completeness.pages_with_text,
            coverage=read.completeness.coverage,
            disagreements=disagreements,
        ),
        observed_on=observed,
        dates=[
            DateOut(
                text_verbatim=d.text_verbatim,
                label_verbatim=d.label_verbatim,
                on=d.on,
                ambiguous=d.ambiguous,
                anchor=AnchorOut(
                    page_index=d.anchor.page_index,
                    box=BoxOut(
                        x=d.anchor.box.x,
                        y=d.anchor.box.y,
                        w=d.anchor.box.w,
                        h=d.anchor.box.h,
                    ),
                    token_ids=d.anchor.token_ids,
                ),
            )
            for d in found_dates
        ],
        values=[
            ValueOut(
                analyte_verbatim=v.analyte_verbatim,
                value_verbatim=v.value_verbatim,
                unit_verbatim=v.unit_verbatim,
                range_verbatim=v.range_verbatim,
                anchor=AnchorOut(
                    page_index=v.anchor.page_index,
                    box=BoxOut(
                        x=v.anchor.box.x,
                        y=v.anchor.box.y,
                        w=v.anchor.box.w,
                        h=v.anchor.box.h,
                    ),
                    token_ids=v.anchor.token_ids,
                ),
            )
            for v in values
        ],
        unread=[
            UnreadOut(
                page_index=line.page_index,
                text=line.text,
                box=BoxOut(x=line.box.x, y=line.box.y, w=line.box.w, h=line.box.h),
            )
            for line in unread
        ],
        refused=[
            RefusedOut(
                analyte_verbatim=r.proposal.analyte_verbatim,
                value_verbatim=r.proposal.value_verbatim,
                page_index=r.proposal.page_index,
                reason=r.reason,
                detail=r.detail,
            )
            for r in refused
        ],
    )


def _photographed(data: bytes, content_type: str) -> ExtractOut:
    try:
        seen = photo.read(data, content_type)
    except Exception as err:
        log.warning("photo lane failed: %s", type(err).__name__)
        raise HTTPException(422, "that image could not be read") from err

    values, refused, unread = rows.read_values(seen.tokens)
    values, refused, unread = _only_test_readings(seen.tokens, values, refused, unread)
    found_dates, _ = dates.read_dates(seen.tokens)
    observed = dates.observed_on(found_dates)

    pages_with_text = sum(1 for page in seen.pages if page.tokens)
    total = len(seen.pages)
    lost = [page.page_index + 1 for page in seen.pages if not page.page_found]

    notes: list[str] = [
        "one detector read this, so nothing cross checked it",
    ]
    if lost:
        notes.append(
            "the edge of the paper was not found on "
            + ("page " if len(lost) == 1 else "pages ")
            + ", ".join(str(n) for n in lost)
            + ", so a region points at the photograph rather than at the page"
        )
    if seen.lines_unsure:
        notes.append(f"{seen.lines_unsure} lines were too unclear to read and were not used")

    log.info(
        "photographed pages=%s lines=%s unsure=%s values=%s dated=%s",
        total,
        seen.lines_read,
        seen.lines_unsure,
        len(values),
        observed is not None,
    )

    return ExtractOut(
        engine_version=photo.ENGINE_VERSION,
        input_class=seen.input_class,  # type: ignore[arg-type]
        **_described(
            seen.tokens,
            values,
            input_class=seen.input_class,
            coverage=(pages_with_text / total) if total else 0.0,
            parsers_agree=False,
            refused=len(refused),
            unread=len(unread),
            found_dates=found_dates,
            observed=observed,
        ),
        pages=[
            PageOut(
                page_index=page.page_index,
                rendered_width=int(page.image.shape[1]),
                rendered_height=int(page.image.shape[0]),
                rotation_applied=0,
                has_text=bool(page.tokens),
            )
            for page in seen.pages
        ],
        completeness=CompletenessOut(
            page_count_by_parser={"ocr": total},
            parsers_agree=False,
            page_count=total,
            pages_with_text=pages_with_text,
            coverage=(pages_with_text / total) if total else 0.0,
            disagreements=notes,
        ),
        observed_on=observed,
        dates=[
            DateOut(
                text_verbatim=d.text_verbatim,
                label_verbatim=d.label_verbatim,
                on=d.on,
                ambiguous=d.ambiguous,
                anchor=_anchor(d.anchor),
            )
            for d in found_dates
        ],
        values=[
            ValueOut(
                analyte_verbatim=v.analyte_verbatim,
                value_verbatim=v.value_verbatim,
                unit_verbatim=v.unit_verbatim,
                range_verbatim=v.range_verbatim,
                anchor=_anchor(v.anchor),
            )
            for v in values
        ],
        unread=[
            UnreadOut(
                page_index=line.page_index,
                text=line.text,
                box=BoxOut(x=line.box.x, y=line.box.y, w=line.box.w, h=line.box.h),
            )
            for line in unread
        ],
        refused=[
            RefusedOut(
                analyte_verbatim=r.proposal.analyte_verbatim,
                value_verbatim=r.proposal.value_verbatim,
                page_index=r.proposal.page_index,
                reason=r.reason,
                detail=r.detail,
            )
            for r in refused
        ],
    )


def _only_test_readings(tokens, values, refused, unread):
    if kind.sort(tokens, values).kind in kind.NOT_TEST_RESULTS:
        return [], [], rows.unread_lines(tokens, [])
    return values, refused, unread


def _described(
    tokens,
    values,
    *,
    input_class: str,
    coverage: float,
    parsers_agree: bool,
    refused: int,
    unread: int,
    found_dates,
    observed: dt.date | None,
) -> dict:
    sorted_as = kind.sort(tokens, values)
    came_from = kind.origin(tokens)
    graded = quality.grade(
        input_class=input_class,
        kind=sorted_as.kind,
        coverage=coverage,
        parsers_agree=parsers_agree,
        values=len(values),
        refused=refused,
        unread=unread,
        dated=observed is not None,
        date_ambiguous=any(d.ambiguous for d in found_dates if d.on == observed),
    )
    return {
        "kind": sorted_as.kind,
        "kind_cues": sorted_as.cues,
        "facility": came_from.facility,
        "doctor": came_from.doctor,
        "quality": QualityOut(grade=graded.grade, reasons=graded.reasons),
    }


def _anchor(anchor) -> AnchorOut:
    return AnchorOut(
        page_index=anchor.page_index,
        box=BoxOut(x=anchor.box.x, y=anchor.box.y, w=anchor.box.w, h=anchor.box.h),
        token_ids=anchor.token_ids,
    )
