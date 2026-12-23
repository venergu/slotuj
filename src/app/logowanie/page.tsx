import type { Metadata, Route } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { AccountForm } from "@/features/account/account-form";
import { AccountFrame } from "@/features/account/entry-frame";
import { isInvitationToken } from "@/lib/invitation-token";

export const metadata: Metadata = { title: "Logowanie", referrer: "no-referrer" };

type PageInput = PageProps<"/logowanie">;

export default function SignInPage({ searchParams }: PageInput) {
  return (
    <AccountFrame heading="Zaloguj się" lead="Po zalogowaniu zobaczysz swoje wizyty.">
      <Suspense fallback={<Loading />}>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </AccountFrame>
  );
}

type Search = Awaited<PageInput["searchParams"]>;

function chooseTarget({ cel, zaproszenie }: Search): Route | undefined {
  if (isInvitationToken(zaproszenie)) return `/zaproszenie/${zaproszenie}`;

  return cel === "salon" ? "/zaloz-salon" : undefined;
}

async function SignIn({ searchParams }: Pick<PageInput, "searchParams">) {
  return <AccountForm clientGoesTo={chooseTarget(await searchParams)} />;
}
