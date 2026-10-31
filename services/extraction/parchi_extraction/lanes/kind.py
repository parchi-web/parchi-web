from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

from parchi_extraction.lanes.rows import ReadValue, _words
from parchi_extraction.tokens import DetectedToken, reading_lines

Kind = Literal["lab_report", "prescription", "bill", "pharmacy_bill", "unsure"]

CUES: dict[str, list[str]] = {
    "lab_report": [
        r"pathology",
        r"laborator(?:y|ies)",
        r"haematology|hematology",
        r"biochemistry",
        r"specimen",
        r"sample\s+(?:type|collected|received)",
        r"reference\s+(?:range|interval)",
        r"normal\s+range",
        r"bio\.?\s*ref",
        r"test\s+name",
        r"investigation",
    ],
    "prescription": [
        r"\brx\b|℞",
        r"\b(?:tab|cap|syp|inj)\b\.?",
        r"\b[01]\s*-\s*[01]\s*-\s*[01]\b",
        r"\b(?:od|bd|bid|tds|tid|qid|hs|sos)\b",
        r"(?:after|before)\s+(?:food|meals?)",
        r"\bx\s*\d+\s*days\b|\bfor\s+\d+\s+days\b",
        r"\badvice?d?\b",
        r"\bc/o\b|chief\s+complaints?",
        r"follow\s*-?\s*up|review\s+after",
        r"\bdiagnosis\b|\bprovisional\b",
    ],
    "bill": [
        r"\binvoice\b",
        r"\bbill\s*(?:no|number|date)?\b",
        r"\breceipt\b",
        r"\bamount\b",
        r"\btotal\b",
        r"\bpaid\b|\bpayable\b",
        r"\bgst(?:in)?\b|\bcgst\b|\bsgst\b",
        r"\bbalance\b",
        r"₹|\brs\.?\s*\d",
        r"\bdiscount\b",
    ],
    "pharmacy_bill": [
        r"\bbatch\b",
        r"\bexp(?:iry)?\b\.?",
        r"\bmrp\b",
        r"\bqty\b",
        r"\bd\.?\s*l\.?\s*no\b|drug\s+lic",
        r"pharmacy|chemists?|medical\s+stores?|medicos",
        r"\bhsn\b",
        r"\bmfg\b|\bmfr\b",
    ],
}

COMPILED = {kind: [re.compile(p, re.IGNORECASE) for p in patterns] for kind, patterns in CUES.items()}

NOT_TEST_RESULTS = {"prescription", "bill", "pharmacy_bill"}

MIN_CUES = 2

MIN_MARGIN = 1

VALUES_THAT_MAKE_A_LAB_REPORT = 3

LAB_WEIGHT_FROM_VALUES = 2

HEADER_DEPTH = 0.2

NAME_WORD_LETTERS = 2

NAME_SINGLE_WORD_LETTERS = 6

PERSONAL = re.compile(
    r"\b(patient|name|age|sex|gender|ref|refer+ed|date|sample|user\s+id|uhid|mrn|email|"
    r"report|page|no|notes?|status)\b",
    re.IGNORECASE,
)

NOT_A_PERSON = re.compile(
    r"\b(report|status|lab|labs|pathlabs|pathology|diagnostics?|hospital|clinic|centre|center)\b",
    re.IGNORECASE,
)

DOCTOR = re.compile(r"\bDr\.?\s+([A-Z][A-Za-z.]*(?:\s+[A-Z][A-Za-z.]*){0,3})")


@dataclass(frozen=True)
class Sorted:
    kind: Kind
    cues: list[str]


@dataclass(frozen=True)
class Origin:
    facility: str
    doctor: str


def _text_lines(tokens: list[DetectedToken]) -> list[tuple[int, float, str]]:
    return [(page, top, text) for page, top, _, text in _measured_lines(tokens)]


def _measured_lines(tokens: list[DetectedToken]) -> list[tuple[int, float, float, str]]:
    found: list[tuple[int, float, float, str]] = []
    for line in reading_lines(tokens):
        text = " ".join(w for w, _ in _words(line))
        if text.strip():
            height = max(t.box.h for t in line)
            found.append((line[0].page_index, line[0].box.y, height, text))
    return found


def _looks_like_a_name(name: str) -> bool:
    words = [w for w in name.split() if len(re.sub(r"[^A-Za-z]", "", w)) >= NAME_WORD_LETTERS]
    if len(words) >= 2:
        return True
    return len(words) == 1 and len(words[0]) >= NAME_SINGLE_WORD_LETTERS and words[0].isupper()


def sort(tokens: list[DetectedToken], values: list[ReadValue]) -> Sorted:
    text = "\n".join(t for _, _, t in _text_lines(tokens))

    hits: dict[str, list[str]] = {}
    for kind, patterns in COMPILED.items():
        seen: list[str] = []
        for pattern in patterns:
            match = pattern.search(text)
            if match:
                seen.append(match.group(0).strip())
        hits[kind] = seen

    score = {kind: len(seen) for kind, seen in hits.items()}
    if len(values) >= VALUES_THAT_MAKE_A_LAB_REPORT:
        score["lab_report"] += LAB_WEIGHT_FROM_VALUES
    if score["pharmacy_bill"] >= MIN_CUES and score["bill"] >= 1:
        score["pharmacy_bill"] += score["bill"]
        score["bill"] = 0

    ranked = sorted(score.items(), key=lambda item: item[1], reverse=True)
    (best, top), (_, runner) = ranked[0], ranked[1]

    if top < MIN_CUES or top - runner < MIN_MARGIN:
        return Sorted(kind="unsure", cues=[c for seen in hits.values() for c in seen])

    cues = hits[best]
    if best == "pharmacy_bill":
        cues = cues + hits["bill"]
    return Sorted(kind=best, cues=cues)  # type: ignore[arg-type]


def origin(tokens: list[DetectedToken]) -> Origin:
    measured = _measured_lines(tokens)

    candidates: list[tuple[float, str]] = []
    for page, top, height, text in measured:
        if page != 0 or top > HEADER_DEPTH:
            continue
        name = re.split(r"\bTel\b|\bPh(?:one)?\b|\bMob\b|:", text, maxsplit=1)[0].strip(" ,.-")
        if any(c.isdigit() for c in name) or PERSONAL.search(name) or DOCTOR.search(name):
            continue
        if _looks_like_a_name(name):
            candidates.append((height, name))

    facility = max(candidates, key=lambda c: c[0])[1] if candidates else ""

    doctor = ""
    for _, _, _, text in measured:
        match = DOCTOR.search(text)
        if match and not NOT_A_PERSON.search(match.group(1)):
            doctor = f"Dr. {match.group(1).strip(' .')}"
            break

    return Origin(facility=facility, doctor=doctor)
