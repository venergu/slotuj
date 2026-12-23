import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { AccountForm } from "@/features/account/account-form";
import { AccountFrame } from "@/features/account/entry-frame";

export const metadata: Metadata = { title: "Logowanie" };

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

async function SignIn({ searchParams }: Pick<PageInput, "searchParams">) {
  const { cel } = await searchParams;

  return <AccountForm clientGoesTo={cel === "salon" ? "/zaloz-salon" : undefined} />;
}
