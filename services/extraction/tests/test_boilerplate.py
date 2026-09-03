from __future__ import annotations

import pytest

from parchi_extraction.lanes.rows import is_furniture

LEGEND = [
    "Pleasecorrelatewith clinical conditions.",
    "Method:",
    "CHOL-Cholesterol Oxidase,Esterase,Peroxidase",
    "HCHO-Direct Enzymatic Colorimetric",
    "LDL-Direct Measure",
    "TRIG-Enzymatic,EndPoint",
    "TC/H-Derived from serum CholesterolandHdl values",
    "TRI/H-Derived from TRIGand HDLValues",
    "HD/LD-Derived fromHDLand LDLvalues,",
    "NHDL-Derivedfrom serumCholesterol andHDLvalues",
    "VLDL-Derived from serum Triglyceridevalues",
    "*REFERENCERANGESASPERNCEPATPIIIGUIDELINES:",
    "TestsDone:HEALTH PROTECTOR1",
    "me ReportRemarks:Labcode:0405107203/C0544",
]

CONTENT = [
    "HEMOGLOBIN",
    "LDL-Cholesterol",
    "DIFFERENTIALLEUCOCYTECOUNT",
    "Remarks:AlertRBCsMidanisopoikilocytosis",
    "A Few Microcytes",
    "Abnormalities of Erythrocytes:- Mild Hypochromasia",
]


@pytest.mark.parametrize("line", LEGEND)
def test_a_legend_line_is_not_offered_as_something_left_unread(line: str) -> None:
    assert is_furniture(line)


@pytest.mark.parametrize("line", CONTENT)
def test_a_line_a_doctor_would_want_survives_the_filter(line: str) -> None:
    assert not is_furniture(line)


def test_a_method_key_is_furniture_but_a_compound_analyte_is_not() -> None:
    assert is_furniture("LDL-Direct Measure")
    assert not is_furniture("LDL-Cholesterol")


def test_a_reference_range_table_is_still_listed_because_it_carries_numbers() -> None:
    assert not is_furniture("HIGH 160-189 VERYHIGH 00S<")


CLASSIFIERS = ["DESIRABLE", "BORDERLINE HIGH", "HIGH", "VERY HIGH", "Optimal", "Near Optimal"]

ANALYTES = ["HDLCHOLESTEROL-DIRECT", "Abnormalities of Erythrocytes", "HIGH SENSITIVITY CRP"]


@pytest.mark.parametrize("label", CLASSIFIERS)
def test_a_range_band_is_never_an_analyte(label: str) -> None:
    from parchi_extraction.lanes.rows import is_classification

    assert is_classification(label)


@pytest.mark.parametrize("label", ANALYTES)
def test_a_real_analyte_is_not_mistaken_for_a_range_band(label: str) -> None:
    from parchi_extraction.lanes.rows import is_classification

    assert not is_classification(label)
