import { SERVICE_IDS, SERVICES, TODAY, type ServiceId, type StaffId } from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import type { TimeRange } from "@/lib/time";
import { planChange, type Change } from "./changes";
import type { Visit } from "./visit";

export type NewVisit = {
  staffId: StaffId;
  gap: TimeRange;
  client: string;
  serviceId: ServiceId;
};

export type Panel =
  | { kind: "hint" }
  | { kind: "visit"; id: string }
  | { kind: "new"; draft: NewVisit };

type Message =
  | { kind: "error"; text: string }
  | { kind: "done"; text: string; undo: Change | null };

export type CalendarState = {
  date: IsoDate;
  visits: readonly Visit[];
  panel: Panel;
  message: Message | null;
};

export type CalendarAction =
  | { type: "showDay"; date: IsoDate }
  | { type: "selectVisit"; id: string }
  | { type: "startNew"; staffId: StaffId; gap: TimeRange }
  | { type: "editNew"; change: Partial<Pick<NewVisit, "client" | "serviceId">> }
  | { type: "closeNew" }
  | { type: "change"; change: Change }
  | { type: "undo"; change: Change }
  | { type: "synced"; visits: readonly Visit[]; problem: string | null };

const HINT: Panel = { kind: "hint" };

export function initialCalendar(visits: readonly Visit[]): CalendarState {
  const selected = visits.find((visit) => visit.client === "Michał Król");

  return {
    date: TODAY,
    visits,
    panel: selected ? { kind: "visit", id: selected.id } : HINT,
    message: null,
  };
}

export function servicesThatFit({ start, end }: TimeRange): ServiceId[] {
  return SERVICE_IDS.filter((serviceId) => SERVICES[serviceId].minutes <= end - start);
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
  const planned = planChange(state.visits, change);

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
      const [serviceId] = servicesThatFit(gap);

      return {
        ...state,
        panel: { kind: "new", draft: { staffId, gap, client: "", serviceId } },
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
      const { visits, problem } = action;

      return {
        ...state,
        visits,
        message: problem ? { kind: "error", text: problem } : state.message,
      };
    }

    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
