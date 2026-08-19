"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  DashboardSquare01Icon,
  File01Icon,
  UserGroupIcon,
  Settings01Icon,
  Logout01Icon,
} from "@hugeicons/core-free-icons";

import { Mark } from "@/components/icons";
import * as S from "@/components/ui/sidebar";
import { useSidebar } from "@/components/ui/sidebar";

const nav = [
  { href: "/dashboard", label: "Overview", icon: DashboardSquare01Icon },
  { href: "/documents", label: "Documents", icon: File01Icon },
  { href: "/people", label: "People", icon: UserGroupIcon },
  { href: "/settings", label: "Settings", icon: Settings01Icon },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";

  return (
    <S.Sidebar collapsible="icon" className="border-r-0">
      <S.SidebarHeader className="flex flex-row items-center justify-between">
        {collapsed ? (
          <S.SidebarMenu>
            <S.SidebarMenuItem>
              <S.SidebarMenuButton
                onClick={toggleSidebar}
                className="rounded-lg"
                tooltip="Parchi"
              >
                <Mark size={20} className="shrink-0" />
              </S.SidebarMenuButton>
            </S.SidebarMenuItem>
          </S.SidebarMenu>
        ) : (
          <div className="flex items-center gap-2.5 px-2 py-1">
            <Mark size={20} className="shrink-0" />
            <span className="font-heading text-base font-semibold tracking-tight">
              parchi
            </span>
          </div>
        )}
        {!collapsed && <S.SidebarTrigger className="rounded-lg" />}
      </S.SidebarHeader>

      <S.SidebarContent>
        <S.SidebarGroup>
          <S.SidebarGroupLabel>Record</S.SidebarGroupLabel>
          <S.SidebarGroupContent>
            <S.SidebarMenu className="gap-1">
              {nav.map(({ href, label, icon }) => {
                const active =
                  pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <S.SidebarMenuItem key={href}>
                    <S.SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={label}
                      className="rounded-lg font-medium"
                    >
                      <Link href={href}>
                        <HugeiconsIcon
                          icon={icon}
                          size={20}
                          strokeWidth={active ? 2 : 1.5}
                        />
                        <span>{label}</span>
                      </Link>
                    </S.SidebarMenuButton>
                  </S.SidebarMenuItem>
                );
              })}
            </S.SidebarMenu>
          </S.SidebarGroupContent>
        </S.SidebarGroup>
      </S.SidebarContent>

      <S.SidebarFooter>
        <S.SidebarMenu>
          <S.SidebarMenuItem>
            <S.SidebarMenuButton className="rounded-lg" tooltip="Sign out">
              <HugeiconsIcon icon={Logout01Icon} size={20} strokeWidth={1.5} />
              <span>Sign out</span>
            </S.SidebarMenuButton>
          </S.SidebarMenuItem>
        </S.SidebarMenu>
      </S.SidebarFooter>
    </S.Sidebar>
  );
}
