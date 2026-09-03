"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CloudUploadIcon,
  UserAdd01Icon,
  Alert02Icon,
  File01Icon,
  Tick02Icon,
  Cancel01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { useTRPC } from "@/lib/trpc/client";
import { createClient } from "@/lib/supabase/client";
import { contentTypeOf, formatBytes, FILE_ACCEPT, sha256Hex, MAX_BYTES } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useSheet } from "./use-sheet";

export function GlobalSheets() {
  return (
    <>
      <DocumentUploadSheet />
      <PersonAddSheet />
    </>
  );
}

function SheetIcon({ icon }: { icon: typeof CloudUploadIcon }) {
  return (
    <div className="mb-1 flex size-11 items-center justify-center rounded-xl border bg-muted">
      <HugeiconsIcon icon={icon} size={22} strokeWidth={1.5} />
    </div>
  );
}

const RELATIONSHIPS = [
  { value: "self", label: "Myself" },
  { value: "parent", label: "A parent" },
  { value: "spouse", label: "A spouse" },
  { value: "child", label: "A child" },
  { value: "sibling", label: "A sibling" },
  { value: "other", label: "Someone else" },
] as const;

type Stage = "waiting" | "sending" | "counting" | "reading" | "filed" | "refused";

type Item = {
  key: string;
  file: File;
  contentType: string;
  stage: Stage;
  pages?: number;
  reason?: string;
};

function StageMark({ stage }: { stage: Stage }) {
  if (stage === "filed") {
    return (
      <HugeiconsIcon
        icon={Tick02Icon}
        size={15}
        strokeWidth={2}
        className="text-foreground"
      />
    );
  }
  if (stage === "refused") {
    return (
      <HugeiconsIcon
        icon={Alert02Icon}
        size={15}
        strokeWidth={1.8}
        className="text-destructive"
      />
    );
  }
  if (stage === "waiting") {
    return <span className="size-1.5 rounded-full bg-muted-foreground/40" />;
  }
  return (
    <HugeiconsIcon
      icon={Loading03Icon}
      size={15}
      strokeWidth={1.8}
      className="animate-spin text-muted-foreground"
    />
  );
}

const STAGE_LABEL: Record<Stage, string> = {
  waiting: "Waiting",
  sending: "Sending",
  counting: "Counting pages",
  reading: "Reading the page",
  filed: "Filed",
  refused: "Not filed",
};

function DocumentUploadSheet() {
  const { isOpen, close, open } = useSheet();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const showing = isOpen("document-upload");

  const [subjectId, setSubjectId] = useState<string>("");
  const [items, setItems] = useState<Item[]>([]);
  const [running, setRunning] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const subjects = useQuery({
    ...trpc.subjects.list.queryOptions(),
    enabled: showing,
  });
  const budget = useQuery({
    ...trpc.documents.budget.queryOptions(),
    enabled: showing,
  });

  const register = useMutation(trpc.documents.register.mutationOptions());
  const admit = useMutation(trpc.documents.admit.mutationOptions());
  const extract = useMutation(trpc.documents.extract.mutationOptions());

  const people = (subjects.data ?? []).filter((r) => r.subject);

  useEffect(() => {
    if (!showing) return;
    if (!subjectId && people.length === 1) setSubjectId(people[0]!.subject!.id);
  }, [showing, people, subjectId]);

  const reset = useCallback(() => {
    setItems([]);
    setRunning(false);
    if (fileRef.current) fileRef.current.value = "";
  }, []);

  function pick(list: FileList | null) {
    if (!list) return;
    const next: Item[] = [];
    for (const file of Array.from(list)) {
      const contentType = contentTypeOf(file);
      if (!contentType) {
        toast.error(`${file.name.slice(0, 28)} is not a PDF or a photo`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name.slice(0, 28)} is over 25 MB`);
        continue;
      }
      next.push({
        key: `${file.name}-${file.size}-${file.lastModified}`,
        file,
        contentType,
        stage: "waiting",
      });
    }
    setItems((prev) => {
      const seen = new Set(prev.map((i) => i.key));
      return [...prev, ...next.filter((i) => !seen.has(i.key))];
    });
  }

  function update(key: string, patch: Partial<Item>) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }

  async function send() {
    if (!subjectId) {
      toast.error("Choose whose record this belongs to");
      return;
    }
    const queue = items.filter((i) => i.stage === "waiting" || i.stage === "refused");
    if (!queue.length) return;

    setRunning(true);
    const supabase = createClient();
    const outcomes: Stage[] = [];
    const notice = toast.loading(
      queue.length === 1 ? "Uploading one document" : `Uploading ${queue.length} documents`,
    );
    let filed = 0;
    let at = 0;

    for (const item of queue) {
      at++;
      const of = queue.length === 1 ? "" : ` (${at} of ${queue.length})`;
      try {
        update(item.key, { stage: "sending", reason: undefined });
        toast.loading(`Uploading${of}`, { id: notice });

        const ticket = await register.mutateAsync({
          subjectId,
          filenameHash: await sha256Hex(item.file.name),
          byteSize: item.file.size,
          contentType: item.contentType,
        });

        const put = await supabase.storage
          .from("records")
          .uploadToSignedUrl(ticket.path, ticket.token, item.file, {
            contentType: item.contentType,
          });

        if (put.error) {
          outcomes.push("refused");
          update(item.key, { stage: "refused", reason: put.error.message });
          continue;
        }

        update(item.key, { stage: "counting" });
        toast.loading(`Counting pages${of}`, { id: notice });
        const result = await admit.mutateAsync({ documentId: ticket.documentId });

        if (!result.admitted) {
          outcomes.push("refused");
          update(item.key, { stage: "refused", reason: result.reason });
          continue;
        }

        update(item.key, { stage: "reading", pages: result.pages });
        toast.loading(`Reading the ink${of}. This can take a moment.`, { id: notice });
        try {
          const read = await extract.mutateAsync({ documentId: ticket.documentId });
          filed++;
          outcomes.push("filed");
          update(item.key, {
            stage: "filed",
            pages: result.pages,
            reason: read.read
              ? read.values === 1
                ? "Filed, 1 value anchored"
                : `Filed, ${read.values} values anchored`
              : "Filed, but nothing could be read from it",
          });
        } catch (e) {
          filed++;
          outcomes.push("filed");
          update(item.key, {
            stage: "filed",
            pages: result.pages,
            reason:
              e instanceof Error
                ? `Filed. ${e.message}`
                : "Filed, but the engine did not answer",
          });
        }
      } catch (e) {
        outcomes.push("refused");
        update(item.key, {
          stage: "refused",
          reason: e instanceof Error ? e.message : "That upload did not go through",
        });
      }
    }

    setRunning(false);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.documents.list.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.documents.counts.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.documents.budget.queryKey() }),
    ]);

    if (filed) {
      toast.success(filed === 1 ? "One document filed" : `${filed} documents filed`, {
        id: notice,
      });
    } else {
      toast.error("Nothing was filed", { id: notice });
    }

    if (outcomes.length > 0 && outcomes.every((o) => o === "filed")) {
      setTimeout(() => {
        reset();
        close();
      }, 550);
    }
  }

  const pending = items.filter((i) => i.stage === "waiting" || i.stage === "refused").length;
  const pageWord = budget.data?.remaining === 1 ? "page" : "pages";

  return (
    <Sheet
      open={showing}
      onOpenChange={(o) => {
        if (!o && !running) {
          reset();
          close();
        }
      }}
    >
      <SheetContent side="right">
        <SheetHeader>
          <SheetIcon icon={CloudUploadIcon} />
          <SheetTitle>Add a document</SheetTitle>
          <SheetDescription>
            Photograph or upload a report. Nothing is extracted until the
            pipeline can anchor each value to a patch of the page.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="upload-subject">Whose record</Label>
            {people.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed px-4 py-5">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  A record belongs to the person it describes. Add that person
                  before the first document.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => open("person-add")}
                >
                  <HugeiconsIcon icon={UserAdd01Icon} size={15} strokeWidth={1.8} />
                  Add a person
                </Button>
              </div>
            ) : (
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger id="upload-subject" className="w-full">
                  <SelectValue placeholder="Select a person" />
                </SelectTrigger>
                <SelectContent>
                  {people.map((row) => (
                    <SelectItem key={row.subject!.id} value={row.subject!.id}>
                      {row.subject!.fullName || "Unnamed"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="upload-file">Files</Label>
            <label
              htmlFor="upload-file"
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center transition-colors hover:bg-accent/40",
                running && "pointer-events-none opacity-50",
              )}
              onDrop={(e) => {
                e.preventDefault();
                if (!running) pick(e.dataTransfer.files);
              }}
              onDragOver={(e) => e.preventDefault()}
            >
              <HugeiconsIcon
                icon={CloudUploadIcon}
                size={40}
                strokeWidth={1.25}
                className="text-muted-foreground"
              />
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium">
                  Choose PDFs or photos
                </span>
                <span className="text-xs text-muted-foreground">
                  Up to {budget.data?.perDocument ?? 50} pages in one document,
                  25 MB each
                </span>
              </div>
              <Input
                ref={fileRef}
                id="upload-file"
                type="file"
                multiple
                accept={FILE_ACCEPT}
                disabled={running}
                onChange={(e) => pick(e.target.files)}
                className="sr-only"
              />
            </label>
          </div>

          {items.length > 0 && (
            <ul className="flex flex-col divide-y rounded-xl border">
              {items.map((item) => (
                <li key={item.key} className="flex flex-col gap-1.5 px-3.5 py-3">
                  <div className="flex items-center gap-3">
                    <HugeiconsIcon
                      icon={File01Icon}
                      size={15}
                      strokeWidth={1.5}
                      className="shrink-0 text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs">
                      {item.file.name}
                    </span>
                    <span className="shrink-0 text-[0.6875rem] text-muted-foreground">
                      {item.stage === "filed" && item.pages
                        ? `${item.pages} ${item.pages === 1 ? "page" : "pages"}`
                        : formatBytes(item.file.size)}
                    </span>
                    <span className="flex w-4 shrink-0 justify-center">
                      <StageMark stage={item.stage} />
                    </span>
                    {!running && item.stage !== "filed" && (
                      <button
                        type="button"
                        aria-label="Remove"
                        onClick={() =>
                          setItems((prev) => prev.filter((i) => i.key !== item.key))
                        }
                        className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={1.8} />
                      </button>
                    )}
                  </div>
                  <p
                    className={cn(
                      "pl-[1.625rem] text-[0.6875rem] leading-relaxed",
                      item.stage === "refused"
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {item.reason ?? STAGE_LABEL[item.stage]}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {budget.data && (
            <div className="flex items-baseline justify-between rounded-xl border bg-muted/40 px-4 py-3">
              <span className="text-xs text-muted-foreground">
                Pages left this month
              </span>
              <span className="text-xs tabular-nums">
                {budget.data.remaining} {pageWord} of {budget.data.perMonth}
              </span>
            </div>
          )}

          <div className="flex gap-3 rounded-xl border bg-muted/40 px-4 py-3">
            <HugeiconsIcon
              icon={Alert02Icon}
              size={20}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Handwritten prescriptions are stored and classified but never read
              automatically. A document that does not fit the budget is refused
              whole, never read in part.
            </p>
          </div>
        </div>

        <SheetFooter>
          <Button
            variant="outline"
            disabled={running}
            onClick={() => {
              reset();
              close();
            }}
          >
            {items.some((i) => i.stage === "filed") ? "Done" : "Cancel"}
          </Button>
          <Button
            disabled={running || !pending || !subjectId}
            onClick={() => void send()}
          >
            {running
              ? "Filing"
              : pending > 1
                ? `Add ${pending} documents`
                : "Add document"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function PersonAddSheet() {
  const { isOpen, close } = useSheet();
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState<string>("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  const create = useMutation(trpc.subjects.create.mutationOptions());

  function reset() {
    setFullName("");
    setRelationship("");
    setDateOfBirth("");
  }

  async function submit() {
    if (!fullName.trim()) {
      toast.error("Add the name printed on their reports");
      return;
    }
    if (!relationship) {
      toast.error("Say how they are related to you");
      return;
    }
    const notice = toast.loading("Adding this person");
    try {
      await create.mutateAsync({
        fullName: fullName.trim(),
        relationship: relationship as (typeof RELATIONSHIPS)[number]["value"],
        dateOfBirth: dateOfBirth || undefined,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: trpc.subjects.list.queryKey() }),
        queryClient.invalidateQueries({ queryKey: trpc.documents.counts.queryKey() }),
      ]);
      toast.success("Person added", { id: notice });
      reset();
      close();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add that person", {
        id: notice,
      });
    }
  }

  return (
    <Sheet
      open={isOpen("person-add")}
      onOpenChange={(o) => {
        if (!o) {
          reset();
          close();
        }
      }}
    >
      <SheetContent side="right">
        <SheetHeader>
          <SheetIcon icon={UserAdd01Icon} />
          <SheetTitle>Add a person</SheetTitle>
          <SheetDescription>
            A record belongs to the person it describes, not to the account
            holding it.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="person-name">Full name</Label>
            <Input
              id="person-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="As printed on their reports"
              autoComplete="off"
            />
            <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
              Stored as ciphertext with a separate key. It is never written to a
              log or used to look them up.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="person-relation">Relationship to you</Label>
            <Select value={relationship} onValueChange={setRelationship}>
              <SelectTrigger id="person-relation" className="w-full">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {RELATIONSHIPS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="person-dob">Date of birth</Label>
            <Input
              id="person-dob"
              type="date"
              value={dateOfBirth}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setDateOfBirth(e.target.value)}
            />
            <p className="text-[0.6875rem] text-muted-foreground">
              Optional. Reports for two people with the same name are told apart
              by this.
            </p>
          </div>
        </div>

        <SheetFooter>
          <Button
            variant="outline"
            disabled={create.isPending}
            onClick={() => {
              reset();
              close();
            }}
          >
            Cancel
          </Button>
          <Button disabled={create.isPending} onClick={() => void submit()}>
            {create.isPending ? "Adding" : "Add person"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
