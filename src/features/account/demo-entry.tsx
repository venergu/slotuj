"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { enterDemo } from "./actions";

const card =
  "flex min-h-[72px] w-full items-center justify-between gap-4 rounded-lg bg-lamp px-5 py-3 text-left hover:bg-lamp-bright";

const ROLES = [
  {
    role: "owner",
    name: "Właścicielka",
    description: "Kalendarz, usługi, grafik i przychody",
  },
  { role: "employee", name: "Pracownik", description: "Własne wizyty na dziś, w telefonie" },
  { role: "client", name: "Klient", description: "Moje wizyty, przekładanie i opinie" },
] as const;

export function DemoEntry() {
  const [problem, enter, pending] = useActionState(enterDemo, null);
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <>
      <form action={enter} className="flex flex-col gap-3">
        {ROLES.map(({ role, name, description }) => {
          const isOpening = pending && role === chosen;

          return (
            <button
              key={role}
              type="submit"
              name="role"
              value={role}
              disabled={pending}
              onClick={() => setChosen(role)}
              className={`${card} ${isOpening ? "" : "disabled:opacity-50"}`}
            >
              <RoleCard name={name} description={isOpening ? "Otwieram…" : description} />
            </button>
          );
        })}
      </form>
      <Link href="/" className={card}>
        <RoleCard name="Gość" description="Wybór salonu i rezerwacja bez konta" />
      </Link>
      <p role="status" className="font-semibold text-alarm-ink empty:hidden">
        {problem}
      </p>
    </>
  );
}

function RoleCard({ name, description }: { name: string; description: string }) {
  return (
    <>
      <span className="flex flex-col">
        <strong className="text-[18px]">{name}</strong>
        <span>{description}</span>
      </span>
      <svg
        aria-hidden="true"
        width="22"
        height="22"
        viewBox="0 0 22 22"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 11h14M12 5l6 6-6 6" />
      </svg>
    </>
  );
}
