"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { STAFF, TODAY, type StaffId } from "@/data/salon";
import { formatDayMonth, weekdayOf } from "@/lib/dates";
import { SignOutButton } from "../account/sign-out-button";

const SECTIONS: readonly { href: Route; label: string }[] = [
  { href: "/moj-dzien", label: "Dziś" },
  { href: "/moj-dzien/grafik", label: "Grafik" },
  { href: "/moj-dzien/urlop", label: "Urlop" },
];

type PhoneFrameProps = {
  staffId: StaffId;
  title: string;
  note?: string | null;
  children: ReactNode;
};

export function PhoneFrame({ staffId, title, note, children }: PhoneFrameProps) {
  const pathname = usePathname();

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col">
      <main className="flex flex-1 flex-col">
        <div className="flex flex-col gap-1.5 px-5 pt-5 pb-3.5">
          <div className="-my-2.5 flex items-center justify-between gap-4 text-muted">
            <span>
              {STAFF[staffId].name}, {weekdayOf(TODAY).name} {formatDayMonth(TODAY)}
            </span>
            <SignOutButton />
          </div>
          <h1 className="display text-[38px] leading-none tracking-[-0.03em]">{title}</h1>
        </div>
        {children}
      </main>
      <p role="status" className="bg-booked px-5 py-3 font-semibold empty:hidden">
        {note}
      </p>
      <nav
        aria-label="Menu"
        className="grid grid-cols-3 border-t-[1.5px] border-line bg-white px-3 pt-2 pb-6"
      >
        {SECTIONS.map(({ href, label }) => {
          const isCurrent = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              aria-current={isCurrent ? "page" : undefined}
              className={`flex min-h-12 items-center justify-center rounded-lg ${isCurrent ? "bg-tint font-bold" : "font-semibold"}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
