import "server-only";

/** Real email sending is on when a Resend API key is set. */
export const EMAIL_LIVE = !!process.env.RESEND_API_KEY;
/**
 * Without real email, codes may be shown on screen only in development or when EMAIL_TEST_MODE=1.
 * A deployed site must never do that: anyone could reset any account's password, admins included.
 */
export const SHOW_CODES =
  !EMAIL_LIVE && (process.env.NODE_ENV !== "production" || process.env.EMAIL_TEST_MODE === "1");
/** Neither real email nor test mode: flows that need an email code are switched off. */
export const EMAIL_OFF = !EMAIL_LIVE && !SHOW_CODES;
const FROM = process.env.EMAIL_FROM || "SermindTech <onboarding@resend.dev>";

export async function sendEmail(to: string, subject: string, text: string, html: string) {
  if (!EMAIL_LIVE) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, text, html }),
  });
  if (!res.ok) throw new Error(`Email send failed: ${res.status} ${await res.text().catch(() => "")}`);
  return true;
}

/** Sends a code email. Returns false (and logs) if the provider refused it, instead of throwing. */
export async function sendOtpEmail(to: string, code: string, why: "verify" | "reset") {
  const action = why === "reset" ? "ตั้งรหัสผ่านใหม่ของบัญชี SermindTech" : "ยืนยันอีเมลของบัญชี SermindTech";
  const subject = `รหัส ${code} สำหรับ${action}`;
  const text = `รหัส OTP ของคุณคือ ${code}\nใช้สำหรับ${action} รหัสหมดอายุใน 5 นาที\nถ้าคุณไม่ได้ขอรหัสนี้ ไม่ต้องทำอะไร`;
  const html = `<div style="font-family:Tahoma,sans-serif;font-size:16px;color:#1a1f36">
<p>รหัส OTP สำหรับ${action}</p>
<p style="font-size:32px;font-weight:700;letter-spacing:8px;margin:16px 0">${code}</p>
<p style="color:#5b6178">รหัสหมดอายุใน 5 นาที ถ้าคุณไม่ได้ขอรหัสนี้ ไม่ต้องทำอะไร</p></div>`;
  try {
    await sendEmail(to, subject, text, html);
    return true;
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return false;
  }
}

export const SEND_FAILED = "ส่งอีเมลไม่สำเร็จ กรุณาตรวจสอบอีเมลแล้วลองใหม่ หรือติดต่อผู้ดูแลระบบ";
