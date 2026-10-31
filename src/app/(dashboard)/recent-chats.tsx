"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function RecentChats() {
  const trpc = useTRPC();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const chats = useQuery(trpc.chats.list.queryOptions());
  const remove = useMutation(trpc.chats.remove.mutationOptions());

  async function forget(id: string) {
    try {
      await remove.mutateAsync({ chatId: id });
      await queryClient.invalidateQueries({ queryKey: trpc.chats.list.queryKey() });
      if (pathname === `/ask/${id}`) router.push("/ask");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That chat could not be deleted");
    }
  }

  const rows = chats.data ?? [];
  if (!rows.length) return null;

  return (
    <div className="flex flex-col gap-0.5 pt-1 group-data-[collapsible=icon]:hidden">
      <span className="flex h-7 items-center px-2.5 text-[0.6875rem] text-muted-foreground">
        Recents
      </span>
      {rows.map((chat) => {
        const active = pathname === `/ask/${chat.id}`;
        return (
          <div
            key={chat.id}
            className={cn(
              "group/chat flex items-center rounded-md pr-1 transition-colors hover:bg-ink/[0.035]",
              active && "bg-ink/[0.055]",
            )}
          >
            <Link
              href={`/ask/${chat.id}`}
              title={chat.title}
              className={cn(
                "min-w-0 flex-1 truncate py-1.5 pl-2.5 text-[0.8125rem]",
                active ? "text-foreground" : "text-sidebar-foreground",
              )}
            >
              {chat.title}
            </Link>
            <AlertDialog>
              <AlertDialogTrigger
                aria-label={`Delete chat: ${chat.title}`}
                className="shrink-0 p-1 text-muted-foreground opacity-0 transition-opacity group-hover/chat:opacity-100 hover:text-destructive focus-visible:opacity-100"
              >
                <HugeiconsIcon icon={Delete02Icon} size={13} strokeWidth={1.7} />
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
                <AlertDialogDescription>
                  The questions and answers in it are removed for good. Your documents and
                  their readings stay as they are.
                </AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction disabled={remove.isPending} onClick={() => void forget(chat.id)}>
                    Delete chat
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );
      })}
    </div>
  );
}
