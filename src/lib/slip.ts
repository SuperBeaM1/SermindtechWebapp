import "server-only";
import type { PayInfo } from "./payment-config";

/** What we need from a bank slip, whichever verification service read it. */
export type SlipData = {
  transRef: string;
  amount: number; // baht
  paidAt: Date;
  receiverAccounts: string[]; // masked or full digits as printed on the slip
  receiverNames: string[];
};

export type VerifyOutcome =
  | { kind: "ok"; slip: SlipData }
  | { kind: "unreadable"; note: string } // the customer should upload a clearer image
  | { kind: "unknown"; note: string } // service could not confirm it: a human should look
  | { kind: "unavailable"; note: string }; // service down, over quota or not configured

type EasySlipBody = {
  success?: boolean;
  data?: {
    rawSlip?: {
      transRef?: string;
      date?: string;
      amount?: { amount?: number };
      receiver?: {
        account?: {
          name?: { th?: string; en?: string };
          bank?: { account?: string };
          proxy?: { account?: string };
        };
      };
    };
  };
  error?: { code?: string; message?: string };
};

/** Reads a slip image with EasySlip v2 (https://document.easyslip.com/en/v2/verify/bank). */
export async function verifySlipImage(file: File): Promise<VerifyOutcome> {
  const key = process.env.EASYSLIP_API_KEY;
  if (!key) return { kind: "unavailable", note: "รอแอดมินตรวจสลิป (ไม่ได้เปิดการตรวจอัตโนมัติ)" };
  const form = new FormData();
  form.append("image", file);
  let res: Response;
  try {
    res = await fetch("https://api.easyslip.com/v2/verify/bank", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    return { kind: "unavailable", note: "บริการตรวจสลิปไม่ตอบสนอง" };
  }
  const body = (await res.json().catch(() => null)) as EasySlipBody | null;
  if (res.status === 400) return { kind: "unreadable", note: "อ่านสลิปไม่ได้ ไม่พบ QR บนสลิป" };
  if (res.status === 404) return { kind: "unknown", note: "บริการตรวจสลิปไม่พบสลิปนี้ในระบบธนาคาร" };
  if (!res.ok || !body?.success) return { kind: "unavailable", note: `บริการตรวจสลิปผิดพลาด (${body?.error?.code ?? res.status})` };
  const raw = body.data?.rawSlip;
  const amount = raw?.amount?.amount;
  const paidAt = raw?.date ? new Date(raw.date) : null;
  if (!raw?.transRef || typeof amount !== "number" || !paidAt || Number.isNaN(paidAt.getTime()))
    return { kind: "unknown", note: "ข้อมูลสลิปไม่ครบ" };
  const acc = raw.receiver?.account;
  return {
    kind: "ok",
    slip: {
      transRef: raw.transRef,
      amount,
      paidAt,
      receiverAccounts: [acc?.bank?.account, acc?.proxy?.account].filter((x): x is string => !!x),
      receiverNames: [acc?.name?.th, acc?.name?.en].filter((x): x is string => !!x),
    },
  };
}

/** Slips print masked numbers (e.g. "xxx-x-x5729-x"): every visible digit must equal ours. */
export function maskedMatches(masked: string, full: string) {
  const m = masked.replace(/[^0-9xX*]/g, "");
  const f = full.replace(/\D/g, "");
  if (!f) return false;
  // PromptPay phone numbers appear as 0812345678 on slips but 0066812345678 in the QR payload.
  const candidates = [f, f.startsWith("0066") ? "0" + f.slice(4) : f];
  return candidates.some((c) => {
    if (m.length !== c.length) return false;
    let visible = 0;
    for (let i = 0; i < m.length; i++) {
      if (/\d/.test(m[i])) {
        visible++;
        if (m[i] !== c[i]) return false;
      }
    }
    return visible >= 3;
  });
}

const MAX_SLIP_AGE_MS = 72 * 3600_000;
const CLOCK_SKEW_MS = 10 * 60_000;

/** A Thai reason the slip does not pay this job, or null when every check passes. */
export function slipProblem(slip: SlipData, expected: { amount: number; jobCreatedAt: Date }, info: PayInfo, now = new Date()) {
  if (Math.round(slip.amount * 100) !== expected.amount * 100) return "ยอดในสลิปไม่ตรงกับยอดที่ต้องชำระ";
  const toUs = slip.receiverAccounts.some((a) => maskedMatches(a, info.accountNo) || maskedMatches(a, info.promptPayId));
  if (!toUs) return "ผู้รับเงินในสลิปไม่ใช่บัญชีของ SermindTech";
  if (slip.paidAt.getTime() > now.getTime() + CLOCK_SKEW_MS) return "เวลาโอนในสลิปไม่ถูกต้อง";
  if (now.getTime() - slip.paidAt.getTime() > MAX_SLIP_AGE_MS) return "สลิปนี้เก่าเกินไป (เกิน 72 ชั่วโมง)";
  if (slip.paidAt.getTime() < expected.jobCreatedAt.getTime() - CLOCK_SKEW_MS) return "สลิปนี้โอนก่อนมีงานนี้";
  return null;
}
