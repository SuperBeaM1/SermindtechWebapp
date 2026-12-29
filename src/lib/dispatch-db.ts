import "server-only";
import { supabase } from "./db";
import { quoteBreakdown, travelApplies, type ContactPref, rankCandidates } from "./dispatch";
import { REMOTE_CATEGORIES, type Handover } from "./jobs";
import { getRatings, isId, type Rating } from "./jobs-db";
import { notify, tellAdmins } from "./platform";
import { technicianPhotoUrl } from "./tech-extras";
import { getCatalogItem } from "./catalog-db";
import { isQuoteNo, partsErrors, quoteTotals, type PartRow } from "./quote-math";
import { currentCenterRate } from "./settings";

// Admin-dispatch data: the admin's request queue, candidate technicians, decline, quote, and the customer's view of a quote.
const PHOTO_BUCKET = "job-photos";
const name = (u: { first_name: string; last_name: string } | null) => (u ? `${u.first_name} ${u.last_name}` : "-");

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}

export type QuoteView = {
  offerId: string;
  technicianId: string;
  technicianName: string;
  servicePrice: number;
  travelKm: number | null;
  travelFee: number;
  parts: PartRow[];
  partsTotal: number;
  total: number;
  /** The technician said yes; only then does the customer see the quote. */
  techAccepted: boolean;
};

export type DispatchRequest = {
  id: string;
  title: string;
  description: string;
  category: string;
  area: string;
  handover: Handover;
  lat: number | null;
  lng: number | null;
  status: "open" | "quoted";
  createdAt: string;
  customer: { id: string; name: string; phone: string };
  /** Number of the quote waiting for the customer, for the admin's link to the document. */
  pendingQuoteNo: string | null;
  /** Standard-price service the customer picked, as it was when they sent the request. */
  catalog: { id: string | null; name: string; price: number } | null;
  contactPref: ContactPref | null;
  callTime: string;
  rejectReason: string | null;
  /** The last picked technician said no, with their reason; cleared by the next quote. */
  techDecline: { name: string; reason: string } | null;
  photos: string[];
  pendingQuote: QuoteView | null;
  travel: boolean;
};

type OfferRow = {
  id: string;
  quoted_by: string | null;
  technician_id: string;
  price: number;
  service_price: number | null;
  travel_km: number | null;
  travel_fee: number | null;
  parts: PartRow[] | null;
  parts_total: number | null;
  status: string;
  tech_accepted_at: string | null;
  technician: { first_name: string; last_name: string } | null;
};

const toQuote = (o: OfferRow): QuoteView => ({
  offerId: o.id,
  technicianId: o.technician_id,
  technicianName: name(o.technician),
  servicePrice: o.service_price ?? o.price,
  travelKm: o.travel_km === null ? null : Number(o.travel_km),
  travelFee: o.travel_fee ?? 0,
  parts: o.parts ?? [],
  partsTotal: o.parts_total ?? 0,
  total: o.price,
  techAccepted: !!o.tech_accepted_at,
});

const OFFER_SELECT =
  "id, technician_id, price, service_price, travel_km, travel_fee, parts, parts_total, status, quoted_by, tech_accepted_at, technician:app_users!job_offers_technician_id_fkey(first_name, last_name)";

/** Requests waiting for an admin (open) or for the customer's answer to a quote (quoted), oldest first. */
export async function adminListRequests(): Promise<DispatchRequest[]> {
  const rows = check(
    await supabase
      .from("jobs")
      .select(
        `id, title, description, category, area, handover, lat, lng, status, created_at, contact_pref, call_time, quote_reject_reason, tech_decline_reason, catalog_service_id, catalog_name, catalog_price,
         decliner:app_users!jobs_tech_declined_by_fkey(first_name, last_name),
         customer:app_users!jobs_customer_id_fkey(id, first_name, last_name, phone),
         job_photos(storage_path), job_offers(${OFFER_SELECT}), job_quotes(quote_no, status)`,
      )
      .in("status", ["open", "quoted"])
      .order("created_at", { ascending: true })
      .limit(100),
  );
  const list = rows ?? [];
  const paths = list.flatMap((r) => (r.job_photos ?? []).map((p: { storage_path: string }) => p.storage_path));
  const signed = paths.length ? ((await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600)).data ?? []) : [];
  const urls = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return list.map((r) => {
    const c = r.customer as unknown as { id: string; first_name: string; last_name: string; phone: string };
    const pending = ((r.job_offers ?? []) as unknown as OfferRow[]).find((o) => o.status === "pending" && !!o.quoted_by);
    const handover = (r.handover ?? "onsite") as Handover;
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      category: r.category,
      area: r.area,
      handover,
      lat: r.lat,
      lng: r.lng,
      status: r.status as "open" | "quoted",
      createdAt: r.created_at,
      customer: { id: c.id, name: name(c), phone: c.phone },
      catalog: r.catalog_price !== null && r.catalog_name ? { id: r.catalog_service_id, name: r.catalog_name, price: r.catalog_price } : null,
      contactPref: (r.contact_pref as ContactPref | null) ?? null,
      callTime: r.call_time ?? "",
      rejectReason: r.quote_reject_reason ?? null,
      techDecline: r.tech_decline_reason
        ? { name: name(r.decliner as unknown as { first_name: string; last_name: string } | null), reason: r.tech_decline_reason }
        : null,
      photos: (r.job_photos ?? []).flatMap((p: { storage_path: string }) => {
        const u = urls.get(p.storage_path);
        return u ? [u] : [];
      }),
      pendingQuote: pending ? toQuote(pending) : null,
      pendingQuoteNo: ((r.job_quotes ?? []) as { quote_no: string; status: string }[]).find((q) => q.status === "pending")?.quote_no ?? null,
      travel: travelApplies(handover, r.category, REMOTE_CATEGORIES),
    };
  });
}

export type Candidate = { id: string; name: string; hasPin: boolean; km: number | null; rating: Rating | null; hasPhoto: boolean };

type PoolEntry = Candidate & { skills: string[]; lat: number | null; lng: number | null };

/** Verified, not banned technicians who take any of the categories. One query for the whole admin list. */
async function candidatePool(categories: string[]): Promise<PoolEntry[]> {
  if (!categories.length) return [];
  const rows = check(
    await supabase
      .from("technician_profiles")
      .select("user_id, skills, base_lat, base_lng, photo_path, user:app_users!inner(first_name, last_name, banned_at, closed_at)")
      .overlaps("skills", categories)
      .not("verified_at", "is", null)
      .limit(500),
  );
  const list = (rows ?? []).filter((r) => {
    const u = r.user as unknown as { banned_at: string | null; closed_at: string | null };
    return !u.banned_at && !u.closed_at;
  });
  const ratings = await getRatings(list.map((r) => r.user_id));
  return list.map((r) => ({
    id: r.user_id,
    name: name(r.user as unknown as { first_name: string; last_name: string }),
    skills: (r.skills ?? []) as string[],
    lat: r.base_lat,
    lng: r.base_lng,
    hasPin: r.base_lat !== null && r.base_lng !== null,
    km: null,
    rating: ratings.get(r.user_id) ?? null,
    hasPhoto: !!r.photo_path,
  }));
}

const toCandidate = (c: PoolEntry & { km: number | null }): Candidate => ({
  id: c.id,
  name: c.name,
  hasPin: c.hasPin,
  km: c.km,
  rating: c.rating,
  hasPhoto: c.hasPhoto,
});

type At = { lat: number | null; lng: number | null };

/** Verified, not banned technicians whose skills include the category, nearest first (no pin last). */
export async function adminCandidateTechs(category: string, at: At): Promise<Candidate[]> {
  return rankCandidates(await candidatePool([category]), category, at).map(toCandidate);
}

/** Candidates for every request in the admin list, from one technician query. */
export async function adminCandidatesFor(requests: { category: string; lat: number | null; lng: number | null }[]): Promise<Candidate[][]> {
  const pool = await candidatePool([...new Set(requests.map((r) => r.category))]);
  return requests.map((r) => rankCandidates(pool, r.category, r).map(toCandidate));
}

export const DECLINE_MIN = 5;
export const DECLINE_MAX = 500;

/** Admin declines an open or quoted request. Pending quotes are withdrawn. */
export async function declineRequest(jobId: string, reason: string): Promise<boolean> {
  if (!isId(jobId)) return false;
  const rows = check(
    await supabase
      .from("jobs")
      .update({ status: "declined", decline_reason: reason })
      .eq("id", jobId)
      .in("status", ["open", "quoted"])
      .select("customer_id, title"),
  );
  const job = rows?.[0];
  if (!job) return false;
  const offers = check(
    await supabase.from("job_offers").update({ status: "rejected" }).eq("job_id", jobId).eq("status", "pending").select("technician_id"),
  );
  await notify(job.customer_id, "แอดมินไม่รับคำขอนี้", reason, `/jobs/${jobId}`);
  for (const o of offers ?? []) await notify(o.technician_id, "งานที่แอดมินมอบให้ถูกยกเลิก", job.title, `/jobs/${jobId}`);
  return true;
}

export type QuoteResult = { ok: true; quoteNo?: string } | { ok: false; error: string; status: number };

export async function sendQuote(i: {
  jobId: string;
  technicianId: string;
  servicePrice: number;
  travelKm: number | null;
  parts: unknown;
  source: "catalog" | "manual";
  /** Catalog quote only: a different active service of the same category, replacing the customer's pick. */
  catalogServiceId?: string;
  adminId: string;
}): Promise<QuoteResult> {
  if (!isId(i.jobId) || !isId(i.technicianId)) return { ok: false, error: "ไม่พบงานนี้", status: 404 };
  const job = check(
    await supabase
      .from("jobs")
      .select("customer_id, title, category, handover, lat, lng, status, catalog_service_id, catalog_price")
      .eq("id", i.jobId)
      .maybeSingle(),
  );
  if (!job) return { ok: false, error: "ไม่พบงานนี้", status: 404 };
  // A catalog quote always uses the price the customer saw, never one sent by the browser.
  if (i.source === "catalog" && i.catalogServiceId && i.catalogServiceId !== job.catalog_service_id) {
    const svc = await getCatalogItem(i.catalogServiceId);
    if (!svc || !svc.active || svc.category !== job.category) return { ok: false, error: "บริการนี้ปิดแล้ว กรุณาเลือกใหม่", status: 400 };
    // The admin corrects the service; the job keeps the new snapshot, so the quote and its document match.
    check(
      await supabase
        .from("jobs")
        .update({ catalog_service_id: svc.id, catalog_name: svc.name, catalog_price: svc.price })
        .eq("id", i.jobId)
        .in("status", ["open", "quoted"])
        .select("id"),
    );
    Object.assign(job, { catalog_service_id: svc.id, catalog_price: svc.price });
  }
  if (i.source === "catalog" && job.catalog_price === null) return { ok: false, error: "งานนี้ไม่ได้เลือกบริการราคากลาง", status: 400 };
  const partsError = partsErrors(i.parts);
  if (partsError) return { ok: false, error: partsError, status: 400 };
  const parts = (i.parts as PartRow[]).map((p) => ({ name: p.name.trim(), qty: p.qty, unitPrice: p.unitPrice }));
  const q = quoteBreakdown({
    servicePrice: i.source === "catalog" ? (job.catalog_price as number) : i.servicePrice,
    travelKm: i.travelKm,
    travelApplies: travelApplies(job.handover ?? "onsite", job.category, REMOTE_CATEGORIES),
  });
  if (!q.ok) return { ok: false, error: q.error, status: 400 };
  const candidates = await adminCandidateTechs(job.category, { lat: job.lat, lng: job.lng });
  if (!candidates.some((c) => c.id === i.technicianId)) return { ok: false, error: "ช่างคนนี้รับงานประเภทนี้ไม่ได้", status: 400 };

  // Remember who loses a pending quote, so they hear about it.
  const before = check(
    await supabase.from("job_offers").select("technician_id").eq("job_id", i.jobId).eq("status", "pending").neq("technician_id", i.technicianId),
  );
  const totals = quoteTotals({ servicePrice: q.servicePrice, travelFee: q.travelFee, parts }, await currentCenterRate());
  const { data, error } = await supabase.rpc("admin_quote", {
    p_job_id: i.jobId,
    p_technician_id: i.technicianId,
    p_service_price: q.servicePrice,
    p_travel_km: q.travelKm,
    p_travel_fee: q.travelFee,
    p_parts: parts,
    p_parts_total: totals.partsTotal,
    p_fee: totals.fee,
    p_source: i.source,
    p_catalog_service_id: i.source === "catalog" ? job.catalog_service_id : null,
    p_admin_id: i.adminId,
  });
  if (error) throw new Error(`Supabase: ${error.message}`);
  if (typeof data !== "string") return { ok: false, error: "สถานะงานเปลี่ยนไปแล้ว กรุณารีเฟรช", status: 409 };

  // The customer hears about the quote once the technician accepts it (techRespond).
  await notify(i.technicianId, "แอดมินมอบงานให้คุณ กรุณากดรับงานหรือปฏิเสธ", `${job.title} · ${totals.total.toLocaleString("th-TH")} บาท`, `/jobs/${i.jobId}`);
  for (const o of before ?? []) await notify(o.technician_id, "งานที่แอดมินมอบให้ถูกยกเลิก", job.title, `/jobs/${i.jobId}`);
  return { ok: true, quoteNo: data };
}

export const TECH_DECLINE_MIN = 5;
export const TECH_DECLINE_MAX = 500;

/** The picked technician accepts (the customer now sees the quote) or declines with a reason (back to the admins). */
export async function techRespond(jobId: string, technicianId: string, accept: boolean, reason: string): Promise<boolean> {
  if (!isId(jobId)) return false;
  const { data, error } = await supabase.rpc("tech_respond_offer", {
    p_job_id: jobId,
    p_technician_id: technicianId,
    p_accept: accept,
    p_reason: accept ? null : reason,
  });
  if (error) throw new Error(`Supabase: ${error.message}`);
  if (data !== true) return false;
  const job = check(await supabase.from("jobs").select("title, customer_id").eq("id", jobId).single());
  if (!job) return true;
  const offer = accept ? await getPendingQuote(jobId) : null;
  if (accept) {
    const total = offer ? ` · ${offer.total.toLocaleString("th-TH")} บาท` : "";
    await notify(job.customer_id, "แอดมินส่งราคาและช่างให้แล้ว", `${job.title}${total}`, `/jobs/${jobId}`);
    await tellAdmins("ช่างรับงานแล้ว รอลูกค้ายืนยันราคา", job.title, "/admin?tab=requests");
  } else {
    await tellAdmins("ช่างปฏิเสธงาน ต้องเลือกช่างใหม่", `${job.title} · ${reason}`, "/admin?tab=requests");
  }
  return true;
}

/** The pending admin quote on a job, with the technician's card data. */
export async function getPendingQuote(jobId: string) {
  if (!isId(jobId)) return null;
  const row = check(
    await supabase.from("job_offers").select(OFFER_SELECT).eq("job_id", jobId).eq("status", "pending").not("quoted_by", "is", null).limit(1).maybeSingle(),
  );
  if (!row) return null;
  return toQuote(row as unknown as OfferRow);
}

export type TechCard = { id: string; name: string; verified: boolean; photoUrl: string | null; rating: Rating | null };

/** Card shown to the customer for the technician quoted or assigned on their job. */
export async function getTechCard(technicianId: string): Promise<TechCard | null> {
  if (!isId(technicianId)) return null;
  const r = check(
    await supabase
      .from("technician_profiles")
      .select("user_id, verified_at, photo_path, user:app_users!inner(first_name, last_name)")
      .eq("user_id", technicianId)
      .maybeSingle(),
  );
  if (!r) return null;
  const ratings = await getRatings([technicianId]);
  return {
    id: technicianId,
    name: name(r.user as unknown as { first_name: string; last_name: string }),
    verified: !!r.verified_at,
    photoUrl: await technicianPhotoUrl(r.photo_path),
    rating: ratings.get(technicianId) ?? null,
  };
}

export const QUOTE_REJECT_MAX = 500;

/** The customer turns down a quote: the job goes back to the admins. */
export async function rejectQuote(jobId: string, customerId: string, reason: string): Promise<boolean> {
  if (!isId(jobId)) return false;
  const { data: techs, error } = await supabase.rpc("reject_quote", {
    p_job_id: jobId,
    p_customer_id: customerId,
    p_reason: reason || "ลูกค้าขอให้แอดมินปรับราคา",
  });
  if (error) throw error;
  if (!techs) return false;
  const title = check(await supabase.from("jobs").select("title").eq("id", jobId).single())?.title ?? "";
  await tellAdmins("ลูกค้าขอให้ปรับราคา", title, "/admin?tab=requests");
  for (const t of techs as string[]) await notify(t, "ลูกค้าขอให้แอดมินปรับราคา", title, `/jobs/${jobId}`);
  return true;
}

export type QuoteSummary = { quoteNo: string; version: number; status: string; total: number; createdAt: string };

/** Every quote version of a job, newest first. */
export async function listQuotes(jobId: string): Promise<QuoteSummary[]> {
  if (!isId(jobId)) return [];
  const rows = check(
    await supabase.from("job_quotes").select("quote_no, version, status, total, created_at").eq("job_id", jobId).order("version", { ascending: false }),
  );
  return (rows ?? []).map((r) => ({ quoteNo: r.quote_no, version: r.version, status: r.status, total: r.total, createdAt: r.created_at }));
}

export type QuoteDoc = {
  quoteNo: string;
  version: number;
  status: string;
  createdAt: string;
  jobId: string;
  jobTitle: string;
  customerName: string;
  technicianName: string;
  serviceName: string | null;
  servicePrice: number;
  travelKm: number | null;
  travelFee: number;
  parts: PartRow[];
  partsTotal: number;
  total: number;
  rejectReason: string | null;
  /** True when the viewer may see it only as an admin (not the job's customer or technician). */
  adminView: boolean;
};

/** One quote version, or null unless the viewer is the job's customer, its quoted or assigned technician, or an admin. */
export async function getQuoteDoc(jobId: string, quoteNo: string, viewer: { id: string; admin: boolean }): Promise<QuoteDoc | null> {
  if (!isId(jobId) || !isQuoteNo(quoteNo)) return null;
  const q = check(
    await supabase
      .from("job_quotes")
      .select(
        `quote_no, version, status, created_at, source, technician_id, service_price, travel_km, travel_fee, parts, parts_total, total, reject_reason,
         technician:app_users!job_quotes_technician_id_fkey(first_name, last_name),
         job:jobs!inner(id, title, status, customer_id, assigned_technician_id, catalog_name, catalog_price,
           customer:app_users!jobs_customer_id_fkey(first_name, last_name))`,
      )
      .eq("job_id", jobId)
      .eq("quote_no", quoteNo)
      .maybeSingle(),
  );
  if (!q) return null;
  const job = q.job as unknown as {
    id: string;
    title: string;
    status: string;
    customer_id: string;
    assigned_technician_id: string | null;
    catalog_name: string | null;
    customer: { first_name: string; last_name: string } | null;
  };
  const party = viewer.id === job.customer_id || viewer.id === q.technician_id || viewer.id === job.assigned_technician_id;
  if (!party && !viewer.admin) return null;
  // Until its technician accepts, a pending quote is between the admin and the technician.
  const customerOnly = viewer.id === job.customer_id && viewer.id !== q.technician_id && !viewer.admin;
  if (customerOnly && q.status === "pending" && job.status !== "quoted") return null;
  return {
    quoteNo: q.quote_no,
    version: q.version,
    status: q.status,
    createdAt: q.created_at,
    jobId: job.id,
    jobTitle: job.title,
    customerName: name(job.customer),
    technicianName: name(q.technician as unknown as { first_name: string; last_name: string } | null),
    serviceName: q.source === "catalog" ? job.catalog_name : null,
    servicePrice: q.service_price,
    travelKm: q.travel_km === null ? null : Number(q.travel_km),
    travelFee: q.travel_fee,
    parts: (q.parts ?? []) as PartRow[],
    partsTotal: q.parts_total,
    total: q.total,
    rejectReason: q.reject_reason,
    adminView: !party,
  };
}
