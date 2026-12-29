import "server-only";
import { supabase } from "./db";
import { isAdmin } from "./auth";
import { adminThreadOpen } from "./dispatch";
import { cancelAssignedJob, notify, tellAdmins } from "./platform";
import { DISPATCH_MODE, MAX_HANDOVER_PHOTOS, type Handover, type JobInput, type JobMode, type JobStatus } from "./jobs";

const PHOTO_BUCKET = "job-photos";

export type Job = {
  id: string;
  customerId: string;
  mode: JobMode;
  category: string;
  title: string;
  description: string;
  area: string;
  addressDetail: string;
  lat: number | null;
  lng: number | null;
  budgetMin: number;
  budgetMax: number;
  neededBy: string | null;
  handover: Handover;
  status: JobStatus;
  assignedTechnicianId: string | null;
  createdAt: string;
  declineReason: string | null;
  contactPref: "chat" | "call" | null;
};

export type Offer = {
  id: string;
  price: number;
  travelFee: number;
  partsTotal: number;
  message: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  technician: {
    id: string;
    name: string;
    phone: string;
    skills: string[];
    experienceYears: number | null;
    educationLevel: string | null;
    certCount: number;
    rating: Rating;
    verified: boolean;
  };
};

export type Rating = { avg: number; count: number };

export type Review = { rating: number; comment: string; createdAt: string };

type JobRow = {
  id: string;
  customer_id: string;
  mode: JobMode;
  category: string;
  title: string;
  description: string;
  area: string;
  address_detail: string;
  lat: number | null;
  lng: number | null;
  budget_min: number;
  budget_max: number;
  needed_by: string | null;
  handover?: Handover | null;
  status: JobStatus;
  assigned_technician_id: string | null;
  created_at: string;
  decline_reason?: string | null;
  contact_pref?: "chat" | "call" | null;
};

const toJob = (r: JobRow): Job => ({
  id: r.id,
  customerId: r.customer_id,
  mode: r.mode,
  category: r.category,
  title: r.title,
  description: r.description,
  area: r.area,
  addressDetail: r.address_detail,
  lat: r.lat,
  lng: r.lng,
  budgetMin: r.budget_min,
  budgetMax: r.budget_max,
  neededBy: r.needed_by,
  handover: r.handover ?? "onsite",
  status: r.status,
  assignedTechnicianId: r.assigned_technician_id,
  createdAt: r.created_at,
  declineReason: r.decline_reason ?? null,
  contactPref: r.contact_pref ?? null,
});

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) throw Object.assign(new Error(`Supabase: ${res.error.message}`), { code: res.error.code });
  return res.data;
}

const PHOTO_EXT: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

/** `catalog` is the standard-price row the customer picked, copied so later price edits do not change this job. */
export async function createJob(customerId: string, j: JobInput, photos: File[], catalog: { id: string; name: string; price: number } | null = null) {
  const row = check(
    await supabase
      .from("jobs")
      .insert({
        customer_id: customerId,
        mode: j.mode,
        category: j.category,
        title: j.title.trim(),
        description: j.description.trim(),
        area: j.area.trim(),
        address_detail: j.addressDetail.trim(),
        lat: j.lat,
        lng: j.lng,
        budget_min: DISPATCH_MODE ? 0 : Number(j.budgetMin),
        budget_max: DISPATCH_MODE ? 0 : Number(j.budgetMax),
        ...(DISPATCH_MODE ? { contact_pref: j.contactPref, call_time: j.callTime.trim() } : {}),
        needed_by: j.mode === "project" && j.neededBy ? j.neededBy : null,
        ...(catalog ? { catalog_service_id: catalog.id, catalog_name: catalog.name, catalog_price: catalog.price } : {}),
        // Only sent when chosen, so job posting keeps working until the handover migration has been run.
        ...(j.handover !== "onsite" ? { handover: j.handover } : {}),
      })
      .select("id")
      .single(),
  )!;

  const uploaded: string[] = [];
  try {
    for (const f of photos) {
      const path = `${row.id}/${crypto.randomUUID()}${PHOTO_EXT[f.type]}`;
      const up = await supabase.storage.from(PHOTO_BUCKET).upload(path, f, { contentType: f.type });
      if (up.error) throw new Error(`Supabase storage: ${up.error.message}`);
      uploaded.push(path);
    }
    if (uploaded.length)
      check(await supabase.from("job_photos").insert(uploaded.map((p) => ({ job_id: row.id, storage_path: p }))));
  } catch (e) {
    // Roll back so a half-created job never shows up.
    if (uploaded.length) await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
    await supabase.from("jobs").delete().eq("id", row.id);
    throw e;
  }
  if (DISPATCH_MODE) await tellAdmins("มีคำขอซ่อมใหม่", `${j.category} · ${j.area.trim()}`, "/admin?tab=requests");
  return row.id as string;
}

export type JobListItem = Job & { offerCount: number; myOffer?: { price: number; status: Offer["status"] } };

export async function listCustomerJobs(customerId: string): Promise<JobListItem[]> {
  const rows = check(
    await supabase
      .from("jobs")
      .select("*, job_offers(count)")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false }),
  );
  return (rows ?? []).map((r) => ({ ...toJob(r as JobRow), offerCount: r.job_offers?.[0]?.count ?? 0 }));
}

/** Open jobs for the technician board, plus this technician's own offer on each. */
export async function listOpenJobs(technicianId: string, showAll: boolean): Promise<JobListItem[]> {
  // One database function does the skill filter, the offer counts and the technician's own offer.
  const res = await supabase.rpc("open_jobs_for_technician", { p_technician_id: technicianId, p_all: showAll });
  if (!res.error) {
    return ((res.data ?? []) as (JobRow & { offer_count: number; my_price: number | null; my_status: string | null })[]).map((r) => ({
      ...toJob(r),
      offerCount: Number(r.offer_count) || 0,
      ...(r.my_price !== null ? { myOffer: { price: r.my_price, status: r.my_status as Offer["status"] } } : {}),
    }));
  }
  // Function not created yet (supabase/migrations/20261211100000_*.sql): use the plain queries.
  if (res.error.code !== "PGRST202" && res.error.code !== "42883") check(res);
  return listOpenJobsPlain(technicianId, showAll);
}

async function listOpenJobsPlain(technicianId: string, showAll: boolean): Promise<JobListItem[]> {
  let categories: string[] | undefined;
  if (!showAll) {
    const p = check(await supabase.from("technician_profiles").select("skills").eq("user_id", technicianId).maybeSingle());
    categories = p?.skills?.length ? p.skills : undefined;
  }
  // The technician's own offers come back in the same request ("mine" is filtered to them), not in a second one.
  let q = supabase
    .from("jobs")
    .select("*, job_offers(count), mine:job_offers(price, status)")
    .eq("status", "open")
    .eq("mine.technician_id", technicianId)
    .order("mode", { ascending: true }) // 'express' sorts before 'project'
    .order("created_at", { ascending: false })
    .limit(100);
  if (categories?.length) q = q.in("category", categories);
  const rows = check(await q) ?? [];
  return rows.map((r) => {
    const o = (r.mine as { price: number; status: string }[] | null)?.[0];
    return {
      ...toJob(r as JobRow),
      offerCount: r.job_offers?.[0]?.count ?? 0,
      ...(o ? { myOffer: { price: o.price, status: o.status as Offer["status"] } } : {}),
    };
  });
}

/** Jobs a technician has offered on (any status). */
export async function listTechnicianOffers(technicianId: string) {
  const rows = check(
    await supabase
      .from("job_offers")
      .select("price, status, created_at, quoted_by, tech_accepted_at, jobs(*)")
      .eq("technician_id", technicianId)
      .order("created_at", { ascending: false }),
  );
  return (rows ?? []).flatMap((r) =>
    r.jobs ? [{ price: r.price, status: r.status as Offer["status"], awaitingMe: !!r.quoted_by && !r.tech_accepted_at && r.status === "pending", job: toJob(r.jobs as unknown as JobRow) }] : [],
  );
}

export const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function getJob(id: string) {
  if (!isId(id)) return null;
  const r = check(
    await supabase
      .from("jobs")
      .select("*, customer:app_users!jobs_customer_id_fkey(first_name, last_name, phone), job_photos(storage_path, created_at)")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!r) return null;
  const paths = [...(r.job_photos ?? [])]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((p) => p.storage_path);
  const signed = paths.length
    ? ((await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600)).data ?? [])
    : [];
  const c = r.customer as unknown as { first_name: string; last_name: string; phone: string };
  return {
    job: toJob(r as JobRow),
    customer: { firstName: c.first_name, lastName: c.last_name, phone: c.phone },
    photos: signed.flatMap((s) => (s.signedUrl ? [s.signedUrl] : [])),
  };
}

export async function listOffers(jobId: string): Promise<Offer[]> {
  const rows = check(
    await supabase
      .from("job_offers")
      .select(
        "id, price, travel_fee, parts_total, message, status, created_at, tech:app_users!job_offers_technician_id_fkey(id, first_name, last_name, phone, technician_profiles(skills, experience_years, education_level, verified_at), certificates(count))",
      )
      .eq("job_id", jobId)
      .order("price", { ascending: true }),
  );
  const list = rows ?? [];
  const ratings = await getRatings(list.map((o) => (o.tech as unknown as { id: string }).id));
  return list.map((o) => {
    const t = o.tech as unknown as {
      id: string;
      first_name: string;
      last_name: string;
      phone: string;
      technician_profiles: { skills: string[]; experience_years: number; education_level: string; verified_at: string | null } | null;
      certificates: { count: number }[];
    };
    return {
      id: o.id,
      price: o.price,
      travelFee: o.travel_fee ?? 0,
      partsTotal: o.parts_total ?? 0,
      message: o.message,
      status: o.status as Offer["status"],
      createdAt: o.created_at,
      technician: {
        id: t.id,
        name: `${t.first_name} ${t.last_name}`,
        phone: t.phone,
        skills: t.technician_profiles?.skills ?? [],
        experienceYears: t.technician_profiles?.experience_years ?? null,
        educationLevel: t.technician_profiles?.education_level ?? null,
        certCount: t.certificates?.[0]?.count ?? 0,
        rating: ratings.get(t.id) ?? { avg: 0, count: 0 },
        verified: !!t.technician_profiles?.verified_at,
      },
    };
  });
}

export async function getMyOffer(jobId: string, technicianId: string) {
  return check(
    await supabase
      .from("job_offers")
      .select("price, travel_fee, parts_total, message, status, quoted_by, tech_accepted_at")
      .eq("job_id", jobId)
      .eq("technician_id", technicianId)
      .maybeSingle(),
  );
}

export class OfferError extends Error {}

export async function createOffer(jobId: string, technicianId: string, price: number, message: string) {
  if (!isId(jobId)) throw new OfferError("ไม่พบงานนี้");
  const job = check(await supabase.from("jobs").select("status, customer_id, title").eq("id", jobId).maybeSingle());
  if (!job) throw new OfferError("ไม่พบงานนี้");
  if (job.status !== "open") throw new OfferError("งานนี้ปิดรับข้อเสนอแล้ว");
  const res = await supabase
    .from("job_offers")
    .insert({ job_id: jobId, technician_id: technicianId, price, message: message.trim() });
  if (res.error?.code === "23505") throw new OfferError("คุณเสนอราคางานนี้ไปแล้ว");
  check(res);
  await notify(job.customer_id, "มีช่างเสนอราคาใหม่", `${job.title} · ${price.toLocaleString("th-TH")} บาท`, `/jobs/${jobId}`);
}

/** Technician changes their own pending offer while the job is still open. */
export async function updateOffer(jobId: string, technicianId: string, price: number, message: string) {
  if (!isId(jobId)) throw new OfferError("ไม่พบงานนี้");
  const job = check(await supabase.from("jobs").select("status").eq("id", jobId).maybeSingle());
  if (!job || job.status !== "open") throw new OfferError("งานนี้ปิดรับข้อเสนอแล้ว");
  const rows = check(
    await supabase
      .from("job_offers")
      .update({ price, message: message.trim() })
      .eq("job_id", jobId)
      .eq("technician_id", technicianId)
      .eq("status", "pending")
      .select("id"),
  );
  if (!rows?.length) throw new OfferError("ไม่พบข้อเสนอที่แก้ไขได้");
}

/** Technician withdraws their own pending offer while the job is still open. */
export async function withdrawOffer(jobId: string, technicianId: string) {
  if (!isId(jobId)) throw new OfferError("ไม่พบงานนี้");
  const job = check(await supabase.from("jobs").select("status").eq("id", jobId).maybeSingle());
  if (!job || job.status !== "open") throw new OfferError("งานนี้ปิดรับข้อเสนอแล้ว");
  const rows = check(
    await supabase
      .from("job_offers")
      .delete()
      .eq("job_id", jobId)
      .eq("technician_id", technicianId)
      .eq("status", "pending")
      .select("id"),
  );
  if (!rows?.length) throw new OfferError("ไม่พบข้อเสนอที่ถอนได้");
}

export async function acceptOffer(offerId: string, customerId: string) {
  if (!isId(offerId)) return false;
  const { data, error } = await supabase.rpc("accept_offer", { p_offer_id: offerId, p_customer_id: customerId });
  if (error) throw new Error(`Supabase: ${error.message}`);
  if (data !== true) return false;
  const offer = check(await supabase.from("job_offers").select("job_id, jobs(title)").eq("id", offerId).maybeSingle());
  if (offer) {
    const title = (offer.jobs as unknown as { title: string } | null)?.title ?? "";
    const all = check(await supabase.from("job_offers").select("technician_id, status").eq("job_id", offer.job_id)) ?? [];
    // Dispatch mode: earlier admin quotes were already withdrawn (and their technicians told), so only the chosen one hears now.
    if (DISPATCH_MODE) await tellAdmins("ลูกค้ายืนยันราคาแล้ว", title, "/admin?tab=requests");
    await Promise.all(
      all.filter((o) => !DISPATCH_MODE || o.status === "accepted").map((o) =>
        o.status === "accepted"
          ? notify(o.technician_id, "คุณได้รับเลือกให้ทำงาน", `${title} · รอลูกค้าชำระเงินเข้าระบบ`, `/jobs/${offer.job_id}`)
          : notify(o.technician_id, "ลูกค้าเลือกช่างคนอื่นแล้ว", title, `/jobs/${offer.job_id}`),
      ),
    );
  }
  return true;
}

/** Customer moves their own job: open -> cancelled, assigned -> completed. */
export async function updateJobStatus(jobId: string, customerId: string, to: "cancelled" | "completed") {
  if (!isId(jobId)) return false;
  if (to === "completed") {
    const { data, error } = await supabase.rpc("complete_job", { p_job_id: jobId, p_customer_id: customerId });
    if (error) throw new Error(`Supabase: ${error.message}`);
    if (data !== true) return false;
    const job = check(await supabase.from("jobs").select("title, assigned_technician_id").eq("id", jobId).maybeSingle());
    if (job?.assigned_technician_id)
      await notify(job.assigned_technician_id, "งานเสร็จแล้ว เงินเข้ากระเป๋า", job.title, "/wallet", { kind: "payments" });
    return true;
  }
  const rows = check(
    await supabase
      .from("jobs")
      .update({ status: to })
      .eq("id", jobId)
      .eq("customer_id", customerId)
      .in("status", DISPATCH_MODE ? ["open", "quoted"] : ["open"])
      .select("id, title"),
  );
  if ((rows ?? []).length === 1) {
    if (DISPATCH_MODE) {
      const quoted = check(
        await supabase.from("job_offers").update({ status: "rejected" }).eq("job_id", jobId).eq("status", "pending").select("technician_id"),
      );
      for (const o of quoted ?? []) await notify(o.technician_id, "ลูกค้ายกเลิกคำขอ", rows![0].title, `/jobs/${jobId}`);
      await tellAdmins("ลูกค้ายกเลิกคำขอซ่อม", rows![0].title, "/admin?tab=requests");
    }
    return true;
  }
  // Assigned but not paid yet: cancel and tell the technician.
  return cancelAssignedJob(jobId, customerId);
}

/** Average rating per technician. */
export async function getRatings(technicianIds: string[]): Promise<Map<string, Rating>> {
  const out = new Map<string, Rating>();
  if (!technicianIds.length) return out;
  const rows = check(
    await supabase.from("job_reviews").select("technician_id, rating").in("technician_id", [...new Set(technicianIds)]),
  );
  for (const r of rows ?? []) {
    const cur = out.get(r.technician_id) ?? { avg: 0, count: 0 };
    out.set(r.technician_id, { avg: (cur.avg * cur.count + r.rating) / (cur.count + 1), count: cur.count + 1 });
  }
  return out;
}

export async function listTechnicianReviews(technicianId: string, limit = 5): Promise<Review[]> {
  const rows = check(
    await supabase
      .from("job_reviews")
      .select("rating, comment, created_at")
      .eq("technician_id", technicianId)
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  return (rows ?? []).map((r) => ({ rating: r.rating, comment: r.comment, createdAt: r.created_at }));
}

export async function getReview(jobId: string): Promise<Review | null> {
  if (!isId(jobId)) return null;
  const r = check(
    await supabase.from("job_reviews").select("rating, comment, created_at").eq("job_id", jobId).maybeSingle(),
  );
  return r ? { rating: r.rating, comment: r.comment, createdAt: r.created_at } : null;
}

export class ReviewError extends Error {}

/** Customer reviews the assigned technician of their own completed job. */
export async function createReview(jobId: string, customerId: string, rating: number, comment: string) {
  if (!isId(jobId)) throw new ReviewError("ไม่พบงานนี้");
  const job = check(
    await supabase.from("jobs").select("customer_id, status, assigned_technician_id").eq("id", jobId).maybeSingle(),
  );
  if (!job || job.customer_id !== customerId) throw new ReviewError("ไม่พบงานนี้");
  if (job.status !== "completed" || !job.assigned_technician_id) throw new ReviewError("รีวิวได้เมื่องานเสร็จแล้วเท่านั้น");
  const res = await supabase.from("job_reviews").insert({
    job_id: jobId,
    customer_id: customerId,
    technician_id: job.assigned_technician_id,
    rating,
    comment: comment.trim(),
  });
  if (res.error?.code === "23505") throw new ReviewError("คุณรีวิวงานนี้ไปแล้ว");
  check(res);
  await notify(job.assigned_technician_id, `ลูกค้าให้ ${rating} ดาว`, comment.trim().slice(0, 120), "/technicians/me");
}

export type PortfolioJob = {
  id: string;
  title: string;
  category: string;
  postedAt: string;
  review: Review | null;
};

/** Completed jobs of a technician, newest first, with the customer's review if any. Public-safe fields only. */
export async function listTechnicianPortfolio(technicianId: string, limit = 30): Promise<PortfolioJob[]> {
  if (!isId(technicianId)) return [];
  const rows = check(
    await supabase
      .from("jobs")
      .select("id, title, category, created_at, job_reviews(rating, comment, created_at)")
      .eq("assigned_technician_id", technicianId)
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  return (rows ?? []).map((r) => {
    const rv = (Array.isArray(r.job_reviews) ? r.job_reviews[0] : r.job_reviews) as
      | { rating: number; comment: string; created_at: string }
      | null
      | undefined;
    return {
      id: r.id,
      title: r.title,
      category: r.category,
      postedAt: r.created_at,
      review: rv ? { rating: rv.rating, comment: rv.comment, createdAt: rv.created_at } : null,
    };
  });
}

export type Message = { id: string; senderId: string; body: string; createdAt: string; isNote: boolean };
/** "tech": customer <-> assigned technician. "admin": customer <-> any admin (dispatch mode). */
export type Thread = "tech" | "admin";

const ADMIN_THREAD_READABLE = ["open", "quoted", "assigned", "completed", "cancelled", "declined"];

/**
 * Tech thread: the job's customer and its assigned technician, sending only while assigned.
 * Admin thread: the job's customer and admins, sending while the job is open, quoted or assigned.
 */
export async function getChatAccess(jobId: string, user: { id: string; phone: string }, thread: Thread = "tech") {
  if (!isId(jobId)) return null;
  const job = check(
    await supabase.from("jobs").select("customer_id, assigned_technician_id, status").eq("id", jobId).maybeSingle(),
  );
  if (!job) return null;
  if (thread === "admin") {
    const asAdmin = isAdmin(user);
    if (!asAdmin && user.id !== job.customer_id) return null;
    if (!ADMIN_THREAD_READABLE.includes(job.status)) return null;
    return { canSend: adminThreadOpen(job.status), asAdmin, customerId: job.customer_id as string };
  }
  if (!job.assigned_technician_id) return null;
  if (user.id !== job.customer_id && user.id !== job.assigned_technician_id) return null;
  if (job.status !== "assigned" && job.status !== "completed") return null;
  return { canSend: job.status === "assigned", asAdmin: false, customerId: job.customer_id as string };
}

/** Messages of many jobs in one query, oldest first per job (up to 200 newest each). */
export async function listMessagesForJobs(jobIds: string[], thread: Thread = "tech"): Promise<Message[][]> {
  if (!jobIds.length) return [];
  const rows = check(
    await supabase
      .from("job_messages")
      .select("id, job_id, sender_id, body, created_at, is_note")
      .in("job_id", jobIds)
      .eq("thread", thread)
      .order("created_at", { ascending: false })
      .limit(jobIds.length * 200),
  );
  const by = new Map<string, Message[]>(jobIds.map((id) => [id, []]));
  for (const m of rows ?? []) {
    const list = by.get(m.job_id);
    if (list && list.length < 200) list.push({ id: m.id, senderId: m.sender_id, body: m.body, createdAt: m.created_at, isNote: !!m.is_note });
  }
  return jobIds.map((id) => by.get(id)!.reverse());
}

export async function listMessages(jobId: string, thread: Thread = "tech", after?: string): Promise<Message[]> {
  let q = supabase
    .from("job_messages")
    .select("id, sender_id, body, created_at, is_note")
    .eq("job_id", jobId)
    .eq("thread", thread)
    .order("created_at", { ascending: true })
    .limit(200);
  if (after) q = q.gt("created_at", after);
  const rows = check(await q);
  return (rows ?? []).map((m) => ({ id: m.id, senderId: m.sender_id, body: m.body, createdAt: m.created_at, isNote: !!m.is_note }));
}

export async function sendMessage(
  jobId: string,
  senderId: string,
  body: string,
  thread: Thread = "tech",
  opts?: { note?: boolean; asAdmin?: boolean },
): Promise<Message> {
  const r = check(
    await supabase
      .from("job_messages")
      .insert({ job_id: jobId, sender_id: senderId, body, thread, is_note: !!(opts?.asAdmin && opts.note) })
      .select("id, sender_id, body, created_at, is_note")
      .single(),
  )!;
  const job = check(await supabase.from("jobs").select("customer_id, assigned_technician_id, title").eq("id", jobId).maybeSingle());
  if (job && thread === "admin") {
    if (senderId === job.customer_id) await tellAdmins("ลูกค้าตอบในแชทคำขอซ่อม", job.title, "/admin?tab=requests");
    else await notify(job.customer_id, "แอดมินตอบกลับคำขอของคุณ", job.title, `/jobs/${jobId}`, { dedupeUnread: true, kind: "messages" });
  } else if (job) {
    const to = senderId === job.customer_id ? job.assigned_technician_id : job.customer_id;
    if (to) await notify(to, "มีข้อความใหม่", job.title, `/jobs/${jobId}`, { dedupeUnread: true, kind: "messages" });
  }
  return { id: r.id, senderId: r.sender_id, body: r.body, createdAt: r.created_at, isNote: !!r.is_note };
}

export type HandoverPhoto = { id: string; url: string; note: string; byCustomer: boolean; createdAt: string };

/** Photos taken when the item changes hands (pickup: by the technician, dropoff: by the customer). */
export async function listHandoverPhotos(jobId: string, customerId: string): Promise<HandoverPhoto[]> {
  const rows =
    check(
      await supabase
        .from("job_handover_photos")
        .select("id, uploaded_by, storage_path, note, created_at")
        .eq("job_id", jobId)
        .order("created_at", { ascending: true }),
    ) ?? [];
  if (!rows.length) return [];
  const signed = (await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(rows.map((r) => r.storage_path), 3600)).data ?? [];
  const urls = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return rows.flatMap((r) => {
    const url = urls.get(r.storage_path);
    return url ? [{ id: r.id, url, note: r.note, byCustomer: r.uploaded_by === customerId, createdAt: r.created_at }] : [];
  });
}

export type HandoverResult = { ok: true } | { ok: false; error: string; status: number };

export async function addHandoverPhotos(jobId: string, userId: string, files: File[], note: string): Promise<HandoverResult> {
  const fail = (error: string, status: number): HandoverResult => ({ ok: false, error, status });
  if (!isId(jobId)) return fail("ไม่พบงานนี้", 404);
  const job = check(
    await supabase
      .from("jobs")
      .select("title, customer_id, assigned_technician_id, status, handover")
      .eq("id", jobId)
      .maybeSingle(),
  );
  if (!job) return fail("ไม่พบงานนี้", 404);
  const isCustomer = userId === job.customer_id;
  const isTech = userId === job.assigned_technician_id;
  if (!isCustomer && !isTech) return fail("ไม่มีสิทธิ์", 403);
  if (!job.handover || job.handover === "onsite") return fail("งานนี้ไม่มีการรับ-ส่งของ", 400);
  if (job.status !== "assigned") return fail("ส่งรูปได้เฉพาะระหว่างที่งานกำลังดำเนินการ", 400);
  if (job.handover === "pickup" && !isTech) return fail("ช่างเป็นผู้ถ่ายรูปตอนรับของ", 403);
  if (job.handover === "dropoff" && !isCustomer) return fail("ลูกค้าเป็นผู้ถ่ายรูปตอนส่งของ", 403);

  const existing = (
    await supabase.from("job_handover_photos").select("id", { count: "exact", head: true }).eq("job_id", jobId)
  ).count ?? 0;
  if (existing + files.length > MAX_HANDOVER_PHOTOS) return fail(`ส่งรูปได้สูงสุด ${MAX_HANDOVER_PHOTOS} รูปต่องาน`, 400);

  const uploaded: string[] = [];
  try {
    for (const f of files) {
      const path = `${jobId}/handover/${crypto.randomUUID()}${PHOTO_EXT[f.type]}`;
      const up = await supabase.storage.from(PHOTO_BUCKET).upload(path, f, { contentType: f.type });
      if (up.error) throw new Error(`Supabase storage: ${up.error.message}`);
      uploaded.push(path);
    }
    check(
      await supabase.from("job_handover_photos").insert(
        uploaded.map((p, i) => ({ job_id: jobId, uploaded_by: userId, storage_path: p, note: i === 0 ? note : "" })),
      ),
    );
  } catch (e) {
    if (uploaded.length) await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
    throw e;
  }

  const other = isCustomer ? job.assigned_technician_id : job.customer_id;
  if (other)
    await notify(other, isCustomer ? "ลูกค้าส่งรูปของให้แล้ว" : "ช่างถ่ายรูปตอนรับของแล้ว", job.title, `/jobs/${jobId}`, {
      dedupeUnread: true,
      kind: "messages",
    });
  return { ok: true };
}
