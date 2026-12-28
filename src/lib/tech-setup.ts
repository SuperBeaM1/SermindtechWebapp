import "server-only";
import { createUser, getUnclaimedUploads, saveOtp } from "./db";
import { generateOtp, hashOtp } from "./auth";
import { sanitizeProfile, validateProfile, type ProfileErrors } from "./technician";
import { validateName } from "./platform-shared";

/** How long a first-login code from the admin stays valid. */
export const SETUP_CODE_TTL_MS = 7 * 24 * 3600_000;

/** OTP key for a technician's first password; separate from "reset:" so forgot-password can't use it. */
export const setupKey = (userId: string) => `setup:${userId}`;

/** Makes a new 6-digit first-login code for `userId`; an older code stops working. */
export async function issueSetupCode(userId: string) {
  const key = setupKey(userId);
  const code = generateOtp();
  const expiresAt = Date.now() + SETUP_CODE_TTL_MS;
  await saveOtp({ phone: key, purpose: "reset_password", codeHash: hashOtp(key, code), expiresAt, attempts: 0, sentAt: Date.now() });
  return { code, expiresAt };
}

export type NewTechnicianInput = { phone: string; firstName: unknown; lastName: unknown; technician: unknown };

/**
 * Admin adds a technician who applied by phone or LINE. The account has no password and is not verified:
 * the technician sets a password with the setup code, then sends photo, pin and ID through the usual form.
 */
export async function createManualTechnician(input: NewTechnicianInput) {
  const nameErrors = validateName(input.firstName, input.lastName);
  if (Object.keys(nameErrors).length) return { errors: nameErrors as Record<string, string> } as const;
  const profile = sanitizeProfile(input.technician);
  const profileErrors: ProfileErrors = validateProfile(profile);
  if (Object.keys(profileErrors).length) return { errors: profileErrors as Record<string, string> } as const;
  // Keep only certificate files that exist and are still unclaimed (same rule as sign-up).
  const ids = profile.certificates.flatMap((c) => (c.fileId ? [c.fileId] : []));
  const uploads = new Map((await getUnclaimedUploads(ids)).map((u) => [u.id, u]));
  profile.certificates = profile.certificates.map(({ fileId, ...c }) => {
    const u = fileId ? uploads.get(fileId) : undefined;
    return u ? { ...c, fileId: u.id, fileName: u.name } : c;
  });
  const user = await createUser({
    phone: input.phone,
    firstName: String(input.firstName).trim(),
    lastName: String(input.lastName).trim(),
    role: "technician",
    technician: profile,
  });
  return { user, ...(await issueSetupCode(user.id)) } as const;
}
