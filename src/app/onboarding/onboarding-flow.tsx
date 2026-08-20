"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { parseAsInteger, useQueryState } from "nuqs";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowLeft01Icon,
  ShieldKeyIcon,
  Download04Icon,
  Delete02Icon,
} from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { useTRPC } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/lib/utils";

const RELATIONSHIPS = [
  { value: "self", label: "Myself" },
  { value: "parent", label: "A parent" },
  { value: "spouse", label: "A spouse" },
  { value: "child", label: "A child" },
  { value: "other", label: "Someone else" },
] as const;

const PROMISES = [
  {
    icon: ShieldKeyIcon,
    title: "The original is never altered",
    body: "Every value stays tied to the patch of page it was read from, so you can always check it yourself.",
  },
  {
    icon: Delete02Icon,
    title: "Deleting destroys the key",
    body: "Designed so a deleted record leaves only ciphertext behind. We will publish the restore test that proves it.",
  },
  {
    icon: Download04Icon,
    title: "Leaving costs nothing",
    body: "Full export, open format, whenever you want, without asking anyone.",
  },
];

export function OnboardingFlow({
  email,
  displayName,
  startStep,
  subjectCount,
}: {
  email: string;
  displayName: string;
  startStep: number;
  subjectCount: number;
}) {
  const router = useRouter();
  const trpc = useTRPC();

  const [step, setStep] = useQueryState(
    "step",
    parseAsInteger.withDefault(startStep),
  );
  const [name, setName] = useState(displayName);
  const [touchedSubject, setTouchedSubject] = useState(Boolean(displayName));
  const [subjectName, setSubjectName] = useState(displayName);
  const [relationship, setRelationship] =
    useState<(typeof RELATIONSHIPS)[number]["value"]>("self");

  const completeOnboarding = useMutation(
    trpc.profile.completeOnboarding.mutationOptions(),
  );
  const createSubject = useMutation(trpc.subjects.create.mutationOptions());

  const busy = completeOnboarding.isPending || createSubject.isPending;

  async function finish() {
    try {
      if (subjectCount === 0) {
        const who = subjectName.trim();
        if (!who) {
          toast.error("Add the name printed on their reports");
          void setStep(2);
          return;
        }
        await createSubject.mutateAsync({ fullName: who, relationship });
      }
      await completeOnboarding.mutateAsync({ displayName: name.trim() });
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not finish setup");
    }
  }

  useEffect(() => {
    if (step < startStep) void setStep(startStep);
    if (step > 3) void setStep(3);
  }, [step, startStep, setStep]);

  const canContinue =
    step === 1
      ? name.trim().length > 0
      : step === 2
        ? subjectName.trim().length > 0
        : true;

  return (
    <div className="flex w-full max-w-md flex-col gap-8">
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              n <= step ? "bg-ink" : "bg-ink/15",
            )}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col gap-6"
        >
          {step === 1 && (
            <>
              <div className="flex flex-col gap-2">
                <h1 className="text-[1.5rem] leading-tight font-semibold tracking-tight">
                  Welcome to Parchi
                </h1>
                <p className="text-[0.875rem] leading-relaxed text-graphite">
                  One place for the folder you are already carrying.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <UserAvatar seed={email} size={44} />
                <p className="text-[0.75rem] leading-relaxed text-pencil">
                  Signed in as {email}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="name">what should we call you</Label>
                <Input
                  id="name"
                  autoFocus
                  placeholder="Priya Nair"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 rounded-md bg-paper"
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-2">
                <h1 className="text-[1.5rem] leading-tight font-semibold tracking-tight">
                  Who is this record for
                </h1>
                <p className="text-[0.875rem] leading-relaxed text-graphite">
                  A record belongs to the person it describes, not to the account
                  holding it. You can add more people later.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {RELATIONSHIPS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setRelationship(r.value)}
                    className={cn(
                      "rounded-md border px-3.5 py-2 text-[0.8125rem] transition-colors",
                      relationship === r.value
                        ? "border-ink bg-ink text-paper"
                        : "border-ink/15 text-graphite hover:border-ink/35",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="subject">
                  {relationship === "self"
                    ? "your name, as printed on your reports"
                    : "their name, as printed on their reports"}
                </Label>
                <Input
                  id="subject"
                  autoFocus
                  placeholder="Priya Nair"
                  value={subjectName}
                  onChange={(e) => {
                    setTouchedSubject(true);
                    setSubjectName(e.target.value);
                  }}
                  className="h-12 rounded-md bg-paper"
                />
                <p className="text-[0.75rem] leading-relaxed text-pencil">
                  Labs print names inconsistently. Parchi matches documents on
                  this, and never merges two people automatically.
                </p>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex flex-col gap-2">
                <h1 className="text-[1.5rem] leading-tight font-semibold tracking-tight">
                  Before you upload anything
                </h1>
                <p className="text-[0.875rem] leading-relaxed text-graphite">
                  Three things that are true of every record you put in.
                </p>
              </div>

              <ul className="flex flex-col gap-4">
                {PROMISES.map(({ icon, title, body }) => (
                  <li key={title} className="flex gap-3">
                    <HugeiconsIcon
                      icon={icon}
                      size={18}
                      strokeWidth={1.5}
                      className="mt-0.5 shrink-0 text-pencil"
                    />
                    <div className="flex flex-col gap-1">
                      <p className="text-[0.875rem] font-medium">{title}</p>
                      <p className="text-[0.75rem] leading-relaxed text-pencil">
                        {body}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center gap-3">
        {step > 1 && (
          <Button
            variant="outline"
            onClick={() => void setStep(step - 1)}
            className="h-12 rounded-md"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.8} />
            Back
          </Button>
        )}
        <Button
          disabled={!canContinue || busy}
          onClick={() => {
            if (step === 1 && !touchedSubject) setSubjectName(name.trim());
            if (step === 3) void finish();
            else void setStep(step + 1);
          }}
          className="h-12 flex-1 rounded-md"
        >
          {busy ? "Setting up" : step === 3 ? "Open my record" : "Continue"}
          {!busy && (
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} />
          )}
        </Button>
      </div>
    </div>
  );
}
