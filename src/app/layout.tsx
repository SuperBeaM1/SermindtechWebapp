import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Noto_Sans_Lao, Noto_Sans_Myanmar } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const plexThai = IBM_Plex_Sans_Thai({
  variable: "--font-plex-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});
// Lao and Burmese scripts for the language switcher; loaded only when such text is on screen.
const notoLao = Noto_Sans_Lao({ variable: "--font-noto-lao", subsets: ["lao"], weight: ["400", "600", "700"], preload: false });
const notoMyanmar = Noto_Sans_Myanmar({ variable: "--font-noto-myanmar", subsets: ["myanmar"], weight: ["400", "600", "700"], preload: false });

const TITLE = "SermindTech | ศูนย์รวมช่าง เซอมายเทค บริการด้วยใจ ครบจบที่เดียว";
const DESCRIPTION = "บริการด้วยใจ ครบจบที่เดียว เรียกช่างรุ่นใหม่ที่ผ่านการยืนยันตัวตน ปลอดภัยด้วยระบบพักเงินกลาง จ่ายเมื่องานเสร็จ";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { type: "website", siteName: SITE_NAME, locale: "th_TH", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

// Structured data so search engines show "SermindTech" as the site name and the logo.
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, alternateName: ["เซอมายเทค", "ศูนย์รวมช่าง เซอมายเทค"], inLanguage: "th" },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: SITE_NAME,
      alternateName: "เซอมายเทค",
      url: SITE_URL,
      logo: `${SITE_URL}/logo-mark.png`,
      description: DESCRIPTION,
      sameAs: ["https://www.tiktok.com/@sermindtech", "https://line.me/R/ti/p/%40464ynekq"],
    },
  ],
};

export const viewport: Viewport = { themeColor: "#0b1026" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${plexThai.variable} ${notoLao.variable} ${notoMyanmar.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        {children}
      </body>
    </html>
  );
}
