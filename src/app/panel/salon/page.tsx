import type { Metadata } from "next";
import { PasswordForm } from "@/features/account/password-form";
import { SettingsScreen } from "@/features/salon/settings-screen";
import { loadSettings } from "@/server/salon";
import { requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Salon" };

export default async function SettingsPage() {
  const { salonId, shared } = await requireOwner();

  return (
    <SettingsScreen
      settings={await loadSettings(salonId)}
      shared={shared}
      password={<PasswordForm />}
    />
  );
}
