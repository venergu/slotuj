import { SERVICE_IDS, SERVICES, TODAY, type ServiceId, type StaffId } from "@/data/salon";
import type { IsoDate } from "@/lib/dates";
import { formatTime, type TimeRange } from "@/lib/time";
import { DEMO_VISITS, type Visit } from "./demo-visits";
import { findObstacle } from "./planner";

export type NewVisit = {
  staffId: StaffId;
  gap: TimeRange;
  client: string;
  serviceId: ServiceId;
};

export type Panel =
  | { kind: "hint" }
  | { kind: "visit"; id: number }
  | { kind: "new"; draft: NewVisit };

type Message =
  | { kind: "error"; text: string }
  | { kind: "done"; text: string; undoTo: readonly Visit[] | null };

export type CalendarState = {
  date: IsoDate;
  visits: readonly Visit[];
  panel: Panel;
  message: Message | null;
};

export type CalendarAction =
  | { type: "showDay"; date: IsoDate }
  | { type: "selectVisit"; id: number }
  | { type: "moveVisit"; id: number; staffId: StaffId; start: number }
  | { type: "cancelVisit"; id: number }
  | { type: "startNew"; staffId: StaffId; gap: TimeRange }
  | { type: "editNew"; change: Partial<Pick<NewVisit, "client" | "serviceId">> }
  | { type: "saveNew" }
  | { type: "closeNew" }
  | { type: "undo" };

const HINT: Panel = { kind: "hint" };

export function initialCalendar(): CalendarState {
  const selected = DEMO_VISITS.find((visit) => visit.client === "Michał Król");

  return {
    date: TODAY,
    visits: DEMO_VISITS,
    panel: selected ? { kind: "visit", id: selected.id } : HINT,
    message: null,
  };
}

export function servicesThatFit({ start, end }: TimeRange): ServiceId[] {
  return SERVICE_IDS.filter((serviceId) => SERVICES[serviceId].minutes <= end - start);
}

function moveVisit(
  state: CalendarState,
  { id, staffId, start }: Extract<CalendarAction, { type: "moveVisit" }>,
): CalendarState {
  const visit = state.visits.find((candidate) => candidate.id === id);

  if (!visit || (visit.staffId === staffId && visit.start === start)) return state;

  const moved = { ...visit, staffId, start };
  const obstacle = findObstacle(state.visits, moved);

  if (obstacle) return { ...state, message: { kind: "error", text: obstacle } };

  return {
    ...state,
    visits: state.visits.map((candidate) => (candidate.id === id ? moved : candidate)),
    message: {
      kind: "done",
      text: `${visit.client} ma teraz ${formatTime(start)}. Mail wysłany.`,
      undoTo: state.visits,
    },
  };
}

function saveNew(state: CalendarState): CalendarState {
  if (state.panel.kind !== "new") return state;

  const { staffId, gap, client, serviceId } = state.panel.draft;

  if (!client.trim()) {
    return { ...state, message: { kind: "error", text: "Wpisz, kto przyjdzie." } };
  }

  const visit: Visit = {
    id: Math.max(0, ...state.visits.map(({ id }) => id)) + 1,
    date: state.date,
    staffId,
    serviceId,
    start: gap.start,
    client: client.trim(),
    depositPaid: false,
  };
  const obstacle = findObstacle(state.visits, visit);

  if (obstacle) return { ...state, message: { kind: "error", text: obstacle } };

  return {
    ...state,
    visits: [...state.visits, visit],
    panel: { kind: "visit", id: visit.id },
    message: { kind: "done", text: "Wizyta zapisana.", undoTo: state.visits },
  };
}

export function calendarReducer(state: CalendarState, action: CalendarAction): CalendarState {
  switch (action.type) {
    case "showDay":
      return { ...state, date: action.date, panel: HINT, message: null };

    case "selectVisit":
      return { ...state, panel: { kind: "visit", id: action.id } };

    case "moveVisit":
      return moveVisit(state, action);

    case "cancelVisit":
      return {
        ...state,
        visits: state.visits.filter(({ id }) => id !== action.id),
        panel: HINT,
        message: {
          kind: "done",
          text: "Wizyta odwołana. Okienko znów świeci.",
          undoTo: state.visits,
        },
      };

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

    case "saveNew":
      return saveNew(state);

    case "closeNew":
      return { ...state, panel: HINT, message: null };

    case "undo":
      if (state.message?.kind !== "done" || !state.message.undoTo) return state;

      return {
        ...state,
        visits: state.message.undoTo,
        message: { kind: "done", text: "Cofnięto zmianę.", undoTo: null },
      };

    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
