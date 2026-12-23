import { simplify } from "./polish";

const LONGEST_SLUG = 60;

export function toSlug(text: string): string {
  const slug = simplify(text)
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, LONGEST_SLUG)
    .replace(/^-+|-+$/g, "");

  return slug || "salon";
}
