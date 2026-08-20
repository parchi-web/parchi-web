import { NextResponse } from "next/server";

import { destinationFor, resolveAccountState } from "@/server/account-state";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const state = await resolveAccountState();
  return NextResponse.redirect(new URL(destinationFor(state), origin));
}
