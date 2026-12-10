import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { redirect } from "next/navigation";
import { ArrowRight, Zap, ClipboardList, Star, Radar, Wallet, FolderKanban, IdCard, Phone, ShieldCheck } from "lucide-react";
import { LanguageMenu } from "@/components/LanguageMenu";
import { Logo } from "@/components/Logo";
import { LogoutButton } from "@/components/LogoutButton";
import { NotificationBell } from "@/components/NotificationBell";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { getCurrentUser, isAdmin, preload } from "@/lib/auth";
import { ageFrom, type TechnicianProfile } from "@/lib/technician";
import { getRatings, listTechnicianReviews, type Rating, type Review } from "@/lib/jobs-db";
import { timeAgo } from "@/lib/jobs";
import { RatingSummary, Stars } from "@/components/Stars";
import { Award, Cake, Clock, GraduationCap, MapPin, School } from "lucide-react";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("หน้าหลัก")} | SermindTech` };
}

const menus = {
  customer: [
    { icon: Zap, title: "เรียกช่างด่วน", text: "หาช่างใกล้คุณแบบเรียลไทม์", href: "/jobs/new?mode=express" },
    { icon: ClipboardList, title: "ประกาศงาน", text: "โพสต์งานโครงการ ให้ช่างมาเสนอราคา", href: "/jobs/new?mode=project" },
    { icon: Star, title: "งานของฉัน", text: "ติดตามงานและเลือกช่างจากข้อเสนอ", href: "/jobs" },
  ],
  technician: [
    { icon: Radar, title: "เรดาร์รับงาน", text: "ดูงานที่ตรงกับทักษะและเสนอราคา", href: "/board" },
    { icon: Wallet, title: "กระเป๋าเงิน", text: "สรุปรายได้และถอนเงิน", href: "/wallet" },
    { icon: FolderKanban, title: "พอร์ตโฟลิโอ", text: "หน้าโปรไฟล์ที่ลูกค้าเห็น ผลงานและรีวิว", href: "/technicians/me" },
    { icon: IdCard, title: "ยืนยันตัวตน", text: "อัปโหลดบัตรนักศึกษา/วิศวกร", href: "/verify" },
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
  const techData = preload((id) => Promise.all([getRatings([id]), listTechnicianReviews(id)]));
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const isTech = user.role === "technician";
  const admin = isAdmin(user);
  const menu = [
    ...(menus[user.role] as { icon: typeof Zap; title: string; text: string; href?: string }[]),
    ...(admin ? [{ icon: ShieldCheck, title: "แอดมิน", text: "ตรวจยืนยันตัวตน ถอนเงิน ข้อพิพาท ผู้ใช้ และงาน", href: "/admin" }] : []),
  ];
  const [ratings, reviews] = isTech
    ? (await techData)!
    : [new Map<string, Rating>(), [] as Review[]];

  return (
    <div className="min-h-dvh">
      <header className="ink-bg text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-8">
          <Logo dark />
          <div className="flex items-center gap-1">
            {admin && (
              <Link
                href="/admin"
                className="mr-1 inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-3 text-sm font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <ShieldCheck className="size-4" aria-hidden />
                {t("แอดมิน")}
              </Link>
            )}
            <NotificationBell userId={user.id} />
            <LanguageMenu current={locale} />
            <LogoutButton />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-8">
          <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-200 ring-1 ring-white/15">
            {isTech ? t("บัญชีช่าง") : t("บัญชีผู้ว่าจ้าง")}
          </span>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            {t("สวัสดี,")}{" "}<span className="brand-text">{user.firstName} {user.lastName}</span>
          </h1>
          <p className="mt-2 flex items-center gap-2 text-slate-300">
            <Phone className="size-4" aria-hidden />
            <span className="tabular-nums">{fmtPhone(user.phone)}</span>
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <h2 className="text-lg font-semibold text-foreground">{isTech ? t("เริ่มรับงาน") : t("ต้องการช่างแบบไหน?")}</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {menu.map(
            ({ icon: Icon, title, text, href }) => {
              const body = (
                <>
                  <div className="flex items-start justify-between">
                    <span className="grid size-11 place-items-center rounded-xl bg-violet-100 text-primary">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    {href ? (
                      <ArrowRight className="size-5 text-muted-foreground" aria-hidden />
                    ) : (
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{t("เร็วๆ นี้")}</span>
                    )}
                  </div>
                  <h3 className="mt-4 font-semibold text-foreground">{t(title)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{t(text)}</p>
                </>
              );
              const cls = "block h-full rounded-2xl border border-border bg-card p-5 shadow-sm";
              return (
                <li key={title}>
                  {href ? (
                    <Link
                      href={href}
                      className={`${cls} transition-colors hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            },
          )}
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
