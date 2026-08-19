"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Logout01Icon, UserCircleIcon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";

import { useTRPC } from "@/lib/trpc/client";
import { createClient } from "@/lib/supabase/client";
import { UserAvatar } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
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

export function NavUser() {
  const router = useRouter();
  const trpc = useTRPC();
  const { isMobile, state } = useSidebar();
  const collapsed = state === "collapsed";

  const { data, isPending } = useQuery(trpc.profile.me.queryOptions());

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (isPending) {
    return (
      <div className="flex h-13 items-center gap-2.5 rounded-md border bg-paper px-2.5">
        <Skeleton className="size-[30px] shrink-0 rounded-full" />
        {!collapsed && (
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-2.5 w-32" />
          </div>
        )}
      </div>
    );
  }

  const email = data?.email ?? "";
  const name = data?.display_name || email.split("@")[0] || "Account";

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
