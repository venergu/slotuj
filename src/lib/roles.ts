import type { Route } from "next";

export type Role = "owner" | "employee";

export const HOME: Record<Role, Route> = {
  owner: "/panel/kalendarz",
  employee: "/moj-dzien",
};
