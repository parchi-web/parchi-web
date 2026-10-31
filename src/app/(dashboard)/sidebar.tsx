"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Home01Icon,
  File01Icon,
  Calendar03Icon,
  ChartLineData01Icon,
  Message01Icon,
  UserGroupIcon,
  Share08Icon,
  Settings01Icon,
  SidebarLeftIcon,
} from "@hugeicons/core-free-icons";

import { MarkLockup } from "@/components/icons";
import { NavUser } from "@/components/nav-user";
import { RecentChats } from "./recent-chats";
import * as S from "@/components/ui/sidebar";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home01Icon;
  soon?: boolean;
};

type NavGroup = { label: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    label: "Home",
    items: [
      { href: "/dashboard", label: "Overview", icon: Home01Icon },
      { href: "/ask", label: "Ask Parchi", icon: Message01Icon },
    ],
  },
  {
    label: "Records",
    items: [
      { href: "/documents", label: "Documents", icon: File01Icon },
      { href: "/timeline", label: "Timeline", icon: Calendar03Icon, soon: true },
      { href: "/trends", label: "Trends", icon: ChartLineData01Icon },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/people", label: "Family", icon: UserGroupIcon },
      { href: "/sharing", label: "Sharing", icon: Share08Icon, soon: true },
    ],
  },
];

const footer: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings01Icon },
];

function NavList({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <S.SidebarMenu className="gap-1">
      {items.map(({ href, label, icon, soon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <S.SidebarMenuItem key={href}>
            <S.SidebarMenuButton
              asChild={!soon}
              isActive={active}
              tooltip={soon ? `${label} (soon)` : label}
              className={cn(
                "h-9 gap-2.5 rounded-md px-2.5 text-[0.8125rem] font-normal text-sidebar-foreground",
                "[&_svg]:size-[1.0625rem] [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
                "bg-transparent hover:bg-ink/[0.035] hover:text-foreground",
                "data-[active=true]:bg-ink/[0.055] data-[active=true]:font-medium data-[active=true]:text-foreground data-[active=true]:[&_svg]:text-foreground",
                soon && "pointer-events-none opacity-40",
              )}
            >
              {soon ? (
                <span className="flex w-full items-center gap-2.5">
                  <HugeiconsIcon icon={icon} strokeWidth={1.5} />
                  <span>{label}</span>
                </span>
              ) : (
                <Link href={href}>
                  <HugeiconsIcon icon={icon} strokeWidth={active ? 1.9 : 1.5} />
                  <span>{label}</span>
                </Link>
              )}
            </S.SidebarMenuButton>
          </S.SidebarMenuItem>
        );
      })}
    </S.SidebarMenu>
  );
}

export function AppSidebar({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const pathname = usePathname();
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";

  return (
    <S.Sidebar collapsible="icon">
      <S.SidebarHeader className="h-14 flex-row items-center justify-between px-3">
        <button
          type="button"
          onClick={collapsed ? toggleSidebar : undefined}
          className="flex items-center gap-2.5 outline-none"
        >
          <MarkLockup size={24} />
          {!collapsed && (
            <span className="text-[0.875rem] font-medium tracking-tight">
              parchi
            </span>
          )}
        </button>
        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            <HugeiconsIcon icon={SidebarLeftIcon} size={17} strokeWidth={1.6} />
          </button>
        )}
      </S.SidebarHeader>

      <S.SidebarContent className="gap-1 px-2">
        {groups.map((g) => (
          <S.SidebarGroup key={g.label} className="gap-1 p-0 pt-1">
            <S.SidebarGroupLabel className="h-7 px-2.5 text-[0.6875rem] font-normal tracking-normal text-muted-foreground">
              {g.label}
            </S.SidebarGroupLabel>
            <S.SidebarGroupContent>
              <NavList items={g.items} pathname={pathname} />
            </S.SidebarGroupContent>
          </S.SidebarGroup>
        ))}
        <RecentChats />
      </S.SidebarContent>

      <S.SidebarFooter className="gap-2 px-2 pb-3">
        <NavList items={footer} pathname={pathname} />
        <NavUser name={name} email={email} />
      </S.SidebarFooter>
    </S.Sidebar>
  );
}
