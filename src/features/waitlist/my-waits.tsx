"use client";

import Link from "next/link";
import type { Route } from "next";
import { buttonClass } from "@/components/button";
import { Notice } from "@/components/notice";
import { formatLongDay } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import { useSaved } from "@/lib/use-saved";
import { stopWaiting } from "./actions";
import { describePart, slotPath, type MyWait } from "./wait";

const SHOWN_STARTS = 3;

export function MyWaits({ waits }: { waits: readonly MyWait[] }) {
  const { data, problem, pending, save } = useSaved(waits);

  if (data.length === 0) return null;

  return (
    <section aria-labelledby="czekasz-heading" className="flex flex-col gap-4">
      <h2 id="czekasz-heading" className="text-[20px] font-bold">
        Czekasz na okienko
      </h2>
      <div role="status" className="empty:hidden">
        {problem && <Notice tone="bad">{problem}</Notice>}
      </div>
      <ul className="flex flex-col">
        {data.map((wait) => (
          <Wait
            key={wait.id}
            wait={wait}
            pending={pending}
            onStop={() => save(() => stopWaiting(wait.id))}
          />
        ))}
      </ul>
    </section>
  );
}

type WaitProps = { wait: MyWait; pending: boolean; onStop: () => void };

function Wait({ wait, pending, onStop }: WaitProps) {
  const { serviceName, staffName, salon, date, part, free } = wait;
  const [start, ...others] = free.slice(0, SHOWN_STARTS);
  const isLit = start !== undefined;

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line-soft py-4">
      <span className="flex min-w-0 flex-[1_1_300px] items-center gap-4">
        <span
          aria-hidden="true"
          className={`display flex h-[68px] w-[84px] flex-none items-end justify-center rounded-[24px_24px_3px_3px] pb-2 text-[26px] leading-none tracking-[-0.04em] tabular-nums ${isLit ? "bg-lamp" : "bg-wall"}`}
        >
          {isLit && formatTime(start)}
        </span>
        <span className="min-w-0">
          <strong>{serviceName}</strong>, {staffName ?? "ktokolwiek"}, {salon.name}
          <span className="block text-[15px] text-muted">
            {formatLongDay(date)}, {describePart(part)}
          </span>
          <span className={`block text-[15px] ${isLit ? "font-semibold" : "text-muted"}`}>
            {isLit
              ? `Zwolniło się: ${[start, ...others].map(formatTime).join(", ")}`
              : "Jeszcze nic się nie zwolniło"}
          </span>
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {isLit && (
          <Link href={slotPath(wait, start) as Route} className={buttonClass({ variant: "wall" })}>
            Zarezerwuj {formatTime(start)}
          </Link>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={onStop}
          aria-label={`Nie czekam: ${serviceName}, ${formatLongDay(date)}`}
          className="min-h-11 font-semibold underline underline-offset-[3px] disabled:opacity-60"
        >
          Nie czekam
        </button>
      </span>
    </li>
  );
}
