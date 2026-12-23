import { describe, expect, it } from "vitest";
import { DEMO_VISITS } from "@/data/demo-visits";
import { calendarReducer, initialCalendar, type CalendarState } from "./calendar-state";
import { freeGaps } from "./planner";

function visitOf(state: CalendarState, client: string) {
  const visit = state.visits.find(
    (candidate) => candidate.client === client && candidate.date === state.date,
  );

  if (!visit) throw new Error(`No visit for ${client}`);

  return visit;
}

function move(state: CalendarState, client: string, change: { staffId?: "marta"; start: number }) {
  const { id, staffId } = visitOf(state, client);

  return calendarReducer(state, { type: "moveVisit", id, staffId, ...change });
}

describe("calendar", () => {
  it("finds the free hour before the 14:30 visit", () => {
    const { visits, date } = initialCalendar(DEMO_VISITS);

    expect(freeGaps(visits, date, "kuba")).toEqual([
      { start: 810, end: 870 },
      { start: 1035, end: 1140 },
    ]);
  });

  it("moves a visit into free time and can undo it", () => {
    const moved = move(initialCalendar(DEMO_VISITS), "Michał Król", { start: 825 });

    expect(visitOf(moved, "Michał Król").start).toBe(825);

    const undone = calendarReducer(moved, { type: "undo" });

    expect(visitOf(undone, "Michał Król").start).toBe(870);
  });

  it("refuses to put a visit on top of another one", () => {
    const state = move(initialCalendar(DEMO_VISITS), "Michał Król", { start: 900 });

    expect(visitOf(state, "Michał Król").start).toBe(870);
    expect(state.message).toEqual({
      kind: "error",
      text: "Ten termin zajmuje już Jan Pawlak, 15:15",
    });
  });

  it("refuses to put a visit into a break", () => {
    const state = move(initialCalendar(DEMO_VISITS), "Michał Król", { staffId: "marta", start: 780 });

    expect(state.message).toEqual({ kind: "error", text: "Marta Lis ma wtedy przerwę" });
  });

  it("refuses to save a visit without a client", () => {
    const opened = calendarReducer(initialCalendar(DEMO_VISITS), {
      type: "startNew",
      staffId: "kuba",
      gap: { start: 810, end: 870 },
    });
    const state = calendarReducer(opened, { type: "saveNew", id: "new" });

    expect(state.visits).toHaveLength(opened.visits.length);
    expect(state.message).toEqual({ kind: "error", text: "Wpisz, kto przyjdzie." });
  });
});
