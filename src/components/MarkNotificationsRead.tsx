"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Marks all notifications read once the list has been shown, then refreshes the header badge. */
export function MarkNotificationsRead({ hasUnread }: { hasUnread: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!hasUnread) return;
    fetch("/api/notifications", { method: "POST" }).then(() => router.refresh());
  }, [hasUnread, router]);
  return null;
}
