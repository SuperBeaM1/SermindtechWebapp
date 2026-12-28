import "server-only";
import { createClient } from "@supabase/supabase-js";
import { dbFetch } from "./db-fetch";
import type { TechnicianProfile } from "./technician";

export type Role = "customer" | "technician";

export type User = {
  id: string;
  phone: string;
  firstName: string;
  lastName: string;
  role: Role;
  technician?: TechnicianProfile;
  /** Set when an admin approved the technician's ID document. */
  verifiedAt?: string | null;
  bannedAt?: string | null;
  closedAt?: string | null;
  email?: string | null;
  /** Set once the user entered a code sent to `email`. */
  emailVerifiedAt?: string | null;
  /** Whether a password is set (the hash itself never leaves db.ts). */
  hasPassword?: boolean;
  /** When LINE notifications were linked (the LINE user id itself stays in db.ts). */
  lineLinkedAt?: string | null;
  /** Notification kinds kept off LINE (web notifications are always saved). */
  lineMute?: string[];
  createdAt: string;
};

export type OtpRecord = {
  phone: string;
  purpose: "register" | "login" | "verify_email" | "reset_password" | "line_link";
  codeHash: string;
  expiresAt: number;
  attempts: number;
  sentAt: number;
  // Sign-up data for "register"; for "verify_email" only `email` is set.
  pending?: Pick<User, "firstName" | "lastName" | "role" | "technician"> & {
    termsVersion?: string;
    email?: string;
    phone?: string;
    passwordHash?: string;
    /** "line_link": the account the code links. */
    userId?: string;
  };
};

const BUCKET = "certificates";

// Server-only client with the secret key (bypasses RLS). Never import this from client code.
export const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: dbFetch },
});

export class DuplicatePhoneError extends Error {}
export class DuplicateEmailError extends Error {}

function must<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}

type UserRow = {
  id: string;
  phone: string | null;
  first_name: string;
  last_name: string;
  role: Role;
  banned_at?: string | null;
  closed_at?: string | null;
  email?: string | null;
  email_verified_at?: string | null;
  password_hash?: string | null;
  failed_logins?: number;
  locked_until?: string | null;
  line_user_id?: string | null;
  line_linked_at?: string | null;
  line_mute?: string[] | null;
  created_at: string;
};

const toUser = (r: UserRow): User => ({
  id: r.id,
  phone: r.phone ?? "",
  firstName: r.first_name,
  lastName: r.last_name,
  role: r.role,
  bannedAt: r.banned_at ?? null,
  closedAt: r.closed_at ?? null,
  email: r.email ?? null,
  emailVerifiedAt: r.email_verified_at ?? null,
  hasPassword: !!r.password_hash,
  lineLinkedAt: r.line_user_id ? (r.line_linked_at ?? null) : null,
  lineMute: r.line_mute ?? [],
  createdAt: r.created_at,
});

export async function findUserByPhone(phone: string) {
  const row = must(await supabase.from("app_users").select("*").eq("phone", phone).maybeSingle<UserRow>());
  return row ? toUser(row) : undefined;
}

/** Password and lockout state for a login attempt. */
export async function getLoginState(phone: string) {
  const row = must(await supabase.from("app_users").select("*").eq("phone", phone).maybeSingle<UserRow>());
  if (!row) return undefined;
  return {
    user: toUser(row),
    passwordHash: row.password_hash ?? null,
    failedLogins: row.failed_logins ?? 0,
    lockedUntil: row.locked_until ? Date.parse(row.locked_until) : 0,
  };
}

export async function getPasswordHash(userId: string) {
  const row = must(await supabase.from("app_users").select("password_hash").eq("id", userId).maybeSingle<{ password_hash: string | null }>());
  return row?.password_hash ?? null;
}

export async function recordLoginFailure(userId: string, failedLogins: number, lockedUntil: number | null) {
  must(
    await supabase
      .from("app_users")
      .update({ failed_logins: failedLogins, locked_until: lockedUntil ? new Date(lockedUntil).toISOString() : null })
      .eq("id", userId),
  );
}

export async function resetLoginFailures(userId: string) {
  must(await supabase.from("app_users").update({ failed_logins: 0, locked_until: null }).eq("id", userId));
}

/** Sets a new password hash and clears any lockout. */
export async function setPasswordHash(userId: string, hash: string) {
  must(await supabase.from("app_users").update({ password_hash: hash, failed_logins: 0, locked_until: null }).eq("id", userId));
}

/** Only a verified email identifies a user. */
export async function findUserByEmail(email: string) {
  const row = must(
    await supabase.from("app_users").select("*").eq("email", email).not("email_verified_at", "is", null).maybeSingle<UserRow>(),
  );
  return row ? toUser(row) : undefined;
}

export async function setVerifiedEmail(userId: string, email: string) {
  const { error } = await supabase
    .from("app_users")
    .update({ email, email_verified_at: new Date().toISOString() })
    .eq("id", userId);
  if (error?.code === "23505") throw new DuplicateEmailError();
  if (error) throw new Error(`Supabase: ${error.message}`);
}

export async function findUserById(id: string) {
  const row = must(
    await supabase
      .from("app_users")
      .select("*, technician_profiles(*), certificates(name, issuer, year, created_at, uploads(id, name))")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!row) return undefined;
  const user = toUser(row as UserRow);
  const tp = row.technician_profiles;
  if (tp) {
    user.verifiedAt = tp.verified_at ?? null;
    const certs = [...(row.certificates ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
    user.technician = {
      birthDate: tp.birth_date,
      educationLevel: tp.education_level,
      educationStatus: tp.education_status,
      institution: tp.institution,
      major: tp.major,
      skills: tp.skills,
      experienceYears: String(tp.experience_years),
      serviceArea: tp.service_area,
      bio: tp.bio,
      certificates: certs.map((c) => ({
        name: c.name,
        issuer: c.issuer ?? "",
        year: c.year ?? "",
        ...(c.uploads ? { fileId: c.uploads.id, fileName: c.uploads.name } : {}),
      })),
    };
  }
  return user;
}

/** Creates the user, technician profile and certificates in one transaction. */
export async function createUser(data: Pick<User, "phone" | "firstName" | "lastName" | "role" | "technician">) {
  const { data: id, error } = await supabase.rpc("register_user", {
    p_phone: data.phone,
    p_first_name: data.firstName,
    p_last_name: data.lastName,
    p_role: data.role,
    p_technician: data.technician ?? null,
  });
  if (error?.code === "23505") throw new DuplicatePhoneError();
  if (error) throw new Error(`Supabase: ${error.message}`);
  return (await findUserById(id as string))!;
}

type OtpRow = {
  phone: string;
  purpose: OtpRecord["purpose"];
  code_hash: string;
  expires_at: string;
  attempts: number;
  sent_at: string;
  pending: OtpRecord["pending"] | null;
};

export async function getOtp(phone: string): Promise<OtpRecord | undefined> {
  const r = must(await supabase.from("otp_codes").select("*").eq("phone", phone).maybeSingle<OtpRow>());
  if (!r) return undefined;
  return {
    phone: r.phone,
    purpose: r.purpose,
    codeHash: r.code_hash,
    expiresAt: Date.parse(r.expires_at),
    attempts: r.attempts,
    sentAt: Date.parse(r.sent_at),
    pending: r.pending ?? undefined,
  };
}

export async function saveOtp(o: OtpRecord) {
  must(
    await supabase.from("otp_codes").upsert({
      phone: o.phone,
      purpose: o.purpose,
      code_hash: o.codeHash,
      expires_at: new Date(o.expiresAt).toISOString(),
      attempts: o.attempts,
      sent_at: new Date(o.sentAt).toISOString(),
      pending: o.pending ?? null,
    }),
  );
}

export async function deleteOtp(phone: string) {
  must(await supabase.from("otp_codes").delete().eq("phone", phone));
}

/** Links a LINE user id to an account. Any other account using that LINE id is unlinked first. */
export async function setLineUserId(userId: string, lineUserId: string) {
  must(await supabase.from("app_users").update({ line_user_id: null, line_linked_at: null }).eq("line_user_id", lineUserId).neq("id", userId));
  must(await supabase.from("app_users").update({ line_user_id: lineUserId, line_linked_at: new Date().toISOString() }).eq("id", userId));
}

export async function clearLineUserId(by: { userId: string } | { lineUserId: string }) {
  const q = supabase.from("app_users").update({ line_user_id: null, line_linked_at: null });
  must(await ("userId" in by ? q.eq("id", by.userId) : q.eq("line_user_id", by.lineUserId)));
}

/** Where to push a LINE notification: null when not linked or the account is closed/banned. */
export async function getLineTarget(userId: string) {
  const r = must(
    await supabase.from("app_users").select("line_user_id, line_mute, closed_at, banned_at").eq("id", userId).maybeSingle<UserRow>(),
  );
  return r?.line_user_id && !r.closed_at && !r.banned_at ? { to: r.line_user_id, mute: r.line_mute ?? [] } : null;
}

/** Saves which notification kinds stay off LINE. */
export async function setLineMute(userId: string, mute: string[]) {
  must(await supabase.from("app_users").update({ line_mute: mute }).eq("id", userId));
}

/** Stores a sign-up file in the private bucket. It stays unclaimed until registration. */
export async function storeUpload(file: File, ext: string) {
  const id = crypto.randomUUID();
  const storagePath = `pending/${id}${ext}`;
  const up = await supabase.storage.from(BUCKET).upload(storagePath, file, { contentType: file.type });
  if (up.error) throw new Error(`Supabase storage: ${up.error.message}`);
  const name = file.name.slice(0, 120) || "certificate";
  must(
    await supabase.from("uploads").insert({
      id,
      name,
      content_type: file.type,
      size_bytes: file.size,
      storage_path: storagePath,
    }),
  );
  return { id, name };
}

export async function getUnclaimedUploads(ids: string[]) {
  if (!ids.length) return [];
  return must(await supabase.from("uploads").select("id, name").in("id", ids).is("owner_id", null)) ?? [];
}

/** Replaces a technician's profile fields and certificate list in one transaction. */
export async function updateTechnicianProfile(userId: string, profile: TechnicianProfile) {
  const { error } = await supabase.rpc("update_technician_profile", { p_user_id: userId, p_technician: profile });
  if (error) throw new Error(`Supabase: ${error.message}`);
}

export async function recordTermsAcceptance(userId: string, version: string) {
  must(
    await supabase
      .from("app_users")
      .update({ terms_accepted_at: new Date().toISOString(), terms_version: version })
      .eq("id", userId),
  );
}

/** Moves the account to a new login phone. Throws DuplicatePhoneError when another account has it. */
export async function updateAccountPhone(userId: string, phone: string) {
  const { error } = await supabase.from("app_users").update({ phone }).eq("id", userId);
  if (error?.code === "23505") throw new DuplicatePhoneError();
  if (error) throw new Error(`Supabase: ${error.message}`);
}

export async function updateAccountName(userId: string, firstName: string, lastName: string) {
  must(await supabase.from("app_users").update({ first_name: firstName, last_name: lastName }).eq("id", userId));
}
