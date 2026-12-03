import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateTechnicianProfile } from "@/lib/db";
import { sanitizeProfile, validateProfile } from "@/lib/technician";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "technician") return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const profile = sanitizeProfile(await req.json().catch(() => null));
  const profileErrors = validateProfile(profile);
  if (Object.keys(profileErrors).length)
    return NextResponse.json({ error: "ข้อมูลไม่ครบหรือไม่ถูกต้อง", profileErrors }, { status: 400 });
  // Drop malformed file ids; ownership is enforced inside the RPC.
  profile.certificates = profile.certificates.map(({ fileId, ...c }) =>
    fileId && UUID.test(fileId) ? { ...c, fileId } : c,
  );
  await updateTechnicianProfile(user.id, profile);
  return NextResponse.json({ ok: true });
}
