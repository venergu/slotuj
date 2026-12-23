"use client";

import { useState } from "react";
import type { StaffId } from "@/data/salon";
import type { Moment } from "@/lib/clock";
import { formatDuration, formatTime } from "@/lib/time";
import { useClock } from "@/lib/use-clock";
import type { Visit } from "../calendar/visit";
import type { SalonPlan } from "../salon/plan";
import { markFinished } from "./actions";
import { buildAgenda, type AgendaItem } from "./agenda";
import { PhoneFrame } from "./phone-frame";
import { PlainCard } from "./plain-card";

type MyDayScreenProps = {
  name: string;
  staffId: StaffId;
  plan: SalonPlan;
  visits: readonly Visit[];
  now: Moment;
};

export function MyDayScreen(props: MyDayScreenProps) {
  const { name, staffId, plan, visits } = props;
  const { date } = props.now;
  const now = useClock(props.now);
  const [closedIds, setClosedIds] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);

  const agenda = buildAgenda({ plan, visits, date, staffId, closedIds, now });

  async function finish(visit: Visit) {
    setClosedIds((ids) => new Set([...ids, visit.id]));
    setNote(`Wizyta zakończona: ${visit.client}.`);

    const saved = await markFinished(visit.id).catch(() => false);

    if (saved) return;

    setClosedIds((ids) => new Set([...ids].filter((id) => id !== visit.id)));
    setNote("Nie udało się zapisać zakończenia wizyty. Spróbuj jeszcze raz.");
  }

  return (
    <PhoneFrame name={name} title="Mój dzień" today={date} note={note}>
      {agenda.length === 0 && <p className="px-5 text-muted">Dziś masz wolne.</p>}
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
    </PhoneFrame>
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
          {item.visit.serviceName}, zakończona
        </PlainCard>
      );

    case "upcoming":
      return (
        <PlainCard look="border-line bg-white" title={item.visit.client}>
          {item.visit.serviceName}, {item.range.end - item.range.start} min
        </PlainCard>
      );

    case "current":
      return (
        <div className="flex flex-col gap-3 rounded-[10px] bg-wall p-4 text-white">
          <div className="flex flex-col">
            <span className="text-[14px] text-hush">Teraz, do {formatTime(item.range.end)}</span>
            <strong className="text-[20px]">{item.visit.client}</strong>
            <span>
              {item.visit.serviceName}, {item.visit.price} zł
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

    default: {
      const unhandled: never = item;
      return unhandled;
    }
  }
}
