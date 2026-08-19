# Build plan

Working order for the app. Derived from the product spec, with the six amendments
from the pre-implementation audit applied. Tick items as they land.

## Amendments folded in

1. Caregiver-capable structure, patient-facing language. `subjects` and
   `subject_access` stay separate from `profiles`.
2. No interpretive verdicts. Direction and delta are data; "needs attention" is not.
3. Trends ship after LOINC canonicalisation, never alongside it.
4. v1 stops at cited retrieval. Timeline and trends are v1.5.
5. Bulk upload needs a per-account page budget enforced before dispatch.
6. Doctor and insurance surfaces stay parked behind the consent bridge.

---

## Phase 1 — the spine

- [ ] **1. Landing page.** App landing, distinct from the waitlist: atmospheric
      hero plus real product surfaces. Not the graph-paper register look.
- [ ] **2. Onboarding.** Welcome, profile, privacy consent. Three steps, no more.
- [ ] **3. Navigation and IA.** Grouped sidebar: Home, Records, People. Unbuilt
      surfaces visible but disabled rather than hidden.
- [ ] **4. Overview.** Counts, recent activity, and what the record cannot yet
      answer. No health verdicts.
- [ ] **5. Upload.** Single and bulk, with the page budget check before dispatch.
- [ ] **6. Processing.** Show each stage by name, not a spinner labelled "AI".
- [ ] **7. Documents.** List, filter by type, open one.
- [ ] **8. Split viewer.** Original on the left, extracted values on the right,
      clicking a value highlights its region. This is the product.
- [ ] **9. Ask Parchi.** Cited answers, with "the record does not contain this"
      as a first-class response.

## Phase 2 — gated on Phase 1 proving out

- [ ] Analyte canonicalisation (LOINC) and the per-analyte unit allowlist
- [ ] Timeline
- [ ] Trends
- [ ] Family profiles and per-subject access
- [ ] Consent bridge: scoped, expiring, revocable links with an audit trail

## Parked

Doctor console, insurance claim packs, ABDM/ABHA, FHIR export, wearables.
Each needs a decision the PRD has not made yet.
