import type { Metadata } from "next";
import { ClientAccount } from "@/features/account/client-account";
import { canSendEmails } from "@/server/email";
import { requireClient } from "@/server/session";
import { loadClientVisits } from "@/server/visits";

export const metadata: Metadata = { title: "Moje wizyty" };

export default async function AccountPage({ searchParams }: PageProps<"/konto">) {
  const [client, { error }] = await Promise.all([requireClient(), searchParams]);

  return (
    <ClientAccount
      name={client.name}
      email={client.email}
      needsCheck={!client.emailVerified && canSendEmails()}
      linkFailed={error !== undefined}
      visits={await loadClientVisits(client.id)}
    />
  );
}
