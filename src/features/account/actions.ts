"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_ACCOUNTS } from "@/data/demo-accounts";
import { HOME, type StaffRole } from "@/lib/roles";
import { auth } from "@/server/auth";

const DEMO_UNAVAILABLE = "Demo jest teraz wyłączone. Zaloguj się na swoje konto.";

export async function enterDemo(_previous: string | null, form: FormData): Promise<string> {
  const role: StaffRole = form.get("role") === "owner" ? "owner" : "employee";
  const password = process.env.DEMO_PASSWORD;

  if (!password) return DEMO_UNAVAILABLE;

  try {
    await auth.api.signInEmail({ body: { email: DEMO_ACCOUNTS[role].email, password } });
  } catch {
    return DEMO_UNAVAILABLE;
  }

  redirect(HOME[role]);
}

export async function leave(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });

  redirect("/");
}
