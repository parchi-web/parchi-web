"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowUp01Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";

import { useTRPC } from "@/lib/trpc/client";
import { MarkLockup } from "@/components/icons";
import { useSheet } from "@/components/sheets/use-sheet";
import { cn } from "@/lib/utils";
import type { AskResult } from "@/server/ask-record";

const SUGGESTIONS = [
  "What was her haemoglobin in March?",
  "How has the sugar changed?",
  "Show my prescriptions",
  "What does HbA1c measure?",
];

type Turn = {
  id: number | string;
  question: string;
  result: AskResult | null;
  failed: boolean;
  searching?: boolean;
};

function day(on: string | null) {
  if (!on) return "undated";
  return new Date(on).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const SOURCES_SHOWN = 4;

function Sources({ result }: { result: AskResult }) {
  const [all, setAll] = useState(false);
  if (!result.citations.length) return null;
  const hidden = result.citations.length - SOURCES_SHOWN;
  const shown = all ? result.citations : result.citations.slice(0, SOURCES_SHOWN);
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((c) => (
        <Link
          key={c.id}
          href={`/documents/${c.documentId}${c.focus ? `?focus=${c.focus}` : ""}`}
          title={c.detail}
          className="flex max-w-full items-baseline gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-[0.75rem] transition-colors hover:border-ink/30 hover:bg-secondary/50"
        >
          <span className="truncate text-muted-foreground">{c.title}</span>
          {c.value && <span className="shrink-0 font-medium tabular-nums">{c.value}</span>}
          <span className="shrink-0 text-muted-foreground tabular-nums">
            {day(c.on)}
            {c.pageIndex !== null ? `, p${c.pageIndex + 1}` : ""}
          </span>
          {c.check && <span className="shrink-0 text-flag">check page</span>}
        </Link>
      ))}
      {!all && hidden > 0 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="rounded-lg border px-2.5 py-1.5 text-[0.75rem] text-muted-foreground transition-colors hover:text-foreground"
        >
          Show {hidden} more
        </button>
      )}
      {result.more > 0 && (
        <span className="self-center px-1 text-[0.75rem] text-muted-foreground">
          and {result.more} more
        </span>
      )}
    </div>
  );
}

function Answer({ result }: { result: AskResult }) {
  return (
    <div className="flex flex-col gap-3">
      {result.headline && <p className="text-[0.9375rem] leading-[1.7]">{result.headline}</p>}
      {result.general && (
        <p className="text-[0.9375rem] leading-[1.7]">
          {result.general}{" "}
          <span className="text-muted-foreground">(General information, not from your records.)</span>
        </p>
      )}
      {(result.questions ?? []).length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-[0.8125rem] font-medium">Questions for your doctor</p>
          <ul className="flex flex-col gap-0.5">
            {(result.questions ?? []).map((q) => (
              <li key={q} className="text-[0.9375rem] leading-relaxed">
                {q}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Sources result={result} />
      {result.notes.map((n) => (
        <p key={n} className="text-[0.8125rem] leading-relaxed text-muted-foreground">
          {n}
        </p>
      ))}
      {result.source === "ai" && result.citations.length > 0 && (
        <p className="text-[0.6875rem] text-muted-foreground">
          Written by AI from these sources, with your name left out. Every number was checked
          against them.
        </p>
      )}
    </div>
  );
}

function AiChoice() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const consent = useQuery(trpc.profile.aiConsent.queryOptions());
  const change = useMutation(trpc.profile.setAiConsent.mutationOptions());
  const [dismissed, setDismissed] = useState(false);

  async function set(given: boolean) {
    await change.mutateAsync({ given });
    await queryClient.invalidateQueries({ queryKey: trpc.profile.aiConsent.queryKey() });
  }

  if (consent.isLoading) return null;

  if (consent.data?.given) {
    return (
      <button
        type="button"
        onClick={() => void set(false)}
        className="underline underline-offset-4 transition-colors hover:text-foreground"
      >
        Turn off AI answers
      </button>
    );
  }

  if (dismissed) {
    return (
      <button
        type="button"
        onClick={() => setDismissed(false)}
        className="underline underline-offset-4 transition-colors hover:text-foreground"
      >
        Turn on AI answers
      </button>
    );
  }

  return (
    <span className="flex flex-col gap-2 rounded-lg border bg-card p-3 text-left text-[0.8125rem] leading-relaxed text-foreground">
      <span>
        Want fuller answers in simple words? Your question, test names, values and dates would
        go to Groq, an AI company in the US. Your name, hospital and doctor are left out, unless
        you type them in a question. Groq&apos;s terms do not let it train on this. You can turn
        this off any time.
      </span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          disabled={change.isPending}
          onClick={() => void set(true)}
          className="rounded-lg bg-ink px-3 py-1.5 text-[0.8125rem] text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          Turn on AI answers
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-lg px-3 py-1.5 text-[0.8125rem] text-muted-foreground transition-colors hover:text-foreground"
        >
          Keep plain search
        </button>
      </span>
    </span>
  );
}

function Composer({
  value,
  onChange,
  onSend,
  onAdd,
  busy,
  disabled,
  autoFocus,
}: {
  value: string;
  onChange: (next: string) => void;
  onSend: () => void;
  onAdd: () => void;
  busy: boolean;
  disabled: boolean;
  autoFocus?: boolean;
}) {
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 200)}px`;
  }, [value]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
      className="flex flex-col gap-1 rounded-xl border bg-card p-2.5 shadow-sm transition-colors focus-within:border-ink/30"
    >
      <textarea
        ref={box}
        rows={1}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSend();
          }
        }}
        aria-label="Your question"
        placeholder="Ask about your reports"
        className="max-h-[200px] w-full resize-none bg-transparent px-1.5 py-1 text-[0.9375rem] leading-relaxed outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Add document"
          onClick={onAdd}
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <HugeiconsIcon icon={Add01Icon} size={17} strokeWidth={1.8} />
        </button>
        <button
          type="submit"
          aria-label="Ask"
          disabled={!value.trim() || busy || disabled}
          className="inline-flex size-8 items-center justify-center rounded-lg bg-ink text-paper transition-opacity disabled:opacity-25"
        >
          <HugeiconsIcon icon={ArrowUp01Icon} size={16} strokeWidth={2.2} />
        </button>
      </div>
    </form>
  );
}

export function AskView({
  subjectId,
  name,
  chatId = null,
  saved = [],
}: {
  subjectId: string | null;
  name: string | null;
  chatId?: string | null;
  saved?: { id: string; question: string; result: AskResult }[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [currentChat, setCurrentChat] = useState(chatId);
  const trpc = useTRPC();
  const { open } = useSheet();
  const thinking = useMutation(trpc.documents.askFirst.mutationOptions());
  const asking = useMutation(trpc.documents.ask.mutationOptions());
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>(() => saved.map((t) => ({ ...t, failed: false })));
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [turns]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || !subjectId || busy) return;
    const id = Date.now();
    setDraft("");
    setTurns((all) => [...all, { id, question, result: null, failed: false }]);
    setBusy(true);
    try {
      const input = { subjectId, chatId: currentChat, question };
      const first = await thinking.mutateAsync(input);
      if (first.needsRecords) {
        setTurns((all) => all.map((t) => (t.id === id ? { ...t, searching: true } : t)));
      }
      const { chatId: savedAs, result } = first.needsRecords
        ? await asking.mutateAsync(input)
        : first;
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, result } : t)));
      if (savedAs && savedAs !== currentChat) {
        setCurrentChat(savedAs);
        window.history.replaceState(null, "", `/ask/${savedAs}`);
      }
      void queryClient.invalidateQueries({ queryKey: trpc.chats.list.queryKey() });
    } catch {
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, failed: true } : t)));
    } finally {
      setBusy(false);
    }
  }

  const composer = (autoFocus: boolean) => (
    <Composer
      value={draft}
      onChange={setDraft}
      onSend={() => void send(draft)}
      onAdd={() => open("document-upload")}
      busy={busy}
      disabled={!subjectId}
      autoFocus={autoFocus}
    />
  );

  if (turns.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-16">
        <div className="flex w-full max-w-[42rem] flex-col gap-6">
          <div className="flex items-center justify-center gap-3">
            <MarkLockup size={30} />
            <h1 className="text-[clamp(1.5rem,3vw,2rem)] font-medium tracking-tight">
              {name ? `What do you want to know, ${name}?` : "What do you want to know?"}
            </h1>
          </div>
          {composer(true)}
          <div className="text-center text-[0.6875rem] text-muted-foreground">
            <AiChoice />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void send(s)}
                className="rounded-lg border px-3 py-1.5 text-[0.8125rem] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <button
        type="button"
        onClick={() => {
          setTurns([]);
          setCurrentChat(null);
          router.push("/ask");
        }}
        className="absolute top-3 right-4 z-10 inline-flex items-center gap-1.5 rounded-lg border bg-card px-2.5 py-1.5 text-[0.75rem] text-muted-foreground transition-colors hover:text-foreground"
      >
        <HugeiconsIcon icon={PencilEdit02Icon} size={13} strokeWidth={1.8} />
        New chat
      </button>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4">
        <div className="mx-auto flex w-full max-w-[42rem] flex-col gap-7 pt-14 pb-8">
          {turns.map((t) => (
            <section key={t.id} className="flex flex-col gap-5">
              <p className="max-w-[85%] self-end rounded-xl bg-secondary px-3.5 py-2 text-[0.9375rem] leading-relaxed">
                {t.question}
              </p>
              <div className="flex gap-3">
                <span className={cn("mt-0.5 shrink-0", !t.result && !t.failed && "animate-pulse")}>
                  <MarkLockup size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  {t.result ? (
                    <Answer result={t.result} />
                  ) : t.failed ? (
                    <p className="text-[0.9375rem] text-destructive">
                      That could not be searched. Try again.
                    </p>
                  ) : (
                    <p className="text-[0.9375rem] text-muted-foreground">
                      {t.searching ? "Searching your papers" : "Thinking"}
                    </p>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="shrink-0 px-4 pb-3">
        <div className="mx-auto w-full max-w-[42rem]">
          {composer(false)}
          <p className="pt-2 text-center text-[0.6875rem] text-muted-foreground">
            Parchi answers from your papers. What a result means is for your doctor.
          </p>
          <div className="pt-1 text-center text-[0.6875rem] text-muted-foreground">
            <AiChoice />
          </div>
        </div>
      </div>
    </div>
  );
}
