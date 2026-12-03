import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { savePayoutAccount } from "@/lib/platform";
import { cleanAccountNumber, validatePayout, type BankCode } from "@/lib/platform-shared";

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "technician") return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const input = {
    bankCode: typeof body.bankCode === "string" ? body.bankCode : "",
    accountNumber: typeof body.accountNumber === "string" ? body.accountNumber : "",
    accountName: typeof body.accountName === "string" ? body.accountName : "",
  };
  const errors = validatePayout(input);
  if (Object.keys(errors).length) return NextResponse.json({ error: "ข้อมูลบัญชีไม่ถูกต้อง", errors }, { status: 400 });
  await savePayoutAccount(user.id, {
    bankCode: input.bankCode as BankCode,
    accountNumber: cleanAccountNumber(input.accountNumber),
    accountName: input.accountName.trim(),
  });
  return NextResponse.json({ ok: true });
}
