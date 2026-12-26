import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FormLoading } from "@/components/loading";
import { StepBar } from "@/components/step-bar";
import { AccountFrame } from "@/features/account/entry-frame";
import { SignOutButton } from "@/features/account/sign-out-button";
import { SignUpForm } from "@/features/account/sign-up-form";
import { OpenSalonForm } from "@/features/salon/open-salon-form";
import { HOME } from "@/lib/roles";
import { hasClientVisits } from "@/server/claim-visits";
import { getUser } from "@/server/session";

export const metadata: Metadata = { title: "Załóż salon" };

const OPENING_STEPS = [{ label: "Twoje konto" }, { label: "Salon" }, { label: "Publikacja" }];

export default function OpenSalonPage() {
  return (
    <AccountFrame
      heading="Załóż salon"
      lead="Dostaniesz kalendarz, cennik i grafik, a klienci zarezerwują wizytę o każdej porze."
    >
      <Suspense fallback={<FormLoading />}>
        <Steps />
      </Suspense>
    </AccountFrame>
  );
}

async function Steps() {
  const user = await getUser();

  if (!user) {
    return (
      <section className="flex flex-col gap-4">
        <StepBar steps={OPENING_STEPS} current={0} />
        <h2 className="text-[20px] font-bold">Najpierw Twoje konto</h2>
        <SignUpForm goTo="/zaloz-salon" signIn="/logowanie?cel=salon" />
      </section>
    );
  }

  if (user.role !== "client") redirect(HOME[user.role]);

  if (await hasClientVisits(user.id)) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>
          Na koncie {user.email} masz wizyty jako klient. Dla salonu załóż osobne konto, na inny
          e-mail.
        </p>
        <SignOutButton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <StepBar steps={OPENING_STEPS} current={1} />
      <OpenSalonForm ownerName={user.name} />
    </div>
  );
}
