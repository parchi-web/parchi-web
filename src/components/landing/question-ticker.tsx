const QUESTIONS = [
  "which bills are still missing for the claim",
  "every report from dr. menon",
  "is the discharge summary in here",
  "show me the sugar readings since june",
  "what was her haemoglobin last winter",
  "when was the last thyroid panel",
  "which prescription had the blood thinner",
];

export function QuestionTicker() {
  const lane = [...QUESTIONS, ...QUESTIONS, ...QUESTIONS];
  return (
    <div className="overflow-hidden border-y border-ink/10 bg-drape/50 py-3.5">
      <div className="flex w-max animate-[ticker_46s_linear_infinite] gap-9 text-[0.8125rem] text-graphite">
        {lane.map((q, i) => (
          <span key={i} className="flex shrink-0 items-center gap-9 whitespace-nowrap">
            &ldquo;{q}&rdquo;
            <span aria-hidden className="size-1 rotate-45 bg-marker" />
          </span>
        ))}
      </div>
    </div>
  );
}
