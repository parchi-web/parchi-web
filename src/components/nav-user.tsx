"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { Logout01Icon, UserCircleIcon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";

import { createClient } from "@/lib/supabase/client";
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

function Identity({
  name,
  email,
  size = 30,
}: {
  name: string;
  email: string;
  size?: number;
}) {
  return (
    <>
      <UserAvatar seed={email || name} size={size} />
      <div className="grid flex-1 text-left leading-tight">
        <span className="truncate text-[0.8125rem] font-medium">{name}</span>
        <span className="truncate text-[0.75rem] text-muted-foreground">
          {email}
        </span>
      </div>
    </>
  );
}

export function NavUser({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const { isMobile, state } = useSidebar();
  const collapsed = state === "collapsed";


  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <S.SidebarMenu>
      <S.SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <S.SidebarMenuButton
              size="lg"
              className="h-13 gap-2.5 rounded-md border border-ink/10 bg-transparent px-2.5 hover:bg-ink/[0.035] data-[state=open]:bg-ink/[0.055]"
            >
              {collapsed ? (
                <UserAvatar seed={email || name} size={26} />
              ) : (
                <>
                  <Identity name={name} email={email} />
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
              <Identity name={name} email={email} />
            </div>

            <DropdownMenuSeparator className="my-0" />

            <DropdownMenuItem
              asChild
              className="gap-2.5 rounded-none px-3 py-2.5 text-[0.8125rem]"
            >
              <Link href="/account">
                <HugeiconsIcon icon={UserCircleIcon} size={17} strokeWidth={1.5} />
                Account
              </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-0" />

            <DropdownMenuItem
              variant="destructive"
              onSelect={() => void signOut()}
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
