import type { StaffId } from "@/data/salon";
import type { Moment } from "@/lib/clock";
import { mondayOf, type IsoDate } from "@/lib/dates";
import { firstNameOf } from "@/lib/names";
import type { TimeRange } from "@/lib/time";
import { nameOf, type SalonPlan, type Service } from "../salon/plan";
import { planChange, type Change } from "./changes";
import { isFinished } from "./planner";
import type { Visit } from "./visit";

export type NewVisit = {
  staffId: StaffId;
  gap: TimeRange;
  client: string;
  service: Service;
};

export type Panel =
  | { kind: "hint" }
  | { kind: "visit"; id: string }
  | { kind: "new"; draft: NewVisit };

type Message =
  | { kind: "error"; text: string }
  | { kind: "done"; text: string; undo: Change | null };

export type CalendarState = {
  plan: SalonPlan;
  date: IsoDate;
  visits: readonly Visit[];
  panel: Panel;
  message: Message | null;
};

export type CalendarAction =
  | { type: "showDay"; date: IsoDate }
  | { type: "selectVisit"; id: string }
  | { type: "startNew"; staffId: StaffId; gap: TimeRange }
  | { type: "editNew"; change: Partial<Pick<NewVisit, "client" | "service">> }
  | { type: "closeNew" }
  | { type: "change"; change: Change }
  | { type: "undo"; change: Change }
  | {
      type: "synced";
      date: IsoDate;
      visits: readonly Visit[];
      problem: string | null;
      plan?: SalonPlan;
    };

const HINT: Panel = { kind: "hint" };

export type CalendarStart = { plan: SalonPlan; visits: readonly Visit[]; date: IsoDate; now: Moment };

export function initialCalendar({ plan, visits, date, now }: CalendarStart): CalendarState {
  const selected = visits.find(
    (visit) =>
      visit.date === date &&
      date === now.date &&
      visit.client === "Michał Król" &&
      !isFinished(visit, now),
  );

  return {
    plan,
    date,
    visits,
    panel: selected ? { kind: "visit", id: selected.id } : HINT,
    message: null,
  };
}

export function servicesThatFit(
  { services }: SalonPlan,
  staffId: StaffId,
  { start, end }: TimeRange,
): Service[] {
  return services.filter(
    ({ staff, minutes, pauseAfter }) =>
      staff.includes(staffId) && minutes + pauseAfter <= end - start,
  );
}

function panelAfter(change: Change, panel: Panel): Panel {
  switch (change.kind) {
    case "add":
      return { kind: "visit", id: change.visit.id };

    case "cancel":
      return HINT;

    case "move":
      return panel;

    default: {
      const unhandled: never = change;
      return unhandled;
    }
  }
}

function applyChange(state: CalendarState, change: Change): CalendarState {
  const planned = planChange(state.plan, state.visits, change);

  if (!planned.ok) return { ...state, message: { kind: "error", text: planned.problem } };

  return {
    ...state,
    visits: planned.visits,
    panel: panelAfter(change, state.panel),
    message: { kind: "done", text: planned.text, undo: planned.undo },
  };
}

export function calendarReducer(state: CalendarState, action: CalendarAction): CalendarState {
  switch (action.type) {
    case "showDay":
      return { ...state, date: action.date, panel: HINT, message: null };

    case "selectVisit":
      return { ...state, panel: { kind: "visit", id: action.id } };

    case "startNew": {
      const { staffId, gap } = action;
      const [service] = servicesThatFit(state.plan, staffId, gap);

      if (!service) {
        const who = firstNameOf(nameOf(state.plan.team, staffId));
        const text = `Żadna usługa, którą robi ${who}, się tu nie zmieści.`;

        return { ...state, panel: HINT, message: { kind: "error", text } };
      }

      return {
        ...state,
        panel: { kind: "new", draft: { staffId, gap, client: "", service } },
        message: null,
      };
    }

    case "editNew":
      if (state.panel.kind !== "new") return state;

      return {
        ...state,
        panel: { kind: "new", draft: { ...state.panel.draft, ...action.change } },
      };

    case "closeNew":
      return { ...state, panel: HINT, message: null };

    case "change":
      return applyChange(state, action.change);

    case "undo": {
      const undone = applyChange(state, action.change);

      if (undone.message?.kind !== "done") return undone;

      return { ...undone, message: { kind: "done", text: "Cofnięto zmianę.", undo: null } };
    }

    case "synced": {
      const { visits, problem, plan = state.plan } = action;
      const isSameWeek = mondayOf(action.date) === mondayOf(state.date);

      return {
        ...state,
        plan,
        visits: isSameWeek ? visits : state.visits,
        message: problem ? { kind: "error", text: problem } : state.message,
      };
    }

    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
