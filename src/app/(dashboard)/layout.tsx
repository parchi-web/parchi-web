import { Suspense } from "react";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GlobalSheets } from "@/components/sheets/global-sheets";
import { Mark } from "@/components/icons";
import { AppSidebar } from "./sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="bg-background">
          <div className="flex h-14 shrink-0 items-center gap-3 px-4 md:hidden">
            <SidebarTrigger className="rounded-lg" />
            <div className="flex items-center gap-2">
              <Mark size={20} className="shrink-0" />
              <span className="font-heading text-base font-semibold tracking-tight">
                parchi
              </span>
            </div>
          </div>
          {children}
        </SidebarInset>
        <Suspense fallback={null}>
          <GlobalSheets />
        </Suspense>
      </SidebarProvider>
    </TooltipProvider>
  );
}
