import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/button";
import { CardHeading } from "@/components/panel-heading";
import { STAFF, type StaffId } from "@/data/salon";

type LeaveRequest = {
  staffId: StaffId;
  when: string;
  blockedBy: string | null;
};

type Decision = "approved" | "rejected";

const REQUESTS: readonly LeaveRequest[] = [
  {
    staffId: "igor",
    when: "25 do 30 stycznia",
    blockedBy: "Trzy wizyty trzeba najpierw przełożyć",
  },
  { staffId: "marta", when: "Piątek 5 lutego", blockedBy: null },
];

export function LeaveRequests() {
  const [decisions, setDecisions] = useState<Partial<Record<StaffId, Decision>>>({});

  return (
    <section className="min-w-0 flex-[1.8_1_min(520px,100%)] rounded-[10px] bg-white px-6 pt-6 pb-2">
      <CardHeading>Prośby o urlop</CardHeading>
      <ul className="mt-4">
        {REQUESTS.map((request) => {
          const { staffId, when, blockedBy } = request;
          const decide = (decision?: Decision) =>
            setDecisions({ ...decisions, [staffId]: decision });

          return (
            <li
              key={staffId}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line-soft py-[18px]"
            >
              <div className="flex flex-[1_1_280px] flex-col">
                <strong className="text-[17px]">{STAFF[staffId].name}</strong>
                <span>{when}</span>
                <span className={blockedBy ? "font-semibold text-alarm-text" : "text-muted"}>
                  {blockedBy ?? "Nikt nie jest jeszcze zapisany"}
                </span>
              </div>
              <RequestActions
                decision={decisions[staffId]}
                blocked={blockedBy !== null}
                onDecide={decide}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type RequestActionsProps = {
  decision: Decision | undefined;
  blocked: boolean;
  onDecide: (decision?: Decision) => void;
};

function RequestActions({ decision, blocked, onDecide }: RequestActionsProps) {
  const quiet = buttonClass({ variant: "quiet" });

  if (decision) {
    return (
      <div className="flex items-center gap-4">
        <strong role="status">{decision === "approved" ? "Zatwierdzony" : "Odrzucony"}</strong>
        <button type="button" onClick={() => onDecide()} className={quiet}>
          Cofnij
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      {blocked ? (
        <Link href="/panel/kalendarz" className={quiet}>
          Przełóż wizyty
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onDecide("approved")}
          className={`${buttonClass({ variant: "wall" })} px-5`}
        >
          Zatwierdź
        </button>
      )}
      <button type="button" onClick={() => onDecide("rejected")} className={quiet}>
        Odrzuć
      </button>
    </div>
  );
}
