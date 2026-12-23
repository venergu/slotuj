import type { Metadata } from "next";
import { PasswordSettings } from "@/features/account/password-settings";
import { SettingsScreen } from "@/features/salon/settings-screen";
import { loadSettings } from "@/server/salon";
import { hasPassword, requireOwner } from "@/server/session";

export const metadata: Metadata = { title: "Salon" };

export default async function SettingsPage() {
  const { id, salonId, shared } = await requireOwner();

  return (
    <SettingsScreen
      settings={await loadSettings(salonId)}
      shared={shared}
      password={<PasswordSettings hasPassword={await hasPassword(id)} />}
    />
  );
}
