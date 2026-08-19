"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Logout01Icon,
  Settings01Icon,
  Download04Icon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import * as S from "@/components/ui/sidebar";
import { useSidebar } from "@/components/ui/sidebar";

const user = {
  name: "Shrvan",
  email: "alignnetworkxyz@gmail.com",
  initials: "SB",
};

export function NavUser() {
  const { isMobile, state } = useSidebar();
  const collapsed = state === "collapsed";

  return (
    <S.SidebarMenu>
      <S.SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <S.SidebarMenuButton
              size="lg"
              className="h-12 gap-2.5 rounded-xl bg-transparent px-2 hover:bg-ink/[0.055] data-open:bg-paper"
            >
              <Avatar className="size-7 rounded-lg">
                <AvatarFallback className="rounded-lg bg-ink text-[0.6875rem] font-medium text-paper">
                  {user.initials}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <>
                  <div className="grid flex-1 text-left leading-tight">
                    <span className="truncate text-[0.8125rem] font-medium">
                      {user.name}
                    </span>
                    <span className="truncate text-[0.6875rem] text-muted-foreground">
                      {user.email}
                    </span>
                  </div>
                  <HugeiconsIcon
                    icon={UnfoldMoreIcon}
                    size={15}
                    strokeWidth={1.6}
                    className="shrink-0 text-muted-foreground"
                  />
                </>
              )}
            </S.SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={8}
            className="min-w-60 rounded-xl p-1.5"
          >
            <DropdownMenuLabel className="flex items-center gap-2.5 px-2 py-2 font-normal">
              <Avatar className="size-7 rounded-lg">
                <AvatarFallback className="rounded-lg bg-ink text-[0.6875rem] font-medium text-paper">
                  {user.initials}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 leading-tight">
                <span className="truncate text-[0.8125rem] font-medium">
                  {user.name}
                </span>
                <span className="truncate text-[0.6875rem] text-muted-foreground">
                  {user.email}
                </span>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem className="gap-2.5 rounded-lg px-2 py-2 text-[0.8125rem]">
              <HugeiconsIcon icon={Settings01Icon} size={16} strokeWidth={1.5} />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2.5 rounded-lg px-2 py-2 text-[0.8125rem]">
              <HugeiconsIcon icon={Download04Icon} size={16} strokeWidth={1.5} />
              Export everything
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem className="gap-2.5 rounded-lg px-2 py-2 text-[0.8125rem]">
              <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={1.5} />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </S.SidebarMenuItem>
    </S.SidebarMenu>
  );
}
