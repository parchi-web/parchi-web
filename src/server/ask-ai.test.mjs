import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildEvidence,
  checkReply,
  checkRoute,
  factSummary,
  fitEarlier,
  parseReply,
  parseRoute,
  verdictWordIn,
  withoutVerdicts,
} from "./ask-ai.ts";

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

const MANY = {
  spellings: {},
  documents: [],
  lines: [],
  readings: [
    { id: "x1", documentId: "a", analyte: "Glucose", value: "109", unit: "mg/dL", range: "74 - 99", pageIndex: 0, on: "2026-02-21", facility: "", trusted: true },
    { id: "x2", documentId: "b", analyte: "Haemoglobin", value: "11.8", unit: "g/dL", range: "12.0 - 15.0", pageIndex: 0, on: "2025-01-28", facility: "", trusted: true },
    { id: "x3", documentId: "c", analyte: "Haemoglobin", value: "9.2", unit: "g/dL", range: "12.0 - 15.0", pageIndex: 0, on: "2026-03-14", facility: "", trusted: true },
  ],
};
const many = buildEvidence(MANY);
const refs = many.readings.map((r) => r.ref);
const run = (answer) => checkReply({ answer, cites: refs, general: "", smalltalk: false, questions: [] }, many);

test("the server works out position and movement before the model sees them", () => {
  const hb = many.facts.find((f) => f.test === "Haemoglobin");
  assert.equal(hb.latestPosition, "below");
  assert.equal(hb.movement, "falling");
  assert.equal(many.facts.find((f) => f.test === "Glucose").latestPosition, "above");
});

test("the 14 Mar glucose bug cannot return: digits across many readings are refused", () => {
  assert.equal(run("On 14 Mar 2026 Glucose was 109.").ok, false);
  assert.equal(run("Haemoglobin has been falling and sits below its printed range.").ok, true);
});

test("a sentence that contradicts the worked out facts is refused", () => {
  assert.equal(run("Haemoglobin sits above its printed range.").ok, false);
  assert.equal(run("Haemoglobin has been rising.").ok, false);
});

test("soft verdicts are refused", () => {
  for (const line of ["Things look fine overall.", "Sugar is improving.", "It is on the lower side.", "This is a good sign."]) {
    assert.equal(run(line).ok, false, line);
  }
});

test("doctor questions are read and cannot carry numbers", () => {
  const body = '{"answer":"x","cites":[],"questions":["Why has my haemoglobin been falling?"]}';
  assert.equal(parseReply(body).questions.length, 1);
  const verdict = checkReply(
    { answer: "x", cites: [], general: "", smalltalk: false, questions: ["Is 9.2 bad?", "Why is it falling?"] },
    many,
  );
  assert.equal(verdict.ok, true);
  assert.deepEqual(verdict.reply.questions, ["Why is it falling?"]);
});

test("a test name holding a digit is not treated as a number", () => {
  const verdict = checkReply(
    { answer: "HbA1c sits above its printed range.", cites: refs, general: "HbA1c shows average sugar. T3 is a thyroid hormone.", smalltalk: false, questions: ["Why is my HbA1c above range?"] },
    many,
  );
  assert.equal(verdict.ok, true);
  assert.equal(verdict.reply.questions.length, 1);
});

test("normal range is rewritten to what it really is", () => {
  const reply = parseReply('{"answer":"Haemoglobin is below its normal range.","cites":[]}');
  assert.equal(reply.answer, "Haemoglobin is below its printed range.");
});

test("a number spelled out in words is refused", () => {
  assert.equal(check("It was six point one percent.", [refFor("9.2")]).ok, false);
});

test("a question about the person always goes to the records", () => {
  assert.equal(checkRoute({ route: "records", answer: "", general: "" }), false);
  assert.equal(parseRoute('{"route":"nonsense"}'), null);
  assert.equal(parseRoute("not json"), null);
});

test("a direct chat reply cannot carry numbers or verdicts", () => {
  assert.equal(checkRoute({ route: "chat", answer: "Hey, ask me about your reports.", general: "" }), true);
  assert.equal(checkRoute({ route: "chat", answer: "Your haemoglobin is 9.2.", general: "" }), false);
  assert.equal(checkRoute({ route: "chat", answer: "You have anaemia.", general: "" }), false);
});

test("a direct general reply stays general", () => {
  assert.equal(checkRoute({ route: "general", answer: "", general: "Dengue is a viral infection." }), true);
  assert.equal(checkRoute({ route: "general", answer: "", general: "You should rest." }), false);
  assert.equal(checkRoute({ route: "general", answer: "", general: "" }), false);
});

test("dates from the model are rewritten to read like dates, in any hyphen", () => {
  assert.equal(parseReply('{"answer":"It was 9.2 on 2026-03-14.","cites":[]}').answer, "It was 9.2 on 14 Mar 2026.");
  assert.equal(parseReply('{"answer":"On 2026\u201103\u201114.","cites":[]}').answer, "On 14 Mar 2026.");
});

test("suggesting a test is refused", () => {
  assert.equal(run("Repeating the haemoglobin would be useful.").ok, false);
  assert.equal(run("Consider a thyroid test.").ok, false);
});

test("a test with no printed range cannot be described against a range", () => {
  const e = buildEvidence({ ...MANY, readings: [...MANY.readings, { id: "w", documentId: "a", analyte: "Albumin", value: "Absent", unit: "", range: "", pageIndex: 0, on: "2025-11-11", facility: "", trusted: true }] });
  const ask = (answer) => checkReply({ answer, cites: [], general: "", smalltalk: false, questions: [] }, e);
  assert.equal(ask("Albumin is within the printed range.").ok, false);
  assert.equal(ask("TSH and Albumin are within their printed range.").ok, false);
});

test("the safe summary names what is out of range and invents nothing", () => {
  const summary = factSummary(many);
  assert.match(summary.headline, /Haemoglobin is below the range printed on its report and has been falling/);
  assert.match(summary.headline, /Glucose is above the range printed on its report/);
  assert.doesNotMatch(summary.headline, /\d/);
  assert.equal(summary.cites.length, 2);
});

test("the safe summary has nothing to say about an empty folder", () => {
  assert.equal(factSummary(buildEvidence({ spellings: {}, readings: [], documents: [], lines: [] })), null);
});

test("a long chat keeps its newest turns, in order, within the budget", () => {
  const turns = Array.from({ length: 10 }, (_, i) => ({ question: "q" + i, answer: "x".repeat(100) }));
  const kept = fitEarlier(turns, 350);
  assert.deepEqual(kept.map((t) => t.question), ["q7", "q8", "q9"]);
});

test("a short chat keeps everything, and one huge turn is still kept", () => {
  assert.equal(fitEarlier([{ question: "a", answer: "b" }, { question: "c", answer: "d" }]).length, 2);
  assert.equal(fitEarlier([{ question: "a", answer: "x".repeat(9000) }]).length, 1);
});

test("reporting a prescription and deferring to the doctor are not verdicts", () => {
  const e = buildEvidence(WITH_PRESCRIPTION);
  const ref = e.prescribed[0].ref;
  const go = (answer) => checkReply({ answer, cites: [ref], general: "", smalltalk: false }, e);
  assert.equal(go("You have a prescription for Ferrous Ascorbate.").ok, true);
  assert.equal(go("Whether you should take them is a decision for your doctor.").ok, true);
  assert.equal(go("You should take them.").ok, false);
  assert.equal(go("You may have anaemia.").ok, false);
  assert.equal(go("You have cancer.").ok, false);
});

test("home remedies and spelled amounts cannot hide in general text", () => {
  const open = "This is not from your records, but here is what it means in general.";
  assert.equal(check(open, [], "Fresh pomegranate juice daily is beneficial.").ok, false);
  assert.equal(check(open, [], "Spinach can help raise haemoglobin.").ok, false);
  assert.equal(check(open, [], "The usual range is about twelve to fifteen grams.").ok, false);
  assert.equal(check(open, [], "Spinach and lentils contain iron.").ok, true);
});

test("naming a condition only to defer to the doctor is allowed, hinting at it is not", () => {
  assert.equal(verdictWordIn("I cannot say whether this is anaemia, that is for a doctor."), null);
  assert.equal(verdictWordIn("A doctor can tell if diabetes is present."), null);
  assert.equal(verdictWordIn("This looks like anaemia, see a doctor."), "anaemia");
  assert.equal(verdictWordIn("This could be diabetes, ask a doctor."), "diabetes");
  assert.equal(verdictWordIn("You have anaemia."), "anaemia");
  assert.equal(verdictWordIn("Your haemoglobin is low."), "low");
});

test("a refusal names the exact word so the retry can fix it", () => {
  const verdict = check("Your haemoglobin is low.", [refFor("9.2")]);
  assert.match(verdict.reason, /"low"/);
});

test("when the model will not behave, only the offending sentences are dropped", () => {
  const trimmed = withoutVerdicts({ answer: "Haemoglobin is below its printed range. That is low.", general: "You should rest." });
  assert.equal(trimmed.answer, "Haemoglobin is below its printed range.");
  assert.equal(trimmed.general, "");
});

test("a chat reply cannot slip in health advice", () => {
  assert.equal(checkRoute({ route: "chat", answer: "Try to rest and monitor your symptoms.", general: "" }), false);
});

test("soft inference about the person is refused", () => {
  for (const line of ["This may indicate higher blood sugar.", "These patterns often relate to diet.", "The prescription shows your doctor is addressing this issue.", "It is lower than it should be."]) {
    assert.ok(verdictWordIn(line), line);
  }
});
