import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { api } from "@/lib/trpc/server";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const trpc = await api();
  const subjects = await trpc.subjects.list();
  const next = subjects.length === 0 ? "/onboarding" : "/dashboard";

  return NextResponse.redirect(new URL(next, origin));
}
