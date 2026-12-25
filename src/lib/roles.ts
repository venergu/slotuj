import type { Route } from "next";

const ROLES = ["owner", "employee", "client"] as const;

export type Role = (typeof ROLES)[number];

export const HOME: Record<Role, Route> = {
  owner: "/panel/kalendarz",
  employee: "/moj-dzien",
  client: "/konto",
};

export function toRole(value: unknown): Role | null {
  return ROLES.find((role) => role === value) ?? null;
}
