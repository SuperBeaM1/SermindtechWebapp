import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { CloseAccountForm } from "@/components/CloseAccountForm";
import { EmailSettings } from "@/components/EmailSettings";
import { PhoneSettings } from "@/components/PhoneSettings";
import { NotificationPrefs } from "@/components/NotificationPrefs";
import { PasswordSettings } from "@/components/PasswordSettings";
import { LineSettings } from "@/components/LineSettings";
import { LINE_LIVE } from "@/lib/line";
import { AppHeader } from "@/components/AppHeader";
import { getCurrentUser, isAdmin } from "@/lib/auth";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("บัญชีของฉัน")} | SermindTech` };
}

const fmtPhone = (p: string) => `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;
const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function AccountPage() {
  const { t } = await getI18n("app");
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("บัญชีของฉัน")}</h1>
        <section className={card}>
          <h2 className="mb-5 font-semibold text-foreground">{t("ชื่อที่แสดง")}</h2>
          <AccountForm firstName={user.firstName} lastName={user.lastName} />
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">{t("เบอร์มือถือ")}</h2>
          <p className="mt-2 text-lg font-medium tabular-nums text-foreground">{fmtPhone(user.phone)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin(user)
              ? t("ใช้เข้าสู่ระบบคู่กับรหัสผ่าน · เบอร์ของแอดมินเปลี่ยนเองไม่ได้ ต้องให้ผู้ดูแลระบบแก้รายชื่อแอดมินก่อน")
              : user.hasPassword
                ? t("ใช้เข้าสู่ระบบคู่กับรหัสผ่าน · ตรวจเบอร์ใหม่ให้ถูกก่อนบันทึก เพราะระบบไม่ส่ง SMS ยืนยัน")
                : t("ใช้เข้าสู่ระบบคู่กับรหัสผ่าน · ตั้งรหัสผ่านก่อน แล้วจึงเปลี่ยนเบอร์ได้")}
          </p>
          {!isAdmin(user) && user.hasPassword && <PhoneSettings />}
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">{t("อีเมล")}</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            {t("อีเมลที่ยืนยันแล้วใช้รับรหัสเมื่อลืมรหัสผ่าน และรับใบเสร็จ")}
          </p>
          <EmailSettings email={user.email ?? null} verified={!!user.emailVerifiedAt} />
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">{t("รหัสผ่าน")}</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            {user.hasPassword ? t("ใช้เข้าสู่ระบบคู่กับเบอร์มือถือ") : t("บัญชีนี้ยังไม่มีรหัสผ่าน ตั้งไว้เพื่อใช้เข้าสู่ระบบด้วยเบอร์มือถือ")}
          </p>
          <PasswordSettings hasPassword={!!user.hasPassword} />
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">{t("แจ้งเตือนทาง LINE")}</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            {t("รับแจ้งเตือนงาน ข้อเสนอราคา ข้อความ และการชำระเงินผ่าน LINE Official Account ของ SermindTech")}
          </p>
          <LineSettings linkedAt={user.lineLinkedAt ?? null} enabled={LINE_LIVE} />
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">{t("เลือกการแจ้งเตือน")}</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            {t("ทุกการแจ้งเตือนยังอยู่ที่กระดิ่งในเว็บเสมอ ติ๊กหมวดที่อยากให้ส่งเข้า LINE ด้วย")}
          </p>
          <NotificationPrefs mute={user.lineMute ?? []} admin={isAdmin(user)} linked={!!user.lineLinkedAt} />
        </section>
        {user.role === "technician" && (
          <section className={card}>
            <h2 className="font-semibold text-foreground">{t("ข้อมูลช่าง")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("การศึกษา ทักษะ ใบรับรอง และพื้นที่ให้บริการ")}</p>
            <Link href="/profile/edit" className="mt-3 inline-flex font-semibold text-primary hover:underline">
              {t("แก้ไขโปรไฟล์ช่าง")}
            </Link>
          </section>
        )}
        <section className="rounded-2xl border border-red-200 bg-card p-5 shadow-sm sm:p-6" aria-labelledby="close-title">
          <h2 id="close-title" className="font-semibold text-destructive">
            {t("ปิดบัญชี")}
          </h2>
          <ul className="mb-4 mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>{user.role === "technician" ? t("ต้องไม่มีงานที่กำลังดำเนินการ และถอนเงินในกระเป๋าออกหมดแล้ว") : t("ต้องไม่มีงานที่กำลังดำเนินการ")}</li>
            <li>{t("งานที่ยังเปิดรับจะถูกยกเลิก และข้อเสนอที่รอลูกค้าเลือกจะถูกถอน")}</li>
            <li>
              {t("เข้าสู่ระบบไม่ได้ทันที ข้อมูลส่วนตัว ไฟล์ และรูปจะถูกลบภายใน 90 วัน ส่วนประวัติการเงินเก็บไว้ตามกฎหมายโดยไม่ระบุชื่อ")}{" ("}
              <Link href="/privacy" className="font-semibold text-primary hover:underline">
                {t("นโยบายความเป็นส่วนตัว")}
              </Link>
              )
            </li>
            <li>{t("ยกเลิกการปิดบัญชีไม่ได้")}</li>
          </ul>
          <CloseAccountForm />
        </section>
      </main>
    </div>
  );
}
