"""The PRD requires that real patient data never reaches CI, enforced by a test
rather than by discipline. This is the service-level half of that rule; the
repository-level half runs as the `no-patient-data` CI job.

It is deliberately the first test in the project. If it ever needs weakening to
let a fixture through, that is the signal to move the fixture out of the repo,
not to relax the test.
"""

from pathlib import Path

import pytest

SERVICE_ROOT = Path(__file__).resolve().parent.parent

# Anything that could carry a scan, a photograph, or a report.
DOCUMENT_SUFFIXES = {
    ".pdf",
    ".jpg",
    ".jpeg",
    ".png",
    ".tif",
    ".tiff",
    ".dcm",
    ".heic",
    ".webp",
}

IGNORED_DIRS = {".venv", "venv", "__pycache__", ".pytest_cache", ".ruff_cache", ".git"}


def _tracked_files() -> list[Path]:
    return [
        p
        for p in SERVICE_ROOT.rglob("*")
        if p.is_file() and not any(part in IGNORED_DIRS for part in p.parts)
    ]


def test_no_document_files_in_service_tree() -> None:
    offenders = [
        p.relative_to(SERVICE_ROOT)
        for p in _tracked_files()
        if p.suffix.lower() in DOCUMENT_SUFFIXES
    ]
    assert not offenders, (
        "Document or image files found in the extraction service. Real patient "
        "documents never enter this repository; the golden set lives outside it "
        f"under separate governance. Found: {offenders}"
    )


def test_no_golden_set_directory() -> None:
    for name in ("golden-set", "golden_set", "fixtures/real"):
        assert not (SERVICE_ROOT / name).exists(), (
            f"{name} must not exist inside the repository."
        )


@pytest.mark.parametrize("suffix", sorted(DOCUMENT_SUFFIXES))
def test_suffix_list_is_lowercase(suffix: str) -> None:
    """Guards the check itself — an uppercase entry would silently never match."""
    assert suffix == suffix.lower()
    assert suffix.startswith(".")
