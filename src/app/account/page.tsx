import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { CloseAccountForm } from "@/components/CloseAccountForm";
import { EmailSettings } from "@/components/EmailSettings";
import { PasswordSettings } from "@/components/PasswordSettings";
import { LineSettings } from "@/components/LineSettings";
import { LINE_LIVE } from "@/lib/line";
import { AppHeader } from "@/components/AppHeader";
import { getCurrentUser } from "@/lib/auth";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "บัญชีของฉัน | SermindTech" };

const fmtPhone = (p: string) => `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;
const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">บัญชีของฉัน</h1>
        <section className={card}>
          <h2 className="mb-5 font-semibold text-foreground">ชื่อที่แสดง</h2>
          <AccountForm firstName={user.firstName} lastName={user.lastName} />
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">เบอร์มือถือ</h2>
          <p className="mt-2 text-lg font-medium tabular-nums text-foreground">{fmtPhone(user.phone)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            ใช้เข้าสู่ระบบคู่กับรหัสผ่าน · เปลี่ยนเบอร์ไม่ได้ในตอนนี้
          </p>
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">อีเมล</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            อีเมลที่ยืนยันแล้วใช้รับรหัสเมื่อลืมรหัสผ่าน และรับใบเสร็จ
          </p>
          <EmailSettings email={user.email ?? null} verified={!!user.emailVerifiedAt} />
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">รหัสผ่าน</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            {user.hasPassword ? "ใช้เข้าสู่ระบบคู่กับเบอร์มือถือ" : "บัญชีนี้ยังไม่มีรหัสผ่าน ตั้งไว้เพื่อใช้เข้าสู่ระบบด้วยเบอร์มือถือ"}
          </p>
          <PasswordSettings hasPassword={!!user.hasPassword} />
        </section>
        <section className={card}>
          <h2 className="font-semibold text-foreground">แจ้งเตือนทาง LINE</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            รับแจ้งเตือนงาน ข้อเสนอราคา ข้อความ และการชำระเงินผ่าน LINE Official Account ของ SermindTech
          </p>
          <LineSettings linkedAt={user.lineLinkedAt ?? null} enabled={LINE_LIVE} />
        </section>
        {user.role === "technician" && (
          <section className={card}>
            <h2 className="font-semibold text-foreground">ข้อมูลช่าง</h2>
            <p className="mt-1 text-sm text-muted-foreground">การศึกษา ทักษะ ใบรับรอง และพื้นที่ให้บริการ</p>
            <Link href="/profile/edit" className="mt-3 inline-flex font-semibold text-primary hover:underline">
              แก้ไขโปรไฟล์ช่าง
            </Link>
          </section>
        )}
        <section className="rounded-2xl border border-red-200 bg-card p-5 shadow-sm sm:p-6" aria-labelledby="close-title">
          <h2 id="close-title" className="font-semibold text-destructive">
            ปิดบัญชี
          </h2>
          <ul className="mb-4 mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>ต้องไม่มีงานที่กำลังดำเนินการ{user.role === "technician" ? " และถอนเงินในกระเป๋าออกหมดแล้ว" : ""}</li>
            <li>งานที่ยังเปิดรับจะถูกยกเลิก และข้อเสนอที่รอลูกค้าเลือกจะถูกถอน</li>
            <li>
              เข้าสู่ระบบไม่ได้ทันที ข้อมูลส่วนตัว ไฟล์ และรูปจะถูกลบภายใน 90 วัน ส่วนประวัติการเงินเก็บไว้ตามกฎหมายโดยไม่ระบุชื่อ (
              <Link href="/privacy" className="font-semibold text-primary hover:underline">
                นโยบายความเป็นส่วนตัว
              </Link>
              )
            </li>
            <li>ยกเลิกการปิดบัญชีไม่ได้</li>
          </ul>
          <CloseAccountForm />
        </section>
      </main>
    </div>
  );
}
