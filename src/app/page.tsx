import type { Metadata } from "next";
import { AccountForm } from "@/features/account/account-form";
import { DemoEntry } from "@/features/account/demo-entry";
import { EntryFrame } from "@/features/account/entry-frame";

export const metadata: Metadata = { title: "Logowanie i demo" };

export default function EntryPage() {
  return (
    <EntryFrame>
      <section className="flex flex-col gap-3">
        <h1 className="display mb-1 text-[44px] leading-none tracking-[-0.03em]">
          Wejdź jako demo
        </h1>
        <p className="mb-2 text-muted">Bez zakładania konta. Wybierz, kim chcesz być.</p>
        <DemoEntry />
      </section>
      <section className="flex flex-col gap-4 border-t-[1.5px] border-line pt-7">
        <h2 className="text-[18px] font-bold">Mam już konto</h2>
        <AccountForm />
      </section>
    </EntryFrame>
  );
}
