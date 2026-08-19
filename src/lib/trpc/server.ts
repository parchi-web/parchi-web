import "server-only";

import { appRouter } from "@/server/routers/_app";
import { createContext } from "@/server/trpc";

export async function api() {
  return appRouter.createCaller(await createContext());
}
