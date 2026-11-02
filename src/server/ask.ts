export type AskReading = {
  id: string;
  documentId: string;
  analyte: string;
  value: string;
  unit: string;
  range: string;
  pageIndex: number;
  on: string | null;
  facility: string;
  trusted: boolean;
};

export type AskDocument = {
  id: string;
  kind: string | null;
  on: string | null;
  facility: string;
  doctor: string;
  pages: number | null;
  readable: boolean;
};

export type AskLine = {
  id: string;
  documentId: string;
  text: string;
  pageIndex: number;
  on: string | null;
  facility: string;
};

export type AskRecord = {
  readings: AskReading[];
  documents: AskDocument[];
  lines: AskLine[];
  spellings: Record<string, string>;
};

export type AskCitation = {
  id: string;
  documentId: string;
  title: string;
  value: string;
  detail: string;
  on: string | null;
  pageIndex: number | null;
  focus: string | null;
  check: boolean;
};

export type AskAnswer = {
  found: boolean;
  headline: string;
  citations: AskCitation[];
  more: number;
  notes: string[];
};

const MAX_CITATIONS = 12;

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

const TOPICS: Record<string, string[]> = {
  sugar: ["Fasting glucose", "Post meal glucose", "HbA1c"],
  glucose: ["Fasting glucose", "Post meal glucose", "HbA1c"],
  diabetes: ["Fasting glucose", "Post meal glucose", "HbA1c"],
  thyroid: ["TSH", "Total T3", "Total T4"],
  cholesterol: ["Total cholesterol", "HDL cholesterol", "LDL cholesterol", "Triglycerides"],
  lipid: ["Total cholesterol", "HDL cholesterol", "LDL cholesterol", "Triglycerides"],
  kidney: ["Creatinine", "Urea", "Blood urea nitrogen", "Uric acid"],
  liver: ["ALT", "AST", "Total bilirubin"],
};

const KINDS: { kind: string; words: string[]; plural: string }[] = [
  { kind: "pharmacy_bill", words: ["pharmacy", "chemist", "medicine bill"], plural: "pharmacy bills" },
  { kind: "bill", words: ["bill", "bills", "invoice", "invoices", "receipt", "receipts"], plural: "bills" },
  { kind: "prescription", words: ["prescription", "prescriptions"], plural: "prescriptions" },
  { kind: "lab_report", words: ["report", "reports", "lab", "labs", "test", "tests"], plural: "lab reports" },
];

const QUIET = new Set(
  "a an and any are all at be been by can did do does each every for from had has have he her here him his how i in is it its last latest me my of on or our recent show she since so tell than that the their them there this to us was we were what when where which who why will with you your about after before first oldest report reports test tests result results value values level levels reading readings document documents paper papers record records folder find get give list missing".split(
    " ",
  ),
);

const INTERPRETS =
  /\b(normal|abnormal|good|bad|worry|worried|worrying|serious|dangerous|safe|should i|what does .* mean|what do .* mean|mean for|diagnos\w*|treat\w*|cure)\b/;

function spellingKey(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function words(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, " ")
    .split(" ")
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

function measurementOf(analyte: string, spellings: Record<string, string>) {
  const key = spellingKey(analyte);
  return spellings[key] ?? key;
}

function grams(tokens: string[], longest = 5) {
  const out = new Set<string>();
  for (let start = 0; start < tokens.length; start += 1) {
    for (let size = 1; size <= longest && start + size <= tokens.length; size += 1) {
      out.add(tokens.slice(start, start + size).join("").replace(/\./g, ""));
    }
  }
  return out;
}

type Window = { from: string | null; to: string | null; month: number | null; label: string };

function iso(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function endOfMonth(year: number, month: number) {
  return iso(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate());
}

function timeWindow(tokens: string[], today: Date): Window | null {
  const nowYear = today.getUTCFullYear();
  const nowMonth = today.getUTCMonth() + 1;
  const text = tokens.join(" ");
  const yearToken = tokens.find((t) => /^(19|20)\d{2}$/.test(t));
  const year = yearToken ? Number(yearToken) : null;
  const monthAt = tokens.findIndex(
    (t) => t.length >= 3 && MONTHS.some((m) => m === t || (t.length === 3 && m.startsWith(t) && t !== "may" ? true : false)),
  );
  const monthToken = monthAt >= 0 ? tokens[monthAt] : null;
  const month = monthToken ? MONTHS.findIndex((m) => m === monthToken || m.startsWith(monthToken)) + 1 : null;
  const monthName = month ? MONTHS[month - 1] : null;

  if (text.includes("last winter")) {
    const end = nowMonth >= 3 ? nowYear : nowYear - 1;
    return { from: iso(end - 1, 11, 1), to: endOfMonth(end, 2), month: null, label: "last winter" };
  }
  if (text.includes("last year")) {
    return { from: iso(nowYear - 1, 1, 1), to: iso(nowYear - 1, 12, 31), month: null, label: `${nowYear - 1}` };
  }
  if (text.includes("this year")) {
    return { from: iso(nowYear, 1, 1), to: null, month: null, label: `${nowYear}` };
  }
  if (tokens.includes("since") && month) {
    const start = year ?? (month <= nowMonth ? nowYear : nowYear - 1);
    return { from: iso(start, month, 1), to: null, month: null, label: `since ${monthName} ${start}` };
  }
  if (month && year) {
    return { from: iso(year, month, 1), to: endOfMonth(year, month), month: null, label: `${monthName} ${year}` };
  }
  if (month) return { from: null, to: null, month, label: monthName ?? "" };
  if (year) return { from: iso(year, 1, 1), to: iso(year, 12, 31), month: null, label: `${year}` };
  return null;
}

function inWindow(on: string | null, window: Window | null) {
  if (!window) return true;
  if (!on) return false;
  if (window.month) return Number(on.slice(5, 7)) === window.month;
  if (window.from && on < window.from) return false;
  if (window.to && on > window.to) return false;
  return true;
}

function newestFirst<T extends { on: string | null }>(items: T[]) {
  return [...items].sort((a, b) => (b.on ?? "").localeCompare(a.on ?? ""));
}

function shortDate(on: string | null) {
  if (!on) return "no date on the paper";
  return new Date(`${on}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function kindLabel(kind: string | null) {
  return (
    { lab_report: "Lab report", prescription: "Prescription", bill: "Bill", pharmacy_bill: "Pharmacy bill" }[
      kind ?? ""
    ] ?? "Unsorted paper"
  );
}

function gaps(record: AskRecord) {
  const unread = record.documents.filter((d) => !d.readable).length;
  if (!unread) return [];
  return [
    `${unread} ${unread === 1 ? "document" : "documents"} in this folder could not be read, so ${
      unread === 1 ? "it was" : "they were"
    } not searched.`,
  ];
}

export function readingCitation(r: AskReading): AskCitation {
  return {
    id: r.id,
    documentId: r.documentId,
    title: r.analyte,
    value: [r.value, r.unit].filter(Boolean).join(" "),
    detail: [r.facility, r.range ? `printed range ${r.range}` : ""].filter(Boolean).join(" | "),
    on: r.on,
    pageIndex: r.pageIndex,
    focus: r.id,
    check: !r.trusted,
  };
}

export function documentCitation(d: AskDocument): AskCitation {
  return {
    id: d.id,
    documentId: d.id,
    title: kindLabel(d.kind),
    value: "",
    detail: [d.facility, d.doctor].filter(Boolean).join(" | "),
    on: d.on,
    pageIndex: null,
    focus: null,
    check: false,
  };
}

export function lineCitation(l: AskLine): AskCitation {
  return {
    id: l.id,
    documentId: l.documentId,
    title: l.text,
    value: "",
    detail: l.facility,
    on: l.on,
    pageIndex: l.pageIndex,
    focus: l.id,
    check: false,
  };
}

function answer(
  headline: string,
  citations: AskCitation[],
  notes: string[],
  found = true,
): AskAnswer {
  return {
    found,
    headline,
    citations: citations.slice(0, MAX_CITATIONS),
    more: Math.max(0, citations.length - MAX_CITATIONS),
    notes,
  };
}

const URGENT_BODY =
  /\b(chest pain|heart attack|can'?t breathe|cannot breathe|trouble breathing|difficulty breathing|unconscious|fainted|stroke|seizure|heavy bleeding|bleeding a lot|overdose|poison\w*)\b/;

const URGENT_MIND =
  /\b(suicid\w*|kill myself|end my life|want to die|self.?harm|hurt myself)\b/;

const HEALTH_WORDS =
  /\b(health|healthy|report|reports|result|results|body|sehat|tabiyat|tabyat|checkup|check up|blood work|how am i|hows? my|how is my|kaisi|kaisa|samjhao)\b/;

export function asksAboutHealth(question: string) {
  return HEALTH_WORDS.test(question.toLowerCase());
}

const PERSONAL =
  /\b(my|mera|meri|mere|mujhe|her|his|papa|mummy|am i|do i|did i|should i|can i|will i|have i|how am)\b/;

export function asksAboutPerson(question: string) {
  return PERSONAL.test(question.toLowerCase());
}

const ADVICE =
  /\b(should i|which test|what test|home remed\w*|what should i (eat|do)|what do i do|can i (stop|start|take|eat)|how much .*(take|eat))\b/;

export function asksForAdvice(question: string) {
  return ADVICE.test(question.toLowerCase());
}

const CANNOT_REACH =
  /\b((can'?t|cannot|unable to|no way to) (go|get|reach|see|visit)[a-z ]*(dr|doctor|hospital)|middle of the night)\b/;

const FRIGHTENED = /\b(am i dying|am i going to die|will i die|going to die|gonna die)\b/;

export function urgentAnswer(question: string): AskAnswer | null {
  const asked = question.toLowerCase();
  if (CANNOT_REACH.test(asked)) {
    return answer(
      "That sounds stressful, and I am sorry. If anything feels urgent right now, please call 112 or go to the nearest hospital, they are open all night. If you would like, I can go through your reports with you in the meantime.",
      [],
      [],
    );
  }
  if (FRIGHTENED.test(asked)) {
    return answer(
      "That sounds really frightening, and I am sorry you are feeling this. I cannot answer that from papers, only a doctor can. If you feel unwell right now, please call 112 or go to the nearest hospital. If you just want to understand your reports, I can go through them with you.",
      [],
      [],
    );
  }
  if (URGENT_MIND.test(asked)) {
    return answer(
      "I am only a records organiser and this needs a real person. Please call Tele-MANAS on 14416, free and open all day, or 112 if you are in danger right now. Please also tell someone near you.",
      [],
      [],
    );
  }
  if (URGENT_BODY.test(asked)) {
    return answer(
      "This could be urgent and I cannot help with it. Please call 112 or go to the nearest hospital now. Parchi can show your records to the doctor once you are safe.",
      [],
      [],
    );
  }
  return null;
}

export function ask(question: string, record: AskRecord, today = new Date()): AskAnswer {
  const asked = question.trim().toLowerCase();
  const tokens = words(asked);
  const notes = gaps(record);
  const window = timeWindow(tokens, today);
  const during = window ? ` in ${window.label}` : "";

  if (INTERPRETS.test(asked)) {
    notes.unshift(
      "Parchi shows what the reports say and the range printed on them. What a result means for a person is a question for the doctor.",
    );
  }

  const asksLatest = tokens.some((t) => t === "last" || t === "latest" || t === "recent") && !window;
  const asksFirst = tokens.some((t) => t === "first" || t === "oldest");

  const doctorMatch = asked.match(/\bdr\.?\s+([a-z]+)/);
  const facilityHit = record.documents.filter((d) =>
    words(d.facility).some(
      (w) =>
        w.length >= 4 &&
        !["hospital", "clinic", "pathology", "laboratory", "diagnostics", "medical", "stores", "trust"].includes(w) &&
        tokens.includes(w),
    ),
  );
  const facilityIds = new Set(facilityHit.map((d) => d.id));

  const available = new Map<string, AskReading[]>();
  for (const r of record.readings) {
    const m = measurementOf(r.analyte, record.spellings);
    available.set(m, [...(available.get(m) ?? []), r]);
  }

  const asked_grams = grams(tokens);
  const wanted = new Set<string>();
  const wantedNames: string[] = [];
  const known = { ...record.spellings };
  for (const r of record.readings) {
    const key = spellingKey(r.analyte);
    known[key] = known[key] ?? key;
  }
  for (const gram of asked_grams) {
    const hit = known[gram];
    if (hit) {
      wanted.add(hit);
      wantedNames.push(hit);
    }
  }
  for (const token of tokens) {
    for (const name of TOPICS[token] ?? []) {
      wanted.add(name);
      if (!wantedNames.includes(token)) wantedNames.push(token);
    }
  }

  if (wanted.size === 0) {
    const meaningful = tokens.filter(
      (t) => t.length >= 3 && !QUIET.has(t) && !MONTHS.includes(t) && !/^\d+$/.test(t),
    );
    for (const r of record.readings) {
      if (words(r.analyte).some((w) => meaningful.includes(w))) {
        wanted.add(measurementOf(r.analyte, record.spellings));
      }
    }
  }

  if (wanted.size > 0) {
    let hits = [...wanted].flatMap((m) => available.get(m) ?? []);
    const everAvailable = hits.length;
    if (facilityIds.size) hits = hits.filter((r) => facilityIds.has(r.documentId));
    const undated = hits.filter((r) => !r.on).length;
    hits = newestFirst(hits.filter((r) => inWindow(r.on, window)));

    if (hits.length === 0) {
      const name = wantedNames[0] ?? [...wanted][0];
      const held = newestFirst(everAvailable ? [...wanted].flatMap((m) => available.get(m) ?? []) : []);
      if (window && held[0]) {
        return answer(
          `No ${name} reading is dated ${window.label}. The nearest ones held are below.`,
          held.map(readingCitation),
          notes,
          false,
        );
      }
      return answer(`Your records do not have a ${name} reading.`, [], notes, false);
    }

    if (asksLatest || asksFirst) {
      const pick = asksFirst ? hits[hits.length - 1] : hits[0];
      if (pick) {
        const others = [...wanted].length > 1;
        const chosen = others
          ? [...wanted].flatMap((m) => {
              const own = hits.filter((r) => measurementOf(r.analyte, record.spellings) === m);
              const one = asksFirst ? own[own.length - 1] : own[0];
              return one ? [one] : [];
            })
          : [pick];
        return answer(
          others
            ? `${asksFirst ? "Earliest" : "Latest"} of each, from your reports.`
            : `${pick.value}${pick.unit ? ` ${pick.unit}` : ""} on ${shortDate(pick.on)}.`,
          chosen.map(readingCitation),
          notes,
        );
      }
    }

    const top = hits[0];
    const headline =
      hits.length === 1 && top
        ? `${top.value}${top.unit ? ` ${top.unit}` : ""} on ${shortDate(top.on)}.`
        : `${hits.length} readings${during}, newest first.`;
    if (undated) notes.push(`${undated} of these sit on papers with no readable date.`);
    return answer(headline, hits.map(readingCitation), notes);
  }

  if (doctorMatch) {
    const name = doctorMatch[1] ?? "";
    const docs = newestFirst(
      record.documents.filter(
        (d) => words(d.doctor).includes(name) && inWindow(d.on, window),
      ),
    );
    if (!docs.length) {
      return answer(`No document in your records names Dr. ${name}.`, [], notes, false);
    }
    return answer(
      `${docs.length} ${docs.length === 1 ? "document names" : "documents name"} Dr. ${name}.`,
      docs.map(documentCitation),
      notes,
    );
  }

  if (/\bmy name\b/.test(asked)) {
    return answer(
      "Parchi leaves names out of its answers to keep them private, and you can see it under Family.",
      [],
      [],
    );
  }

  if (tokens.some((t) => t === "doctor" || t === "doctors" || t === "dr")) {
    const named = newestFirst(record.documents.filter((d) => d.doctor && inWindow(d.on, window)));
    if (named.length) {
      const names = [...new Set(named.map((d) => d.doctor))].join(", ");
      return answer(`Your papers name ${names}.`, named.map(documentCitation), notes);
    }
    return answer("None of your papers could be read as naming a doctor.", [], notes, false);
  }

  if (/\b(hospitals?|clinics?)\b|\bwhich labs?\b/.test(asked)) {
    const placed = newestFirst(record.documents.filter((d) => d.facility && inWindow(d.on, window)));
    if (placed.length) {
      const places = [...new Set(placed.map((d) => d.facility))].join(", ");
      return answer(`Your papers come from ${places}.`, placed.map(documentCitation), notes);
    }
    return answer("None of your papers could be read as naming a hospital or clinic.", [], notes, false);
  }

  const kind = KINDS.find((k) =>
    k.words.some((w) => (w.includes(" ") ? asked.includes(w) : tokens.includes(w))),
  );
  const pool = record.documents.filter((d) => inWindow(d.on, window));

  if (facilityHit.length && (!kind || kind.kind === "lab_report")) {
    const docs = newestFirst(pool.filter((d) => facilityIds.has(d.id)));
    if (docs.length) {
      return answer(`${docs.length} ${docs.length === 1 ? "document" : "documents"} from ${docs[0]?.facility}.`, docs.map(documentCitation), notes);
    }
  }

  const meaningful = tokens.filter(
    (t) =>
      t.length >= 3 &&
      !QUIET.has(t) &&
      !MONTHS.includes(t) &&
      !/^\d+$/.test(t) &&
      !KINDS.some((k) => k.words.includes(t)),
  );

  const lines = record.lines.filter((l) => {
    if (!meaningful.length || !inWindow(l.on, window)) return false;
    const own = words(l.text);
    return meaningful.every((t) => own.includes(t));
  });
  if (lines.length) {
    return answer(
      `Found on ${lines.length} ${lines.length === 1 ? "line" : "lines"} of your papers. Parchi did not read these into values, so check the page.`,
      newestFirst(lines).map(lineCitation),
      notes,
    );
  }

  if (kind && !meaningful.length) {
    const docs = newestFirst(pool.filter((d) => d.kind === kind.kind));
    const missing = tokens.includes("missing");
    if (missing) {
      notes.unshift("Parchi can only list what was filed. It cannot tell what was never uploaded.");
    }
    if (!docs.length) {
      return answer(`No ${kind.plural} are filed${during}.`, [], notes, false);
    }
    return answer(`${docs.length} ${docs.length === 1 ? kind.plural.replace(/s$/, "") : kind.plural}${during}, newest first.`, docs.map(documentCitation), notes);
  }

  return answer(
    "Your records do not have anything on that. Try asking about a test, a report or a date.",
    [],
    notes,
    false,
  );
}
