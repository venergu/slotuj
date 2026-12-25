import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { StaffId } from "@/data/salon";
import { HOME } from "@/lib/roles";
import { auth } from "./auth";
import { db } from "./db";

type Owner = { role: "owner"; id: string; name: string; salonId: string; shared: boolean };
type Employee = { role: "employee"; name: string; salonId: string; staffId: StaffId };
export type Client = {
  role: "client";
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  shared: boolean;
};

export const getUser = cache(async (): Promise<Owner | Employee | Client | null> => {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });

  if (!session) return null;

  const { id, name, email, emailVerified, role, salonId, staffId, shared } = session.user;

  if (role === "client") return { role, id, name, email, emailVerified, shared };

  if (!salonId) return null;
  if (role === "owner") return { role, id, name, salonId, shared };

  return staffId ? { role: "employee", name, salonId, staffId } : null;
});

export async function getClient(): Promise<Client | null> {
  const user = await getUser();

  return user?.role === "client" ? user : null;
}

export async function requireOwner(): Promise<Owner> {
  const user = await getUser();

  if (!user) redirect("/logowanie");
  if (user.role !== "owner") redirect(HOME[user.role]);

  return user;
}

export async function requireEmployee(): Promise<Employee> {
  const user = await getUser();

  if (!user) redirect("/logowanie");
  if (user.role !== "employee") redirect(HOME[user.role]);

  return user;
}

export async function requireClient(): Promise<Client> {
  const user = await getUser();

  if (!user) redirect("/logowanie");
  if (user.role !== "client") redirect(HOME[user.role]);

  return user;
}

export async function hasPassword(userId: string): Promise<boolean> {
  return (await db.account.count({ where: { userId, providerId: "credential" } })) > 0;
}
