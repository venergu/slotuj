import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { StaffId } from "@/data/salon";
import { HOME } from "@/lib/roles";
import { auth } from "./auth";

type Owner = { role: "owner"; name: string };
type Employee = { role: "employee"; name: string; staffId: StaffId };

export const getUser = cache(async (): Promise<Owner | Employee | null> => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) return null;

  const { name, role, staffId } = session.user;

  if (role === "owner") return { role, name };

  return staffId ? { role: "employee", name, staffId } : null;
});

export async function requireOwner(): Promise<Owner> {
  const user = await getUser();

  if (!user) redirect("/");
  if (user.role !== "owner") redirect(HOME[user.role]);

  return user;
}

export async function requireEmployee(): Promise<Employee> {
  const user = await getUser();

  if (!user) redirect("/");
  if (user.role !== "employee") redirect(HOME[user.role]);

  return user;
}
