import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { FormLoading } from "@/components/loading";
import { AccountFrame } from "@/features/account/entry-frame";
import { SignOutButton } from "@/features/account/sign-out-button";
import { SignUpForm } from "@/features/account/sign-up-form";
import { JoinSalon } from "@/features/salon/join-salon";
import { hasClientVisits } from "@/server/claim-visits";
import { findInvitation } from "@/server/invitations";
import { getUser } from "@/server/session";

export const metadata: Metadata = {
  title: "Zaproszenie do zespołu",
  referrer: "no-referrer",
  robots: { index: false },
};

type PageInput = PageProps<"/zaproszenie/[token]">;

export default function InvitationPage({ params }: PageInput) {
  return (
    <AccountFrame
      heading="Dołącz do zespołu"
      lead="Na telefonie zobaczysz swój dzień i grafik, a o urlop poprosisz bez dzwonienia."
    >
      <Suspense fallback={<FormLoading />}>
        <Steps params={params} />
      </Suspense>
    </AccountFrame>
  );
}

async function Steps({ params }: Pick<PageInput, "params">) {
  await io();

  const { token } = await params;
  const [invited, user] = await Promise.all([findInvitation(token), getUser()]);

  if (!invited) return <p>Ten link już nie działa. Poproś w salonie o nowy.</p>;

  const { staffName, salonName } = invited;
  const summary = (
    <p className="text-[20px] font-bold break-words">
      {salonName} zaprasza: {staffName}
    </p>
  );

  if (!user) {
    return (
      <>
        {summary}
        <SignUpForm goTo={`/zaproszenie/${token}`} signIn={`/logowanie?zaproszenie=${token}`} />
      </>
    );
  }

  if (user.role !== "client" || (await hasClientVisits(user.id))) {
    return (
      <div className="flex flex-col items-start gap-4">
        {summary}
        <p>
          {user.role === "client"
            ? `Na koncie ${user.email} masz wizyty jako klient.`
            : "To konto należy już do salonu."}{" "}
          Wyloguj się, otwórz link jeszcze raz i załóż osobne konto, na inny e-mail.
        </p>
        <SignOutButton />
      </div>
    );
  }

  return (
    <>
      {summary}
      <JoinSalon token={token} email={user.email} />
    </>
  );
}
