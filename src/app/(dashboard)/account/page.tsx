import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { Mail01Icon, Calendar03Icon, ShieldKeyIcon } from "@hugeicons/core-free-icons";

import { createClient } from "@/lib/supabase/server";
import { UserAvatar } from "@/components/user-avatar";
import { Workspace } from "@/components/workspace";
import { SignOutButton } from "@/components/sign-out-button";

export const metadata: Metadata = { title: "Account" };

function formatJoined(iso: string | undefined): string {
  if (!iso) return "unknown";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/account");

  const email = user.email ?? "";
  const rows = [
    { icon: Mail01Icon, label: "Email", value: email },
    { icon: Calendar03Icon, label: "Joined", value: formatJoined(user.created_at) },
    { icon: ShieldKeyIcon, label: "Sign in method", value: "One time code by email" },
  ];

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Account</span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-wrap items-center gap-5 px-6 py-7">
          <UserAvatar seed={email} size={64} />
          <div className="flex flex-col gap-1">
            <h1 className="text-[1.5rem] leading-none font-medium tracking-tight">
              {email.split("@")[0]}
            </h1>
            <p className="text-[0.8125rem] text-muted-foreground">{email}</p>
          </div>
        </div>

        <div className="px-6 pb-6">
          <div className="overflow-hidden rounded-md border bg-card">
            {rows.map(({ icon, label, value }, i) => (
              <div
                key={label}
                className={`flex flex-wrap items-center gap-4 px-5 py-4 ${i > 0 ? "border-t" : ""}`}
              >
                <HugeiconsIcon
                  icon={icon}
                  size={18}
                  strokeWidth={1.5}
                  className="shrink-0 text-muted-foreground"
                />
                <span className="w-36 shrink-0 text-[0.8125rem] text-muted-foreground">
                  {label}
                </span>
                <span className="min-w-0 flex-1 truncate text-[0.875rem]">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 pb-10">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border bg-card px-5 py-4">
            <div className="flex flex-col gap-1">
              <p className="text-[0.875rem] font-medium">Sign out</p>
              <p className="text-[0.8125rem] text-muted-foreground">
                Ends this session on this device only.
              </p>
            </div>
            <SignOutButton />
          </div>
        </div>
      </div>
    </Workspace>
  );
}
