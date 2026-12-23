import type { Route } from "next";

export type Role = "owner" | "employee" | "client";
export type StaffRole = Exclude<Role, "client">;

export const HOME: Record<Role, Route> = {
  owner: "/panel/kalendarz",
  employee: "/moj-dzien",
  client: "/konto",
};
