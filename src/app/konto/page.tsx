import type { Metadata } from "next";
import { ClientAccount } from "@/features/account/client-account";
import { clock } from "@/lib/clock";
import { canSendEmails } from "@/server/email";
import { hasPassword, requireClient } from "@/server/session";
import { loadClientVisits } from "@/server/visits";
import { loadMyWaits } from "@/server/waitlist";

export const metadata: Metadata = { title: "Moje wizyty" };

export default async function AccountPage({ searchParams }: PageProps<"/konto">) {
  const [client, { error }] = await Promise.all([requireClient(), searchParams]);

  return (
    <ClientAccount
      name={client.name}
      email={client.email}
      needsCheck={!client.emailVerified && canSendEmails()}
      linkFailed={error !== undefined}
      shared={client.shared}
      hasPassword={await hasPassword(client.id)}
      visits={await loadClientVisits(client.id)}
      waits={await loadMyWaits(client.id)}
      now={clock()}
    />
  );
}
