"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Logout01Icon, UserCircleIcon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";

import { UserAvatar } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import * as S from "@/components/ui/sidebar";
import { useSidebar } from "@/components/ui/sidebar";

const user = {
  name: "shrvan",
  email: "benkeshrvan@gmail.com",
};

function Identity({ size = 30 }: { size?: number }) {
  return (
    <>
      <UserAvatar seed={user.email} size={size} className="shrink-0" />
      <div className="grid flex-1 text-left leading-tight">
        <span className="truncate text-[0.8125rem] font-medium">{user.name}</span>
        <span className="truncate text-[0.75rem] text-muted-foreground">
          {user.email}
        </span>
      </div>
    </>
  );
}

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
              className="h-13 gap-2.5 rounded-md border bg-paper px-2.5 hover:bg-paper data-[state=open]:bg-paper"
            >
              {collapsed ? (
                <UserAvatar seed={user.email} size={26} className="shrink-0" />
              ) : (
                <>
                  <Identity />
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
            side={isMobile ? "bottom" : "top"}
            align="start"
            sideOffset={8}
            className="w-(--radix-dropdown-menu-trigger-width) min-w-60 rounded-md p-0"
          >
            <div className="flex items-center gap-2.5 px-3 py-3">
              <Identity />
            </div>

            <DropdownMenuSeparator className="my-0" />

            <DropdownMenuItem asChild className="gap-2.5 rounded-none px-3 py-2.5 text-[0.8125rem]">
              <Link href="/settings">
                <HugeiconsIcon icon={UserCircleIcon} size={17} strokeWidth={1.5} />
                Account
              </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-0" />

            <DropdownMenuItem
              variant="destructive"
              className="gap-2.5 rounded-none px-3 py-2.5 text-[0.8125rem]"
            >
              <HugeiconsIcon icon={Logout01Icon} size={17} strokeWidth={1.5} />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </S.SidebarMenuItem>
    </S.SidebarMenu>
  );
}
