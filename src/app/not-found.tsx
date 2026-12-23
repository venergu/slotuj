import Link from "next/link";
import { buttonClass } from "@/components/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-start gap-5 px-6 py-14">
      <h1 className="display text-[38px] leading-none tracking-[-0.03em]">Nie ma takiej strony</h1>
      <p className="text-[18px]">Adres jest błędny albo salon zniknął z Okienka.</p>
      <Link href="/" className={buttonClass({ variant: "wall" })}>
        Zobacz wszystkie salony
      </Link>
    </main>
  );
}
