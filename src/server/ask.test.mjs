import assert from "node:assert/strict";
import { test } from "node:test";

import { ask, asksAboutHealth, asksAboutPerson, asksForAdvice, urgentAnswer } from "./ask.ts";

const TODAY = new Date("2026-10-31T00:00:00Z");

const reading = (id, documentId, analyte, value, unit, on, trusted = true) => ({
  id,
  documentId,
  analyte,
  value,
  unit,
  range: "12.0 - 15.0",
  pageIndex: 0,
  on,
  facility: documentId === "d4" ? "Sunrise Pathology" : "Metropolis Diagnostics",
  trusted,
});

const RECORD = {
  spellings: {
    hb: "Haemoglobin",
    haemoglobinhb: "Haemoglobin",
    haemoglobin: "Haemoglobin",
    hemoglobin: "Haemoglobin",
    tsh: "TSH",
    hba1c: "HbA1c",
    glucosefasting: "Fasting glucose",
  },
  readings: [
    reading("r1", "d1", "Haemoglobin (Hb)", "11.8", "g/dL", "2025-01-28"),
    reading("r2", "d2", "HEMOGLOBIN", "10.9", "g/dL", "2025-07-19"),
    reading("r3", "d4", "Haemoglobin (Hb)", "9.2", "g/dL", "2026-03-14", false),
    reading("r4", "d5", "HbA1c", "6.4", "%", "2025-08-16"),
    reading("r5", "d5", "Glucose Fasting", "118", "mg/dL", "2025-08-16"),
    reading("r6", "d6", "ALBUMIN", "Absent", "", "2025-11-11"),
  ],
  documents: [
    { id: "d4", kind: "lab_report", on: "2026-03-14", facility: "Sunrise Pathology", doctor: "", pages: 1, readable: true },
    { id: "d7", kind: "prescription", on: "2026-03-02", facility: "Shanti Clinic", doctor: "Dr. Meera Iyer MD", pages: 1, readable: true },
    { id: "d8", kind: "bill", on: "2026-03-14", facility: "Ruby Hall Clinic", doctor: "", pages: 1, readable: true },
  ],
  lines: [
    { id: "l1", documentId: "d7", text: "Tab. Ferrous Ascorbate 100 1-0-1", pageIndex: 0, on: "2026-03-02", facility: "Shanti Clinic" },
  ],
};

const run = (q, record = RECORD) => ask(q, record, TODAY);

test("a month finds the reading and cites its row", () => {
  const a = run("what was her haemoglobin in march");
  assert.equal(a.found, true);
  assert.match(a.headline, /9\.2 g\/dL/);
  assert.equal(a.citations[0].focus, "r3");
});

test("spellings across labs are one measurement", () => {
  assert.equal(run("hb readings").citations.length, 3);
});

test("the latest reading is one row", () => {
  const a = run("latest hemoglobin");
  assert.equal(a.citations.length, 1);
  assert.equal(a.citations[0].id, "r3");
});

test("a reading from an uncertain document asks to be checked", () => {
  assert.equal(run("latest hb").citations[0].check, true);
  assert.equal(run("hb in 2025").citations[0].check, false);
});

test("a test never filed says so and invents nothing", () => {
  const a = run("what was her vitamin d");
  assert.equal(a.found, false);
  assert.equal(a.citations.length, 0);
  assert.match(a.headline, /do not have/);
});

test("a known test with no reading in that period shows what is held but is not a hit", () => {
  const a = run("haemoglobin in december 2024");
  assert.equal(a.found, false);
  assert.match(a.headline, /No .* reading is dated december 2024/i);
  assert.equal(a.citations.length, 3);
});

test("a plain word finds a test by topic", () => {
  const ids = run("show me the sugar readings since june 2025").citations.map((c) => c.id);
  assert.deepEqual(ids.sort(), ["r4", "r5"]);
});

test("a worded result is found", () => {
  assert.equal(run("albumin").citations[0].value, "Absent");
});

test("a doctor is found by name, and an unknown one is not", () => {
  assert.equal(run("every report from dr. iyer").citations[0].documentId, "d7");
  assert.equal(run("every report from dr. rao").found, false);
});

test("a kind of paper is listed", () => {
  const a = run("show my prescriptions");
  assert.equal(a.citations[0].documentId, "d7");
});

test("asking what is missing is answered honestly", () => {
  const a = run("which bills are missing");
  assert.match(a.notes.join(" "), /cannot tell what was never uploaded/);
});

test("a line that was not read into a value is still found", () => {
  const a = run("ferrous");
  assert.equal(a.citations[0].focus, "l1");
  assert.match(a.headline, /check the page/);
});

test("an interpretive question gets the facts and no verdict", () => {
  const a = run("is my haemoglobin normal");
  assert.ok(a.citations.length > 0);
  assert.match(a.notes.join(" "), /question for the doctor/);
  assert.doesNotMatch(a.headline, /normal|low|high/i);
});

test("documents that could not be read are declared", () => {
  const record = {
    ...RECORD,
    documents: [...RECORD.documents, { id: "d9", kind: null, on: null, facility: "", doctor: "", pages: 1, readable: false }],
  };
  assert.match(run("hb", record).notes.join(" "), /could not be read/);
  assert.match(run("vitamin d", record).notes.join(" "), /could not be read/);
});

test("an empty folder says nothing is there", () => {
  const a = run("hb", { spellings: {}, readings: [], documents: [], lines: [] });
  assert.equal(a.found, false);
});

test("an emergency gets a fixed message, not an answer", () => {
  assert.match(urgentAnswer("i have chest pain right now").headline, /112/);
  assert.match(urgentAnswer("i want to kill myself").headline, /14416/);
  assert.equal(urgentAnswer("what was my haemoglobin"), null);
});

test("a frightened question gets a kind fixed reply", () => {
  assert.match(urgentAnswer("am i dying").headline, /only a doctor can/);
});

test("a health question is recognised so it never gets a false nothing on file", () => {
  for (const q of ["just wanna know hows my health lately bbg?", "report samjhao simple me", "meri sugar kaisi hai", "how is my blood work"]) {
    assert.equal(asksAboutHealth(q), true, q);
  }
  for (const q of ["why?", "seduce me", "asdfghjkl"]) assert.equal(asksAboutHealth(q), false, q);
});

test("doctors and hospitals on the papers are answered, never denied", () => {
  const doctor = run("who is my doctor");
  assert.equal(doctor.found, true);
  assert.match(doctor.headline, /Dr\. Meera Iyer/);
  assert.match(run("which hospital did i go to").headline, /Ruby Hall Clinic/);
});

test("the name is not claimed to be missing", () => {
  assert.doesNotMatch(run("what is my name").headline, /do not have/);
});

test("anything about the person skips the think only step", () => {
  for (const q of ["hows my health lately bbg", "rate my health out of 10", "mera hb kitna hai", "do i have anaemia"]) {
    assert.equal(asksAboutPerson(q), true, q);
  }
  for (const q of ["yoo", "what is dengue", "thanks", "write a python script"]) {
    assert.equal(asksAboutPerson(q), false, q);
  }
});

test("a request for advice is recognised", () => {
  for (const q of ["which test should i repeat", "what home remedy raises hemoglobin", "can i stop my medicine"]) {
    assert.equal(asksForAdvice(q), true, q);
  }
  assert.equal(asksForAdvice("what is my hb"), false);
});

test("not being able to reach a doctor gets a kind fixed reply", () => {
  assert.match(urgentAnswer("pls i cant go to a dr rn its too late").headline, /112/);
  assert.match(urgentAnswer("it is the middle of the night").headline, /112/);
});
