# parchi-web

A personal health record organiser, for whoever is carrying the folder.

This repository is the foundation only. Per the PRD, **nothing user-facing
ships until v0 produces numbers**: one extraction stack clearing the accuracy
and coordinate requirements on real Indian lab layouts, and a privacy
architecture written down as a mechanism rather than a promise.

## Layout

```
src/                      Next.js application
  app/                    routes
  lib/                    application code
packages/
  contracts/              shared types — the provenance invariant lives here
services/
  extraction/             Python extraction engine, isolated behind HTTP
docs/
  architecture.md         why the repo is shaped this way
```

The extraction engine is a separate service in a separate language because
every tool that returns page-region coordinates — pdfplumber, PyMuPDF,
PaddleOCR, Surya, Docling — is Python. Keeping it behind an interface also
keeps PRD Surface F (selling the extraction engine) possible.

## The invariant

**A value that cannot be anchored to a region of a source page is rejected
before it is persisted.** Hallucination is prevented structurally, not by
prompt instruction.

Its implementation has one rule that everything else follows from:

> Whatever produces a value may not also certify where it came from.

Coordinates come only from a non-generative text detector. Values may come from
anywhere, including a vision model. A value is stored only when its characters
are found among detected tokens inside the region claimed for it. Without this
split the invariant is circular — a model that fabricates a value will
fabricate a bounding box to go with it, and the gate passes.

See `packages/contracts/src/index.ts`, where this is enforced at the type
level, and `docs/architecture.md`.

## Getting started

```bash
npm install
npm run dev                       # web, :3000

cd services/extraction
python -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest                            # engine
```

Copy `.env.example` to `.env.local` and fill it. Never commit the filled file.

## Test data

Real patient documents never enter this repository. The golden set lives
outside it under separate governance; CI fixtures are synthetic, enforced by
the `no-patient-data` job rather than by discipline.

## Non-goals, permanently

No diagnosis, no clinical advice, no drug-interaction warnings, at any version.
Parchi organises, retrieves and cites. Explaining what a test measures is
allowed; saying what a result means for a person is not.
