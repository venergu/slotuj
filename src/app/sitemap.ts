import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { siteUrl } from "@/lib/site";
import { listPublishedIds } from "@/server/salon";

const PAGES = ["/", "/demo", "/zaloz-salon"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await io();

  const salons = (await listPublishedIds()).map((id) => `/salon/${id}`);

  return [...PAGES, ...salons].map((path) => ({ url: siteUrl(path) }));
}
