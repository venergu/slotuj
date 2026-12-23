"use client";

import { useState, type ReactNode } from "react";
import { SERVICES, STAFF, TODAY, type StaffId } from "@/data/salon";
import { formatDayMonth, weekdayOf } from "@/lib/dates";
import { formatDuration, formatTime } from "@/lib/time";
import { SignOutButton } from "../account/sign-out-button";
import type { Visit } from "../calendar/visit";
import { markFinished } from "./actions";
import { buildAgenda, type AgendaItem } from "./agenda";

const LATER_SECTIONS = ["Grafik", "Urlop"];

type MyDayScreenProps = { staffId: StaffId; visits: readonly Visit[] };

export function MyDayScreen({ staffId, visits }: MyDayScreenProps) {
  const [closedIds, setClosedIds] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);

  const agenda = buildAgenda({
    visits,
    date: TODAY,
    staffId,
    closedIds,
  });

  async function finish(visit: Visit) {
    setClosedIds((ids) => new Set([...ids, visit.id]));
    setNote(`Wizyta zakończona: ${visit.client}.`);

    const saved = await markFinished(visit.id).catch(() => false);

    if (saved) return;

    setClosedIds((ids) => new Set([...ids].filter((id) => id !== visit.id)));
    setNote("Nie udało się zapisać zakończenia wizyty. Spróbuj jeszcze raz.");
  }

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
          <h1 className="display text-[38px] leading-none tracking-[-0.03em]">Mój dzień</h1>
        </div>
        <ul className="flex flex-1 flex-col gap-2 px-5 pb-4">
          {agenda.map((item) => (
            <AgendaRow
              key={`${item.kind}-${item.range.start}`}
              item={item}
              onFinish={finish}
              onCall={() => setNote("To demo, więc numery klientów są ukryte.")}
            />
          ))}
        </ul>
      </main>
      <p role="status" className="bg-booked px-5 py-3 font-semibold empty:hidden">
        {note}
      </p>
      <nav
        aria-label="Menu"
        className="grid grid-cols-3 border-t-[1.5px] border-line bg-white px-3 pt-2 pb-6"
      >
        <a
          href="#"
          aria-current="page"
          className="flex min-h-12 items-center justify-center rounded-lg bg-tint font-bold"
        >
          Dziś
        </a>
        {LATER_SECTIONS.map((section) => (
          <button
            key={section}
            type="button"
            onClick={() => setNote(`${section} nie jest jeszcze gotowy w demo.`)}
            className="min-h-12 font-semibold"
          >
            {section}
          </button>
        ))}
      </nav>
    </div>
  );
}

type AgendaRowProps = {
  item: AgendaItem;
  onFinish: (visit: Visit) => void;
  onCall: () => void;
};

function AgendaRow({ item, onFinish, onCall }: AgendaRowProps) {
  const isCurrent = item.kind === "current";

  return (
    <li className={`grid grid-cols-[56px_1fr] gap-3 ${isCurrent ? "items-start" : "items-center"}`}>
      <span className={`font-semibold tabular-nums ${isCurrent ? "pt-4" : ""}`}>
        {formatTime(item.range.start)}
      </span>
      <AgendaCard item={item} onFinish={onFinish} onCall={onCall} />
    </li>
  );
}

function AgendaCard({ item, onFinish, onCall }: AgendaRowProps) {
  switch (item.kind) {
    case "break":
      return (
        <PlainCard look="border-transparent text-muted" title="Przerwa">
          do {formatTime(item.range.end)}
        </PlainCard>
      );

    case "free": {
      const minutes = item.range.end - item.range.start;

      return (
        <div className="rounded-[10px_10px_3px_3px] bg-lamp px-4 py-2 font-semibold">
          Wolne okienko, {minutes === 60 ? "godzina" : formatDuration(minutes)}
        </div>
      );
    }

    case "finished":
      return (
        <PlainCard look="border-transparent text-muted" title={item.visit.client}>
          {SERVICES[item.visit.serviceId].name}, zakończona
        </PlainCard>
      );

    case "upcoming": {
      const service = SERVICES[item.visit.serviceId];

      return (
        <PlainCard look="border-line bg-white" title={item.visit.client}>
          {service.name}, {service.minutes} min
        </PlainCard>
      );
    }

    case "current": {
      const service = SERVICES[item.visit.serviceId];

      return (
        <div className="flex flex-col gap-3 rounded-[10px] bg-wall p-4 text-white">
          <div className="flex flex-col">
            <span className="text-[14px] text-hush">Teraz, do {formatTime(item.range.end)}</span>
            <strong className="text-[20px]">{item.visit.client}</strong>
            <span>
              {service.name}, {service.price} zł
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onFinish(item.visit)}
              className="min-h-11 flex-1 rounded-lg bg-white font-bold text-ink"
            >
              Zakończ wizytę
            </button>
            <button
              type="button"
              onClick={onCall}
              className="min-h-11 rounded-lg border-[1.5px] border-white px-3.5 font-bold"
            >
              Zadzwoń
            </button>
          </div>
        </div>
      );
    }

    default: {
      const unhandled: never = item;
      return unhandled;
    }
  }
}

type PlainCardProps = { look: string; title: string; children: ReactNode };

function PlainCard({ look, title, children }: PlainCardProps) {
  return (
    <div className={`flex flex-col rounded-[10px] border-[1.5px] px-4 py-[9px] leading-[1.3] ${look}`}>
      <strong>{title}</strong>
      <span className="text-[14px]">{children}</span>
    </div>
  );
}
