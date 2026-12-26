import type { Metadata, Route } from "next";
import { Suspense } from "react";
import { FormLoading } from "@/components/loading";
import { AccountForm } from "@/features/account/account-form";
import { AccountFrame } from "@/features/account/entry-frame";
import { describeGoogleProblem } from "@/features/account/google";
import { isInvitationToken } from "@/lib/invitation-token";

export const metadata: Metadata = { title: "Logowanie", referrer: "no-referrer" };

type PageInput = PageProps<"/logowanie">;

export default function SignInPage({ searchParams }: PageInput) {
  return (
    <AccountFrame heading="Zaloguj się" lead="Po zalogowaniu zobaczysz swoje wizyty.">
      <Suspense fallback={<FormLoading />}>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </AccountFrame>
  );
}

type Search = Awaited<PageInput["searchParams"]>;
type Paths = { clientGoesTo?: Route; signIn?: Route };

function choosePaths({ cel, zaproszenie }: Search): Paths {
  if (isInvitationToken(zaproszenie)) {
    return {
      clientGoesTo: `/zaproszenie/${zaproszenie}`,
      signIn: `/logowanie?zaproszenie=${zaproszenie}`,
    };
  }

  return cel === "salon" ? { clientGoesTo: "/zaloz-salon", signIn: "/logowanie?cel=salon" } : {};
}

async function SignIn({ searchParams }: Pick<PageInput, "searchParams">) {
  const search = await searchParams;

  return <AccountForm {...choosePaths(search)} problem={describeGoogleProblem(search.error)} />;
}
