import { NextResponse } from "next/server";
import { storeUpload } from "@/lib/db";
import { MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "@/lib/technician";

const EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

// Certificate upload during sign-up (before the account exists). The file stays unclaimed
// until OTP verification attaches it to the new user. Files are not publicly served.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "ไม่พบไฟล์" }, { status: 400 });
  if (!UPLOAD_TYPES.includes(file.type))
    return NextResponse.json({ error: "รองรับเฉพาะ JPG, PNG, WEBP หรือ PDF" }, { status: 415 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "ไฟล์ต้องไม่เกิน 5 MB" }, { status: 413 });

  const { id, name } = await storeUpload(file, EXT[file.type]);
  return NextResponse.json({ id, name });
}
