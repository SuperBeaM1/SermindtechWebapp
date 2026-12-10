import "server-only";
import QRCode from "qrcode";

const tlv = (id: string, value: string) => id + String(value.length).padStart(2, "0") + value;

/** CRC-16/CCITT-FALSE, the checksum EMVCo QR codes end with. */
export function crc16(text: string) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** PromptPay (Thai QR) payload for a mobile number (10 digits), national/tax ID (13) or e-wallet ID (15). */
export function promptPayPayload(id: string, amount: number) {
  const digits = id.replace(/\D/g, "");
  let target: string;
  if (digits.length === 10) target = tlv("01", "0066" + digits.slice(1));
  else if (digits.length === 13) target = tlv("02", digits);
  else if (digits.length === 15) target = tlv("03", digits);
  else throw new Error("Invalid PromptPay ID");
  const body =
    tlv("00", "01") +
    tlv("01", "12") + // dynamic QR: amount is fixed
    tlv("29", tlv("00", "A000000677010111") + target) +
    tlv("53", "764") +
    tlv("54", amount.toFixed(2)) +
    tlv("58", "TH") +
    "6304";
  return body + crc16(body);
}

/** Inline SVG for the QR code (no external request, nothing stored). */
export async function promptPayQrSvg(id: string, amount: number) {
  return QRCode.toString(promptPayPayload(id, amount), { type: "svg", margin: 1, errorCorrectionLevel: "M" });
}
