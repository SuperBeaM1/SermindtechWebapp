# Real payments (PromptPay QR + slip verification) — design

Status: approved by Beam 2026-12-10.

## Intent
Customers pay the accepted offer price into the platform's Krungthai account. Today `pay_for_job` marks the payment `held` with no real money. Withdrawals to technicians stay manual (admin transfers, marks paid).

## Goals
- Customer sees a PromptPay QR for the exact amount plus bank details, transfers, uploads the slip.
- Slip auto-verified through a slip-verification API (EasySlip v2); on success the existing `pay_for_job` RPC runs (status `held`, technician notified).
- Slip that cannot be auto-verified (provider down/quota/not found) goes to an admin review queue.

## Non-goals
- Payment gateway / card payments, automatic refunds, automatic technician payouts.

## Anti-goals
- Real money must never be marked received without a verified slip or an admin decision.
- One slip must never pay two jobs (`trans_ref` unique among non-rejected rows).

## Constraints
- Bank/PromptPay details and the provider key live in env vars, not in code: `PAYMENT_MODE` (`simulated` default | `live`), `PROMPTPAY_ID`, `PAY_BANK_NAME`, `PAY_ACCOUNT_NO`, `PAY_ACCOUNT_NAME`, `EASYSLIP_API_KEY`.
- Beam runs SQL migrations in the Supabase SQL Editor.
- Holding customer money may need legal review (Payment Systems Act); terms text needs lawyer review.

## Approaches considered
1. PromptPay QR + slip verification API (chosen): works without gateway onboarding, small per-slip cost.
2. Payment gateway (Opn/Omise, 2C2P): automatic via webhook but needs business onboarding.
3. Manual transfer + admin confirm: simplest, slow.

## Design
- `payment_slips` table: job, customer, amount, `trans_ref` (partial unique), status `verified|pending_review|rejected`, `storage_path` (slip image in the private `certificates` bucket), note, paid_at.
- `lib/promptpay.ts`: EMVCo PromptPay payload + CRC16; QR rendered server-side as SVG.
- `lib/slip.ts`: EasySlip adapter -> normalized result; our own checks: amount equals price, receiver account/proxy matches env (masked-digit comparison), slip date between job creation and now, `trans_ref` unused.
- `POST /api/jobs/[id]/slip` (customer, multipart): rate-limited; stores image; verifies; verified -> `pay_for_job`; unverifiable -> `pending_review`; definite mismatch -> rejected with a reason the customer sees.
- Admin tab "สลิป": pending slips with signed image URL, approve (runs `pay_for_job`) / reject with note.
- `PAYMENT_MODE=simulated` keeps today's behaviour and texts; `live` shows the QR panel and live texts.
