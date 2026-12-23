import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/admin", "/board", "/dashboard", "/jobs", "/notifications", "/profile", "/technicians", "/apply", "/verify", "/wallet"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
