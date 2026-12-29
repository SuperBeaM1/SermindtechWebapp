import { DISPATCH_MODE, missingTechSetup, type TechSetupItem } from "@/lib/dispatch";
import { getTechSetup } from "@/lib/tech-extras";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { redirect } from "next/navigation";
import { ArrowRight, CircleUserRound, Zap, ClipboardList, Star, Radar, Wallet, FolderKanban, IdCard, Phone, ShieldCheck } from "lucide-react";
import { LanguageMenu } from "@/components/LanguageMenu";
import { Logo } from "@/components/Logo";
import { chipTone } from "@/components/tones";
import { LogoutButton } from "@/components/LogoutButton";
import { AccountLink } from "@/components/AccountLink";
import { TopicArt } from "@/components/learn/LearnArt";
import { NotificationBell } from "@/components/NotificationBell";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { getCurrentUser, isAdmin, preload } from "@/lib/auth";
import { ageFrom, type TechnicianProfile } from "@/lib/technician";
import { getRatings, listTechnicianReviews, type Rating, type Review } from "@/lib/jobs-db";
import { timeAgo } from "@/lib/jobs";
import { RatingSummary, Stars } from "@/components/Stars";
import { Award, Cake, Camera, Clock, GraduationCap, MapPin, School } from "lucide-react";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("หน้าหลัก")} | SermindTech` };
}

const ACCOUNT_CARD = {
  icon: CircleUserRound,
  art: "confirm",
  title: "บัญชีของฉัน",
  text: "ชื่อ เบอร์มือถือ อีเมล รหัสผ่าน และการแจ้งเตือน",
  href: "/account",
};

const menus = {
  customer: DISPATCH_MODE
    ? [
        { icon: Zap, art: "express", title: "แจ้งซ่อม / ปรึกษาอาการ", text: "เล่าอาการ แอดมินติดต่อกลับ แจ้งราคาและช่างให้ก่อนจ่าย", href: "/jobs/new" },
        { icon: Star, art: "c-choose", title: "งานของฉัน", text: "ติดตามคำขอ แชทกับแอดมิน และยืนยันราคา", href: "/jobs" },
        ACCOUNT_CARD,
      ]
    : [
        { icon: Zap, art: "express", title: "เรียกช่างด่วน", text: "หาช่างใกล้คุณแบบเรียลไทม์", href: "/jobs/new?mode=express" },
        { icon: ClipboardList, art: "project", title: "ประกาศงาน", text: "โพสต์งานโครงการ ให้ช่างมาเสนอราคา", href: "/jobs/new?mode=project" },
        { icon: Star, art: "c-choose", title: "งานของฉัน", text: "ติดตามงานและเลือกช่างจากข้อเสนอ", href: "/jobs" },
        ACCOUNT_CARD,
      ],
  technician: [
    DISPATCH_MODE
      ? { icon: Radar, art: "t-offer", title: "งานของฉัน", text: "งานที่แอดมินมอบให้คุณ และงานที่กำลังทำ", href: "/board?tab=mine" }
      : { icon: Radar, art: "t-offer", title: "เรดาร์รับงาน", text: "ดูงานที่ตรงกับทักษะและเสนอราคา", href: "/board" },
    { icon: Wallet, art: "t-paid", title: "กระเป๋าเงิน", text: "สรุปรายได้และถอนเงิน", href: "/wallet" },
    { icon: FolderKanban, art: "vetted", title: "พอร์ตโฟลิโอ", text: "หน้าโปรไฟล์ที่ลูกค้าเห็น ผลงานและรีวิว", href: "/technicians/me" },
    { icon: IdCard, art: "t-verify", title: "ใบสมัครช่าง", text: "ดูสถานะและส่งเอกสารยืนยันตัวตน", href: "/apply" },
    ACCOUNT_CARD,
  ],
};

async function TechnicianProfileCard({
  p,
  rating,
  reviews,
  verified,
}: {
  p: TechnicianProfile;
  rating: Rating;
  reviews: Review[];
  verified: boolean;
}) {
  const { t } = await getI18n("app");
  const rows = [
    { icon: Cake, label: t("อายุ"), value: t("{n} ปี", { n: ageFrom(p.birthDate) }) },
    { icon: GraduationCap, label: t("การศึกษา"), value: `${t(p.educationLevel)} ${p.major} (${t(p.educationStatus)})` },
    { icon: School, label: t("สถาบัน"), value: p.institution },
    { icon: Clock, label: t("ประสบการณ์"), value: t("{n} ปี", { n: p.experienceYears }) },
    { icon: MapPin, label: t("พื้นที่ให้บริการ"), value: p.serviceArea },
  ];
  return (
    <section aria-labelledby="profile-title" className="mt-10 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="profile-title" className="text-lg font-semibold text-foreground">
          {t("โปรไฟล์ช่าง")}
        </h2>
        <Link
          href="/profile/edit"
          className="rounded-lg px-3 py-1.5 text-sm font-semibold text-primary hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-primary"
        >
          {t("แก้ไขโปรไฟล์")}
        </Link>
      </div>
      <p className="mt-1">
        <RatingSummary rating={rating} />
        {verified && (
          <span className="ml-2 align-middle">
            <VerifiedBadge />
          </span>
        )}
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex gap-3">
            <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium text-foreground">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <h3 className="mt-6 text-sm font-medium text-muted-foreground">{t("ทักษะ")}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {p.skills.map((k) => (
          <li key={k} className="rounded-full bg-violet-100 px-3 py-1 text-sm font-medium text-violet-800">
            {t(k)}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-sm font-medium text-muted-foreground">{t("ใบรับรอง")}</h3>
      {p.certificates.length ? (
        <ul className="mt-2 space-y-2">
          {p.certificates.map((c, i) => (
            <li key={i} className="flex items-start gap-3 rounded-xl bg-muted/60 px-4 py-3">
              <Award className="mt-0.5 size-5 shrink-0 text-orange-500" aria-hidden />
              <div className="min-w-0">
                <p className="font-medium text-foreground">{c.name}</p>
                <p className="text-sm text-muted-foreground">
                  {[c.issuer, c.year].filter(Boolean).join(" · ") || "—"}
                  {c.fileName && <span className="block truncate">{t("ไฟล์แนบ:")}{" "}{c.fileName}</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{t("ยังไม่มีใบรับรอง")}</p>
      )}

      {p.bio && (
        <>
          <h3 className="mt-6 text-sm font-medium text-muted-foreground">{t("แนะนำตัว")}</h3>
          <p className="mt-2 whitespace-pre-line text-foreground">{p.bio}</p>
        </>
      )}

      <h3 className="mt-6 text-sm font-medium text-muted-foreground">{t("รีวิวล่าสุด")}</h3>
      {reviews.length ? (
        <ul className="mt-2 space-y-2">
          {reviews.map((r, i) => (
            <li key={i} className="rounded-xl bg-muted/60 px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <Stars value={r.rating} />
                <span className="text-xs text-muted-foreground">{timeAgo(r.createdAt, t)}</span>
              </div>
              {r.comment && <p className="mt-1 text-sm text-foreground">{r.comment}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{t("ยังไม่มีรีวิว รับงานและทำให้เสร็จเพื่อสะสมรีวิว")}</p>
      )}
    </section>
  );
}

const fmtPhone =(p: string) => `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;

export default async function Dashboard() {
  const { t, locale } = await getI18n("app");
  // Rating data loads with the user; customers never await it.
  const techData = preload((id) => Promise.all([getRatings([id]), listTechnicianReviews(id), DISPATCH_MODE ? getTechSetup(id) : null]));
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const isTech = user.role === "technician";
  const admin = isAdmin(user);
  const menu = [
    ...(menus[user.role] as { icon: typeof Zap; art: string; title: string; text: string; href?: string }[]),
    ...(admin ? [{ icon: ShieldCheck, art: "escrow", title: "แอดมิน", text: "ตรวจยืนยันตัวตน ถอนเงิน ข้อพิพาท ผู้ใช้ และงาน", href: "/admin" }] : []),
  ];
  const [ratings, reviews, setup] = isTech
    ? (await techData)!
    : [new Map<string, Rating>(), [] as Review[], null];
  const missing = isTech && setup ? missingTechSetup(setup) : [];

  return (
    <div className="min-h-dvh">
      <header className="aurora-bg topline border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-8">
          <Logo />
          <div className="flex items-center gap-1">
            {admin && (
              <Link
                href="/admin"
                className="btn-outline mr-1 inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
              >
                <ShieldCheck className="size-4" aria-hidden />
                {t("แอดมิน")}
              </Link>
            )}
            <NotificationBell userId={user.id} />
            <AccountLink label={t("บัญชีของฉัน")} />
            <LanguageMenu current={locale} />
            <LogoutButton />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-8">
          <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-cyan-200">
            {isTech ? t("บัญชีช่าง") : t("บัญชีผู้ว่าจ้าง")}
          </span>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            {t("สวัสดี,")}{" "}<span className="brand-text">{user.firstName} {user.lastName}</span>
          </h1>
          <p className="mt-2 flex items-center gap-2 text-muted-foreground">
            <Phone className="size-4" aria-hidden />
            <span className="tabular-nums">{fmtPhone(user.phone)}</span>
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        {isTech && !user.verifiedAt && (
          <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-5">
            <p className="font-semibold text-violet-950">{t("ใบสมัครช่างยังไม่ผ่านการพิจารณา")}</p>
            <Link
              href="/apply"
              className="btn-brand inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t("ดูใบสมัคร")} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </section>
        )}
        {missing.length > 0 && <SetupReminder missing={missing} />}
        <h2 className="text-lg font-semibold text-foreground">{isTech ? t("เริ่มรับงาน") : t("ต้องการช่างแบบไหน?")}</h2>
        <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {menu.map(({ icon: Icon, art, title, text, href }, i) => {
            const body = (
              <>
                <TopicArt slug={art} wide className="!rounded-none !ring-0" />
                <div className="flex flex-1 items-center gap-3 p-4">
                  <span className={`${chipTone(i)} size-10 shrink-0`}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold leading-snug text-foreground">{t(title)}</h3>
                    <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{t(text)}</p>
                  </div>
                  {href ? (
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-50 text-primary transition-all duration-200 group-hover:bg-primary group-hover:text-white">
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  ) : (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{t("เร็วๆ นี้")}</span>
                  )}
                </div>
              </>
            );
            const cls = "surface group flex h-full flex-col overflow-hidden rounded-2xl";
            return (
              <li key={title}>
                {href ? (
                  <Link
                    href={href}
                    className={`${cls} transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={cls}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>

        {user.technician && (
          <TechnicianProfileCard
            p={user.technician}
            rating={ratings.get(user.id) ?? { avg: 0, count: 0 }}
            reviews={reviews}
            verified={!!user.verifiedAt}
          />
        )}
      </main>
    </div>
  );
}

const SETUP_TEXT: Record<TechSetupItem, { icon: typeof Camera; title: string; text: string }> = {
  photo: { icon: Camera, title: "ใส่รูปโปรไฟล์", text: "ลูกค้าเห็นรูปนี้ตอนแอดมินแจ้งราคา" },
  pin: { icon: MapPin, title: "ปักหมุดตำแหน่งของคุณ", text: "แอดมินใช้คิดค่าเดินทางและหางานใกล้คุณ" },
};

async function SetupReminder({ missing }: { missing: TechSetupItem[] }) {
  const { t } = await getI18n("app");
  return (
    <section aria-labelledby="setup-title" className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <h2 id="setup-title" className="font-semibold text-amber-900">
        {t("ตั้งค่าให้ครบ เพื่อให้แอดมินมอบงานให้คุณได้")}
      </h2>
      <ul className="mt-3 space-y-2">
        {missing.map((m) => {
          const { icon: Icon, title, text } = SETUP_TEXT[m];
          return (
            <li key={m} className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-amber-700 ring-1 ring-amber-200">
                <Icon className="size-4" aria-hidden />
              </span>
              <div>
                <p className="font-medium text-amber-950">{t(title)}</p>
                <p className="text-sm text-amber-900/80">{t(text)}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <Link
        href="/profile/edit"
        className="btn-brand mt-4 inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t("ตั้งค่าตอนนี้")}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
