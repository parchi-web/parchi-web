"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

type Stage = "email" | "code";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";

  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!address) return;

    setBusy(true);
    const { error } = await createClient().auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: true },
    });
    setBusy(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    setStage("code");
    toast.success("Code sent. Check your inbox.");
  }

  async function verify(token: string) {
    setBusy(true);
    const { error } = await createClient().auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token,
      type: "email",
    });

    if (error) {
      setBusy(false);
      setCode("");
      toast.error(error.message);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  if (stage === "code") {
    return (
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={() => {
            setStage("email");
            setCode("");
          }}
          className="flex w-fit items-center gap-1.5 text-[0.8125rem] text-pencil transition-colors hover:text-ink"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={1.8} />
          {email}
        </button>

        <div className="flex flex-col gap-3">
          <Label htmlFor="code">six digit code</Label>
          <InputOTP
            id="code"
            maxLength={6}
            value={code}
            autoFocus
            disabled={busy}
            onChange={(v) => {
              setCode(v);
              if (v.length === 6) void verify(v);
            }}
          >
            <InputOTPGroup className="gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot
                  key={i}
                  index={i}
                  className="size-12 rounded-md border border-ink/20 bg-paper text-[1.125rem] data-[active=true]:border-ink data-[active=true]:ring-0"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <p className="text-[0.75rem] leading-relaxed text-pencil">
          {busy
            ? "Checking the code."
            : "It expires in a few minutes. Nothing is stored until you use it."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={sendCode} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">email address</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 rounded-md bg-paper"
        />
      </div>

      <Button
        type="submit"
        disabled={busy || !email.trim()}
        className="h-12 w-full rounded-md"
      >
        {busy ? "Sending" : "Continue"}
      </Button>

      <p className="text-[0.75rem] leading-relaxed text-pencil">
        No password to lose. We send a one time code instead.
      </p>
    </form>
  );
}
