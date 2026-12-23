import type { Metadata } from "next";
import { PRODUCT_NAME } from "@/data/salon";
import { AccountForm } from "@/features/account/account-form";
import { DemoEntry } from "@/features/account/demo-entry";

export const metadata: Metadata = { title: "Logowanie i demo" };

const LIT_WINDOWS = new Set([2, 5, 8, 9, 13, 17, 19, 24, 26, 29, 33, 34, 40]);
const WINDOWS = Array.from({ length: 42 }, (_, index) => LIT_WINDOWS.has(index));

export default function EntryPage() {
  return (
    <div className="flex min-h-dvh flex-wrap">
      <div className="flex min-w-0 flex-[1.15_1_min(420px,100%)] flex-col gap-9 bg-wall px-[clamp(24px,4vw,56px)] pt-12 text-white">
        <div className="flex flex-col gap-2.5">
          <span className="display text-[clamp(64px,9vw,120px)] leading-[.9] tracking-[-0.05em]">
            {PRODUCT_NAME}
          </span>
          <p className="max-w-[26em] text-[20px] text-pretty text-hush-strong">
            Rezerwacje wizyt dla barbera, kosmetyczki i warsztatu. Klient widzi wolne okienka, firma
            widzi cały dzień.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="mb-16 grid min-h-[300px] flex-1 auto-rows-[minmax(52px,1fr)] grid-cols-7 gap-3"
        >
          {WINDOWS.map((lit, index) => (
            <div
              key={index}
              className={`rounded-[10px_10px_2px_2px] ${lit ? "bg-lamp" : "bg-unlit"}`}
            />
          ))}
        </div>
      </div>

      <main className="flex min-w-0 flex-[1_1_min(420px,100%)] flex-col justify-center gap-8 px-[clamp(24px,5vw,72px)] py-12">
        <section className="flex flex-col gap-3">
          <h1 className="display mb-1 text-[44px] leading-none tracking-[-0.03em]">
            Wejdź jako demo
          </h1>
          <p className="mb-2 text-muted">Bez zakładania konta. Wybierz, kim chcesz być.</p>
          <DemoEntry />
        </section>
        <AccountForm />
      </main>
    </div>
  );
}
