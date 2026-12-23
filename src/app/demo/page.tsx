import type { Metadata } from "next";
import Link from "next/link";
import { DemoEntry } from "@/features/account/demo-entry";
import { EntryFrame } from "@/features/account/entry-frame";

export const metadata: Metadata = { title: "Demo" };

export default function DemoPage() {
  return (
    <EntryFrame>
      <section className="flex flex-col gap-3">
        <h1 className="display mb-1 text-[44px] leading-none tracking-[-0.03em]">
          Wejdź jako demo
        </h1>
        <p className="mb-2 text-muted">Bez zakładania konta. Wybierz, kim chcesz być.</p>
        <DemoEntry />
      </section>
      <p className="border-t-[1.5px] border-line pt-7">
        Masz już konto?{" "}
        <Link href="/logowanie" className="font-semibold underline underline-offset-[3px]">
          Zaloguj się
        </Link>
      </p>
    </EntryFrame>
  );
}
