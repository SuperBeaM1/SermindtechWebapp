/** Payment mode and receiving-account details. Everything comes from env vars, never from code. */
export type PaymentMode = "simulated" | "live";

/** "simulated" (default, no real money) until PAYMENT_MODE=live is set. */
export function paymentMode(): PaymentMode {
  return process.env.PAYMENT_MODE === "live" ? "live" : "simulated";
}

export type PayInfo = { promptPayId: string; bankName: string; accountNo: string; accountName: string };

/** Receiving account, or null when live mode is on but the env vars are incomplete. */
export function payInfo(): PayInfo | null {
  const promptPayId = (process.env.PROMPTPAY_ID ?? "").replace(/\D/g, "");
  const accountNo = (process.env.PAY_ACCOUNT_NO ?? "").replace(/\D/g, "");
  const bankName = (process.env.PAY_BANK_NAME ?? "").trim();
  const accountName = (process.env.PAY_ACCOUNT_NAME ?? "").trim();
  if (![10, 13, 15].includes(promptPayId.length) || !accountNo || !bankName || !accountName) return null;
  return { promptPayId, bankName, accountNo, accountName };
}
