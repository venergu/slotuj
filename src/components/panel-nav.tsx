"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SECTIONS: readonly { href: Route; label: string }[] = [
  { href: "/panel/kalendarz", label: "Kalendarz" },
  { href: "/panel/uslugi", label: "Usługi" },
  { href: "/panel/grafik", label: "Grafik" },
  { href: "/panel/statystyki", label: "Statystyki" },
  { href: "/panel/opinie", label: "Opinie" },
  { href: "/panel/salon", label: "Salon" },
];

export function PanelNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Panel firmy" className="flex flex-auto flex-wrap gap-1">
      {SECTIONS.map(({ href, label }) => {
        const isCurrent = pathname === href;

        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-lg px-4 font-semibold ${isCurrent ? "bg-white text-ink" : "text-white"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
