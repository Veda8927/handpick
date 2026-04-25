import { MetadataRoute } from "next";
import { APP_CONFIG } from "@/config/app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${APP_CONFIG.url}`, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${APP_CONFIG.url}/browse`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${APP_CONFIG.url}/categories`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${APP_CONFIG.url}/join`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
  ];
}
