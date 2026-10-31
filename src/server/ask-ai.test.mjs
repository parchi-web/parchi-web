import assert from "node:assert/strict";
import { test } from "node:test";

import { buildEvidence, checkReply, parseReply } from "./ask-ai.ts";

const RECORD = {
  spellings: { hb: "Haemoglobin", haemoglobinhb: "Haemoglobin" },
  readings: [
    { id: "a", documentId: "d1", analyte: "Haemoglobin (Hb)", value: "11.8", unit: "g/dL", range: "12.0 - 15.0", pageIndex: 0, on: "2025-01-28", facility: "Sunrise Pathology", trusted: true },
    { id: "b", documentId: "d4", analyte: "Hb", value: "9.2", unit: "g/dL", range: "12.0 - 15.0", pageIndex: 0, on: "2026-03-14", facility: "Sunrise Pathology", trusted: true },
  ],
  documents: [
    { id: "d1", kind: "lab_report", on: "2025-01-28", facility: "Sunrise Pathology", doctor: "Dr. Meera Iyer", pages: 1, readable: true },
  ],
  lines: [{ id: "l", documentId: "d1", text: "Patient Name Asha Kulkarni", pageIndex: 0, on: null, facility: "" }],
};

const evidence = buildEvidence(RECORD);
const refFor = (value) => evidence.readings.find((r) => r.value === value).ref;
const check = (answer, cites, general = "", smalltalk = false) =>
  checkReply({ answer, cites, general, smalltalk }, evidence);

test("the model is never sent a name, hospital, doctor or free text line", () => {
  const sent = JSON.stringify({ r: evidence.readings, d: evidence.documents });
  for (const secret of ["Asha", "Kulkarni", "Sunrise", "Meera"]) assert.ok(!sent.includes(secret));
});

test("spellings arrive as one test", () => {
  assert.deepEqual([...new Set(evidence.readings.map((r) => r.test))], ["Haemoglobin"]);
});

test("a grounded answer passes", () => {
  const verdict = check(
    "Haemoglobin went from 11.8 in January 2025 to 9.2 in March 2026.",
    [refFor("11.8"), refFor("9.2")],
  );
  assert.equal(verdict.ok, true);
});

test("a number that is not in a cited row is rejected", () => {
  assert.equal(check("Haemoglobin was 10.4 in March.", [refFor("9.2")]).ok, false);
});

test("a number from a row it did not cite is rejected", () => {
  assert.equal(check("It was 11.8.", [refFor("9.2")]).ok, false);
});

test("a calculated difference is rejected", () => {
  assert.equal(check("It fell by 2.6.", [refFor("11.8"), refFor("9.2")]).ok, false);
});

test("an invented citation is rejected", () => {
  assert.equal(check("It was 9.2.", ["r99"]).ok, false);
});

test("a number with no citation is rejected", () => {
  assert.equal(check("It was 9.2.", []).ok, false);
});

for (const line of [
  "Your haemoglobin is low.",
  "This looks like anaemia.",
  "This is normal.",
  "You should take iron.",
  "There is no need to worry.",
]) {
  test(`a verdict is rejected: ${line}`, () => {
    assert.equal(check(line, [refFor("9.2")]).ok, false);
  });
}

test("position against the printed range is allowed", () => {
  assert.equal(check("9.2 is below the range printed on that report.", [refFor("9.2")]).ok, true);
});

test("general text cannot carry numbers or verdicts", () => {
  const ref = refFor("9.2");
  assert.equal(check("It was 9.2.", [ref], "Haemoglobin carries oxygen in the blood.").ok, true);
  assert.equal(check("It was 9.2.", [ref], "Adults usually sit near 13.").ok, false);
  assert.equal(check("It was 9.2.", [ref], "Low haemoglobin is often linked with low iron.").ok, true);
  assert.equal(check("It was 9.2.", [ref], "Your iron may be low.").ok, false);
});

test("saying the records lack it passes", () => {
  assert.equal(check("Your records do not have this.", []).ok, true);
});

test("a reply that is not JSON is refused, and wrapped JSON is read", () => {
  assert.equal(parseReply("sure, here you go"), null);
  assert.equal(parseReply('```json\n{"answer":"x","cites":[]}\n```').answer, "x");
});

test("small talk passes, but cannot carry citations or numbers", () => {
  assert.equal(check("Hey, ask me about your reports.", [], "", true).ok, true);
  assert.equal(check("Hey.", [refFor("9.2")], "", true).ok, false);
  assert.equal(check("Your haemoglobin was 9.2.", [], "", true).ok, false);
});

test("small talk is read from the reply and defaults to off", () => {
  assert.equal(parseReply('{"answer":"hi","cites":[],"smalltalk":true}').smalltalk, true);
  assert.equal(parseReply('{"answer":"hi","cites":[]}').smalltalk, false);
});

test("thin spaces from the model become plain spaces, so a value never runs into its unit", () => {
  const reply = parseReply(JSON.stringify({ answer: "It was 9.7\u202f10^3/uL on 14\u00a0Mar", cites: [] }));
  assert.equal(reply.answer, "It was 9.7 10^3/uL on 14 Mar");
});

test("a general explanation may name an illness but not advise or address the person", () => {
  const open = "This is not from your records, but here is what it means in general.";
  assert.equal(check(open, [], "Dengue is a viral infection spread by mosquitoes.").ok, true);
  assert.equal(check(open, [], "You may have this disease.").ok, false);
  assert.equal(check(open, [], "People should take iron tablets.").ok, false);
  assert.equal(check(open, [], "It lasts about 7 days.").ok, false);
});

test("the answer itself still cannot name a condition", () => {
  assert.equal(check("This looks like dengue infection.", []).ok, false);
});

const WITH_PRESCRIPTION = {
  ...RECORD,
  documents: [...RECORD.documents, { id: "p1", kind: "prescription", on: "2026-03-02", facility: "Shanti Clinic", doctor: "Dr. Meera Iyer", pages: 1, readable: true }],
  lines: [
    { id: "m1", documentId: "p1", text: "Tab. Ferrous Ascorbate 100 1-0-1", pageIndex: 0, on: "2026-03-02", facility: "Shanti Clinic" },
    { id: "m2", documentId: "p1", text: "Shanti Clinic, Pune", pageIndex: 0, on: "2026-03-02", facility: "Shanti Clinic" },
    { id: "m3", documentId: "d1", text: "Tab. something on a lab report", pageIndex: 0, on: null, facility: "" },
  ],
};

test("only medicine lines from prescriptions reach the model", () => {
  const e = buildEvidence(WITH_PRESCRIPTION);
  assert.deepEqual(e.prescribed.map((p) => p.prescribed), ["Tab. Ferrous Ascorbate 100 1-0-1"]);
});

test("reporting a prescribed medicine with its citation passes, and a changed dose does not", () => {
  const e = buildEvidence(WITH_PRESCRIPTION);
  const ref = e.prescribed[0].ref;
  const run = (answer) => checkReply({ answer, cites: [ref], general: "", smalltalk: false }, e);
  assert.equal(run("Your prescription lists Ferrous Ascorbate 100, 1-0-1.").ok, true);
  assert.equal(run("Ferrous Ascorbate 200 was listed.").ok, false);
});
