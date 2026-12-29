import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { listPublishedIds } from "@/server/salon";

export const dynamic = "force-dynamic";

const PAGES = ["/", "/demo", "/zaloz-salon"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const salons = (await listPublishedIds()).map((id) => `/salon/${id}`);

  return [...PAGES, ...salons].map((path) => ({ url: siteUrl(path) }));
}
