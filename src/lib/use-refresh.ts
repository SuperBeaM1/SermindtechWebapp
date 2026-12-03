"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** router.refresh() wrapped in a transition, so callers can keep a button busy until the new server UI arrives. */
export function useRefresh() {
  const router = useRouter();
  const [refreshing, start] = useTransition();
  return [refreshing, () => start(() => router.refresh())] as const;
}
