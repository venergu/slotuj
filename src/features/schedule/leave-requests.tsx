import type { Route } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/button";
import { CardHeading } from "@/components/panel-heading";
import { nameOf, type TeamMember } from "../salon/plan";
import { describeBlocking, describeLeave, type LeaveRequest, type LeaveStatus } from "./schedule";

type LeaveRequestsProps = {
  team: readonly TeamMember[];
  leaves: readonly LeaveRequest[];
  pending: boolean;
  onDecide: (id: string, status: LeaveStatus) => void;
};

export function LeaveRequests({ team, leaves, pending, onDecide }: LeaveRequestsProps) {
  return (
    <section className="min-w-0 flex-[1.8_1_min(520px,100%)] rounded-[10px] bg-white px-6 pt-6 pb-2">
      <CardHeading>Prośby o urlop</CardHeading>
      {leaves.length === 0 && (
        <p className="mt-4 border-t border-line-soft py-[18px] text-muted">
          Nikt teraz nie prosi o urlop.
        </p>
      )}
      <ul className="mt-4 empty:hidden">
        {leaves.map((leave) => {
          const isBlocked = leave.blocking.length > 0;

          return (
            <li
              key={leave.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line-soft py-[18px]"
            >
              <div className="flex flex-[1_1_280px] flex-col">
                <strong className="text-[17px]">{nameOf(team, leave.staffId)}</strong>
                <span>{describeLeave(leave)}</span>
                {leave.status === "pending" && (
                  <span className={isBlocked ? "font-semibold text-alarm-text" : "text-muted"}>
                    {isBlocked
                      ? describeBlocking(leave.blocking.length)
                      : "Nikt nie jest jeszcze zapisany"}
                  </span>
                )}
              </div>
              <RequestActions
                leave={leave}
                pending={pending}
                onDecide={(status) => onDecide(leave.id, status)}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type RequestActionsProps = {
  leave: LeaveRequest;
  pending: boolean;
  onDecide: (status: LeaveStatus) => void;
};

function RequestActions({ leave, pending, onDecide }: RequestActionsProps) {
  const quiet = buttonClass({ variant: "quiet" });
  const [firstBlocking] = leave.blocking;

  if (leave.status !== "pending") {
    return (
      <div className="flex items-center gap-4">
        <strong role="status">{leave.status === "approved" ? "Zatwierdzony" : "Odrzucony"}</strong>
        <button
          type="button"
          disabled={pending}
          onClick={() => onDecide("pending")}
          className={quiet}
        >
          Cofnij
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      {firstBlocking ? (
        <Link href={`/panel/kalendarz?dzien=${firstBlocking.date}` as Route} className={quiet}>
          Przełóż wizyty
        </Link>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => onDecide("approved")}
          className={`${buttonClass({ variant: "wall" })} px-5`}
        >
          Zatwierdź
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => onDecide("rejected")}
        className={quiet}
      >
        Odrzuć
      </button>
    </div>
  );
}
