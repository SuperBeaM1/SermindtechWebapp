import type { MetadataRoute } from "next";
import { TOPICS } from "@/components/learn/topics";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/about", "/consult", "/register", "/login", "/terms", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, priority: p === "" ? 1 : 0.6 })),
    ...TOPICS.map((t) => ({ url: `${SITE_URL}/learn/${t.slug}`, priority: 0.5 })),
  ];
}
