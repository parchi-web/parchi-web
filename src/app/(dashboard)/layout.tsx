import { Suspense } from "react";

import { GlobalSheets } from "@/components/sheets/global-sheets";
import { Mark } from "@/components/icons";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppSidebar } from "./sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider className="bg-background">
        <AppSidebar />
        <SidebarInset className="min-h-0 bg-transparent">
          <div className="flex h-13 shrink-0 items-center gap-3 px-4 md:hidden">
            <SidebarTrigger className="rounded-lg" />
            <div className="flex items-center gap-2">
              <Mark size={16} className="shrink-0" />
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
