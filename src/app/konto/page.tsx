import type { Metadata } from "next";
import { ClientAccount } from "@/features/account/client-account";
import { requireClient } from "@/server/session";
import { loadVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Moje wizyty" };

export default async function AccountPage() {
  const { id, name, email } = await requireClient();

  return <ClientAccount name={name} email={email} visits={await loadVisits({ clientId: id })} />;
}
