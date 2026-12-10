/** Payment mode and receiving-account details. Everything comes from env vars, never from code. */
export type PaymentMode = "simulated" | "live";

/** "simulated" (default, no real money) until PAYMENT_MODE=live is set. */
export function paymentMode(): PaymentMode {
  return process.env.PAYMENT_MODE === "live" ? "live" : "simulated";
}

export type PayInfo = { promptPayId: string; bankName: string; accountNo: string; accountName: string };

/** Names (never values) of the env vars that are missing or malformed, for the admin screen. */
export function payConfigProblems(): string[] {
  const out: string[] = [];
  const digits = (k: string) => (process.env[k] ?? "").replace(/\D/g, "");
  if (![10, 13, 15].includes(digits("PROMPTPAY_ID").length))
    out.push(digits("PROMPTPAY_ID") ? `PROMPTPAY_ID (${digits("PROMPTPAY_ID").length} หลัก ต้อง 10, 13 หรือ 15)` : "PROMPTPAY_ID");
  if (!digits("PAY_ACCOUNT_NO")) out.push("PAY_ACCOUNT_NO");
  if (!(process.env.PAY_BANK_NAME ?? "").trim()) out.push("PAY_BANK_NAME");
  if (!(process.env.PAY_ACCOUNT_NAME ?? "").trim()) out.push("PAY_ACCOUNT_NAME");
  return out;
}

/** Receiving account, or null when live mode is on but the env vars are incomplete. */
export function payInfo(): PayInfo | null {
  const promptPayId = (process.env.PROMPTPAY_ID ?? "").replace(/\D/g, "");
  const accountNo = (process.env.PAY_ACCOUNT_NO ?? "").replace(/\D/g, "");
  const bankName = (process.env.PAY_BANK_NAME ?? "").trim();
  const accountName = (process.env.PAY_ACCOUNT_NAME ?? "").trim();
  if (![10, 13, 15].includes(promptPayId.length) || !accountNo || !bankName || !accountName) return null;
  return { promptPayId, bankName, accountNo, accountName };
}
