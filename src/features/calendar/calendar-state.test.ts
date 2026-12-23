import { describe, expect, it } from "vitest";
import { DEMO_PLAN } from "@/data/demo-plan";
import { demoVisits } from "@/data/demo-visits";
import { calendarReducer, initialCalendar, type CalendarState } from "./calendar-state";
import type { Change } from "./changes";
import { parseChange } from "./parse-change";
import { freeGaps } from "./planner";

const ID = "3f0c7a52-3d1b-4c55-9a51-0d6f0f6f2b11";
const NOW = { date: "2027-01-13", minute: 740 } as const;
const START = initialCalendar({ plan: DEMO_PLAN, visits: demoVisits(NOW.date), date: NOW.date, now: NOW });

function visitOf(state: CalendarState, client: string) {
  const visit = state.visits.find(
    (candidate) => candidate.client === client && candidate.date === state.date,
  );

  if (!visit) throw new Error(`No visit for ${client}`);

  return visit;
}

function change(state: CalendarState, requested: Change) {
  return calendarReducer(state, { type: "change", change: requested });
}

function undo(state: CalendarState) {
  if (state.message?.kind !== "done" || !state.message.undo) throw new Error("Nothing to undo");

  return calendarReducer(state, { type: "undo", change: state.message.undo });
}

function move(client: string, place: { staffId?: "marta"; start: number }) {
  const { id, staffId } = visitOf(START, client);

  return change(START, { kind: "move", id, staffId, ...place });
}

describe("calendar", () => {
  it("finds the free hour before the 14:30 visit", () => {
    expect(freeGaps(DEMO_PLAN, START.visits, START.date, "kuba", NOW)).toEqual([
      { start: 810, end: 870 },
      { start: 1035, end: 1140 },
    ]);
  });

  it("moves a visit into free time and can undo it", () => {
    const moved = move("Michał Król", { start: 825 });

    expect(visitOf(moved, "Michał Król").start).toBe(825);
    expect(undo(moved).visits).toEqual(START.visits);
  });

  it("cancels a visit and brings back exactly the same one", () => {
    const visit = visitOf(START, "Michał Król");
    const cancelled = change(START, { kind: "cancel", id: visit.id });

    expect(cancelled.visits).not.toContainEqual(visit);
    expect(visitOf(undo(cancelled), "Michał Król")).toEqual(visit);
  });

  it("ignores visits of a week that is no longer shown", () => {
    const state = calendarReducer(START, {
      type: "synced",
      date: "2027-01-18",
      visits: [],
      problem: null,
    });

    expect(state.visits).toBe(START.visits);
  });

  it("does not offer undo after refunding a card payment", () => {
    const { id } = visitOf(START, "Michał Król");
    const visits = START.visits.map((visit) =>
      visit.id === id ? { ...visit, paidByCard: true } : visit,
    );
    const state = change({ ...START, visits }, { kind: "cancel", id });

    expect(state.message).toEqual({
      kind: "done",
      text: "Wizyta odwołana. Zaliczka 20 zł wraca na kartę.",
      undo: null,
    });
  });

  it("refuses to put a visit on top of another one", () => {
    const state = move("Michał Król", { start: 900 });

    expect(visitOf(state, "Michał Król").start).toBe(870);
    expect(state.message).toEqual({
      kind: "error",
      text: "Ten termin zajmuje już Jan Pawlak, 15:15",
    });
  });

  it("refuses to put a visit into a break", () => {
    const state = move("Michał Król", { staffId: "marta", start: 780 });

    expect(state.message).toEqual({ kind: "error", text: "Marta Lis ma wtedy przerwę" });
  });

  it("refuses to save a visit without a client", () => {
    const visit = { ...visitOf(START, "Michał Król"), id: ID, start: 810, end: 855, client: " " };
    const state = change(START, { kind: "add", visit });

    expect(state.visits).toBe(START.visits);
    expect(state.message).toEqual({ kind: "error", text: "Wpisz, kto przyjdzie." });
  });

  it("refuses someone who is on leave or does not perform the service", () => {
    const { id, date } = visitOf(START, "Michał Król");
    const daysOff = [{ staffId: "igor", from: date, to: date }] as const;
    const services = DEMO_PLAN.services.map((service) => ({ ...service, staff: ["kuba"] as const }));
    const state = { ...START, plan: { ...DEMO_PLAN, daysOff, services } };
    const moveTo = (staffId: "igor" | "marta") =>
      change(state, { kind: "move", id, staffId, start: 855 }).message;

    expect(moveTo("marta")).toEqual({ kind: "error", text: "Marta Lis nie wykonuje tej usługi" });
    expect(change({ ...state, plan: { ...DEMO_PLAN, daysOff } }, {
      kind: "move",
      id,
      staffId: "igor",
      start: 945,
    }).message).toEqual({ kind: "error", text: "Igor Sowa ma wtedy urlop" });
  });

  it("refuses to give a visit to someone from outside the team", () => {
    const { id } = visitOf(START, "Michał Król");
    const state = change(START, { kind: "move", id, staffId: "olga", start: 870 });

    expect(state.message).toEqual({ kind: "error", text: "Tej osoby nie ma w zespole" });
  });

  it("refuses to change a finished visit", () => {
    const { id } = visitOf(START, "Michał Król");
    const visits = START.visits.map((visit) =>
      visit.id === id ? { ...visit, finished: true } : visit,
    );
    const state = change({ ...START, visits }, { kind: "cancel", id });

    expect(state.visits).toBe(visits);
  });
});

describe("parseChange", () => {
  const visit = {
    ...visitOf(START, "Michał Król"),
    id: ID,
  };

  it("accepts every kind of change", () => {
    const changes: Change[] = [
      { kind: "cancel", id: ID },
      { kind: "move", id: ID, staffId: "kuba", start: 600 },
      { kind: "add", visit },
    ];

    expect(changes.map(parseChange)).toEqual(changes);
  });

  it.each([
    null,
    { kind: "drop", id: ID },
    { kind: "cancel", id: "1 OR 1=1" },
    { kind: "move", id: ID, staffId: 7, start: 600 },
    { kind: "move", id: ID, staffId: "kuba", start: 600.5 },
    { kind: "add", visit: { ...visit, date: "2030-02-30" } },
    { kind: "add", visit: { ...visit, end: visit.start } },
    { kind: "add", visit: { ...visit, price: -1 } },
    { kind: "add", visit: { ...visit, client: "a".repeat(201) } },
  ])("rejects %j", (input) => {
    expect(parseChange(input)).toBeNull();
  });
});
