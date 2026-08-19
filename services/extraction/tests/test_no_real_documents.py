from pathlib import Path

import pytest

SERVICE_ROOT = Path(__file__).resolve().parent.parent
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
    assert suffix == suffix.lower()
    assert suffix.startswith(".")
