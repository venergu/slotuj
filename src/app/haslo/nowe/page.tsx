import type { Metadata } from "next";
import { Suspense } from "react";
import { FormLoading } from "@/components/loading";
import { AccountFrame } from "@/features/account/entry-frame";
import { NewPasswordForm } from "@/features/account/new-password-form";

export const metadata: Metadata = { title: "Ustaw nowe hasło", referrer: "no-referrer" };

type PageInput = PageProps<"/haslo/nowe">;

export default function NewPasswordPage({ searchParams }: PageInput) {
  return (
    <AccountFrame
      heading="Ustaw nowe hasło"
      lead="Po zmianie trzeba będzie zalogować się od nowa na wszystkich urządzeniach."
    >
      <Suspense fallback={<FormLoading />}>
        <WithToken searchParams={searchParams} />
      </Suspense>
    </AccountFrame>
  );
}

async function WithToken({ searchParams }: Pick<PageInput, "searchParams">) {
  const { token } = await searchParams;

  return <NewPasswordForm token={typeof token === "string" ? token : ""} />;
}
