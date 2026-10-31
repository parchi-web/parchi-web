import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";
import { AskView } from "@/components/ask-view";

export const metadata: Metadata = { title: "Ask Parchi" };

export default async function AskChatPage({ params }: { params: Promise<{ chatId: string }> }) {
  const { chatId } = await params;
  const trpc = await api();
  const [profile, chat] = await Promise.all([trpc.profile.me(), trpc.chats.get({ chatId })]);

  if (!chat) notFound();

  return (
    <Workspace>
      <AskView
        key={chat.id}
        subjectId={chat.subjectId}
        name={profile?.display_name ?? null}
        chatId={chat.id}
        saved={chat.turns}
      />
    </Workspace>
  );
}
