import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { buttonClass } from "@/components/button";
import { SiteHeader } from "@/components/site-header";
import { CatalogueLoading } from "@/features/catalogue/catalogue-loading";
import { CatalogueScreen } from "@/features/catalogue/catalogue-screen";
import { clock } from "@/lib/clock";
import { HOME } from "@/lib/roles";
import { loadCatalogue } from "@/server/catalogue";
import { getUser } from "@/server/session";

const headerLink = "inline-flex min-h-11 items-center font-semibold underline underline-offset-[3px]";

export default function CataloguePage() {
  return (
    <>
      <SiteHeader>
        <Suspense>
          <AccountLink />
        </Suspense>
      </SiteHeader>
      <main>
        <div className="bg-wall text-white">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-5 pt-8 pb-7 md:px-6 md:pt-14">
            <h1 className="display text-[48px] leading-[.95] tracking-[-0.04em] text-balance md:text-[80px]">
              Znajdź wolne okienko
            </h1>
            <p className="max-w-[34em] text-[18px] text-pretty text-hush-strong">
              Fryzjer, barber, paznokcie albo masaż. Zapalone okienka to wolne terminy w sześciu
              najbliższych dniach.
            </p>
          </div>
        </div>
        <Suspense fallback={<CatalogueLoading />}>
          <Salons />
        </Suspense>
      </main>
      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-t-[1.5px] border-line px-5 py-8 md:px-6">
        <p className="text-[18px]">
          <strong>Prowadzisz salon?</strong> Dodaj go do katalogu albo najpierw zobacz panel na
          przykładowych danych.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/zaloz-salon" className={buttonClass({ variant: "wall" })}>
            Załóż salon
          </Link>
          <Link href="/demo" className={buttonClass({ variant: "outline" })}>
            Otwórz demo
          </Link>
        </div>
      </footer>
    </>
  );
}

async function Salons() {
  await io();

  return <CatalogueScreen cards={await loadCatalogue()} today={clock().date} />;
}

async function AccountLink() {
  const user = await getUser();

  if (!user) {
    return (
      <Link href="/logowanie" className={headerLink}>
        Zaloguj się
      </Link>
    );
  }

  return (
    <Link href={HOME[user.role]} className={headerLink}>
      {user.role === "client" ? "Moje wizyty" : "Mój panel"}
    </Link>
  );
}
