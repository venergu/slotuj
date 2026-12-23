"use client";

import { buttonClass } from "@/components/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-start gap-5 px-6 py-14">
      <h1 className="display text-[38px] leading-none tracking-[-0.03em]">Coś poszło nie tak</h1>
      <p className="text-[18px]">Nie udało się wczytać danych. Spróbuj za chwilę.</p>
      <button type="button" onClick={retry} className={buttonClass({ variant: "wall" })}>
        Spróbuj jeszcze raz
      </button>
    </main>
  );
}
