import { describe, expect, it } from "vitest";
import { demoLeaves, DEMO_PLAN } from "@/data/demo-plan";
import { demoVisits } from "@/data/demo-visits";
import { parseOpening, parseShiftChange } from "./parse-schedule";
import {
  describeBlocking,
  describeLeave,
  findLeaveProblem,
  leftOutside,
  withLeave,
  type Leave,
} from "./schedule";

const TODAY = "2027-01-13";
const DEMO_VISITS = demoVisits(TODAY);
const [IGOR_LEAVE, MARTA_LEAVE] = demoLeaves(TODAY);

describe("visits left outside the schedule", () => {
  it("finds the three visits that block Igor's leave and none for Marta", () => {
    const blockedBy = (leave: typeof IGOR_LEAVE) =>
      leftOutside(DEMO_PLAN, withLeave(DEMO_PLAN, leave), DEMO_VISITS);

    expect(blockedBy(IGOR_LEAVE)).toHaveLength(3);
    expect(blockedBy(MARTA_LEAVE)).toEqual([]);
  });

  it("notices a visit that a shorter shift would cut", () => {
    const shorten = (end: number) => ({
      ...DEMO_PLAN,
      shiftChanges: [{ staffId: "kuba", date: TODAY, shift: { start: 600, end } } as const],
    });

    expect(leftOutside(DEMO_PLAN, shorten(1080), DEMO_VISITS)).toEqual([]);
    expect(leftOutside(DEMO_PLAN, shorten(1020), DEMO_VISITS)).toHaveLength(1);
  });

  it("does not blame a change for visits that already did not fit", () => {
    const sunday = { staffId: "kuba", date: "2027-01-17", start: 600, end: 645 } as const;

    expect(leftOutside(DEMO_PLAN, withLeave(DEMO_PLAN, IGOR_LEAVE), [sunday])).toEqual([]);
  });

  it("counts them in correct Polish", () => {
    expect([1, 3, 5, 22].map(describeBlocking)).toEqual([
      "Jedną wizytę trzeba najpierw przełożyć",
      "Trzy wizyty trzeba najpierw przełożyć",
      "5 wizyt trzeba najpierw przełożyć",
      "22 wizyty trzeba najpierw przełożyć",
    ]);
  });
});

describe("leave", () => {
  const saved: Leave = { ...IGOR_LEAVE, id: "leave", status: "pending" };

  it("names one day and a longer span", () => {
    expect(describeLeave(MARTA_LEAVE)).toBe("Piątek 5 lutego");
    expect(describeLeave(IGOR_LEAVE)).toBe("25 do 30 stycznia");
  });

  it.each([
    ["2027-01-12", "2027-01-14", "Urlop nie może zaczynać się w przeszłości."],
    ["2027-01-20", "2027-01-19", "Ostatni dzień nie może być przed pierwszym."],
    ["2027-02-01", "2027-04-30", "Jedna prośba może objąć najwyżej 60 dni."],
    ["2027-01-30", "2027-02-02", "Masz już prośbę o urlop w tych dniach."],
    ["2027-02-01", "2027-02-01", null],
  ] as const)("checks %s to %s", (from, to, problem) => {
    expect(findLeaveProblem({ from, to }, [saved], TODAY)).toBe(problem);
  });

  it("lets someone ask again after a refusal", () => {
    expect(findLeaveProblem(IGOR_LEAVE, [{ ...saved, status: "rejected" }], TODAY)).toBeNull();
  });
});

describe("parsing", () => {
  it.each([
    null,
    { staffId: 7, date: TODAY, shift: null },
    { staffId: "kuba", date: "2027-02-30", shift: null },
    { staffId: "kuba", date: TODAY },
    { staffId: "kuba", date: TODAY, shift: { start: 600, end: 600 } },
    { staffId: "kuba", date: TODAY, shift: { start: 615, end: 720 } },
    { staffId: "kuba", date: TODAY, shift: { start: 600, end: 1500 } },
  ])("rejects shift %j", (input) => {
    expect(parseShiftChange(input)).toBeNull();
  });

  it("accepts a day off and complete opening hours only", () => {
    const dayOff = { staffId: "kuba", date: TODAY, shift: null };
    const { opening } = DEMO_PLAN;

    expect(parseShiftChange(dayOff)).toEqual(dayOff);
    expect(parseOpening(opening)).toEqual(opening);
    expect(parseOpening({ weekdays: opening.weekdays })).toBeNull();
  });
});
