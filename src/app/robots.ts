import { MetadataRoute } from "next";
import { APP_CONFIG } from "@/config/app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard/", "/admin/", "/account/", "/api/"],
    },
    sitemap: `${APP_CONFIG.url}/sitemap.xml`,
  };
}
