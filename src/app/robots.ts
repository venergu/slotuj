import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const PRIVATE = ["/api/", "/konto", "/moj-dzien", "/panel/", "/zaproszenie/", "/haslo", "/mail"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
