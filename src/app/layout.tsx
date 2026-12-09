import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import "./globals.css";

const plexThai = IBM_Plex_Sans_Thai({
  variable: "--font-plex-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SermindTech | ศูนย์รวมช่าง เซอมายเทค บริการด้วยใจ ครบจบที่เดียว",
  description: "บริการด้วยใจ ครบจบที่เดียว เรียกช่างรุ่นใหม่ที่ผ่านการยืนยันตัวตน ปลอดภัยด้วยระบบพักเงินกลาง จ่ายเมื่องานเสร็จ",
};

export const viewport: Viewport = { themeColor: "#0b1026" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${plexThai.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
