import { Suspense } from "react";

import { GlobalSheets } from "@/components/sheets/global-sheets";
import { MarkLockup } from "@/components/icons";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { requireReady } from "@/server/account-state";
import { AppSidebar } from "./sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await requireReady();

  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider className="h-svh overflow-hidden bg-background">
        <AppSidebar
          name={account.displayName ?? "Account"}
          email={account.email}
        />
        <SidebarInset className="min-h-0 bg-transparent">
          <div className="flex h-13 shrink-0 items-center gap-3 px-4 md:hidden">
            <SidebarTrigger className="rounded-lg" />
            <div className="flex items-center gap-2">
              <MarkLockup size={22} />
              <span className="text-[0.875rem] font-medium tracking-tight">
                parchi
              </span>
            </div>
          </div>
          <Suspense fallback={null}>{children}</Suspense>
        </SidebarInset>
        <Suspense fallback={null}>
          <GlobalSheets />
        </Suspense>
      </SidebarProvider>
    </TooltipProvider>
  );
}
