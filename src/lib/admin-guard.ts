import "server-only";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "./auth";

/** Returns the admin user, or a 403 response to send back. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) return { error: NextResponse.json({ error: "เฉพาะผู้ดูแลระบบ" }, { status: 403 }) } as const;
  return { user } as const;
}
