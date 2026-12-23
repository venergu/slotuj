import { describe, expect, it } from "vitest";
import { BRZYTWA, BRZYTWA_PLAN } from "@/data/brzytwa";
import { USUAL_OPENING } from "@/data/salon";
import { toSlug } from "@/lib/slug";
import { buildOffer } from "../booking/availability";
import { leftOutside } from "../schedule/schedule";
import { parseMember, usualWeek } from "./member-form";
import { currentTeam, dayOffLabel, shiftOn, teamOn, type SalonPlan } from "./plan";
import { parseSalon } from "./salon-form";
import { findPublishProblem } from "./settings";

const SALON = {
  name: "  Studio   Żółw ",
  category: "nails",
  street: "ul. Krótka 2",
  city: "łódź",
  about: "",
};
const WEEK = usualWeek(USUAL_OPENING);

describe("salon details", () => {
  it("are tidied up", () => {
    expect(parseSalon(SALON)).toEqual({
      ok: true,
      values: { ...SALON, name: "Studio Żółw", city: "Łódź" },
    });
  });

  it.each([
    null,
    { ...SALON, name: " " },
    { ...SALON, name: "!!!" },
    { ...SALON, name: "a".repeat(61) },
    { ...SALON, category: "garage" },
    { ...SALON, street: "" },
    { ...SALON, city: 7 },
    { ...SALON, about: "a".repeat(201) },
  ])("are refused when wrong", (input) => {
    expect(parseSalon(input).ok).toBe(false);
  });

  it.each([
    ["Studio Żółw & Łoś", "studio-zolw-los"],
    ["---", "salon"],
    [`${"a".repeat(59)} b`, "a".repeat(59)],
  ])("turn %s into an address", (name, slug) => {
    expect(toSlug(name)).toBe(slug);
  });
});

describe("a person in the team", () => {
  const PERSON = { name: " Ola  Mak ", pause: { start: 780, end: 810 }, week: WEEK };

  it("starts with the opening hours of the salon", () => {
    expect(WEEK[0]).toBeNull();
    expect(WEEK[1]).toEqual(USUAL_OPENING.weekdays);
    expect(WEEK[6]).toEqual(USUAL_OPENING.saturday);
    expect(parseMember(PERSON)).toEqual({ ok: true, values: { ...PERSON, name: "Ola Mak" } });
  });

  it.each([
    { ...PERSON, name: "" },
    { ...PERSON, week: WEEK.slice(1) },
    { ...PERSON, week: [...WEEK.slice(1), { start: 600, end: 500 }] },
    { ...PERSON, pause: { start: 780, end: 1000 } },
    { ...PERSON, pause: { start: 781, end: 811 } },
    { ...PERSON, pause: undefined },
  ])("is refused with wrong details", (input) => {
    expect(parseMember(input).ok).toBe(false);
  });
});

describe("someone who left", () => {
  const team = BRZYTWA_PLAN.team.map((member) =>
    member.id === "kuba" ? { ...member, leftOn: "2027-01-14" as const } : member,
  );
  const plan: SalonPlan = { ...BRZYTWA_PLAN, team };

  it("still counts before that day and not after", () => {
    expect(shiftOn(plan, "kuba", "2027-01-13")).not.toBeNull();
    expect(shiftOn(plan, "kuba", "2027-01-14")).toBeNull();
    expect(dayOffLabel(plan, "kuba", "2027-01-14")).toBe("Poza zespołem");
    expect(teamOn(plan, "2027-01-13")).toHaveLength(3);
    expect(teamOn(plan, "2027-01-14")).toHaveLength(2);
  });

  it("cannot be booked any more", () => {
    const offer = buildOffer(BRZYTWA, plan, { date: "2027-01-13", minute: 740 });

    expect(currentTeam(plan).map(({ id }) => id)).toEqual(["marta", "igor"]);
    expect(offer.team.map(({ id }) => id)).toEqual(["marta", "igor"]);
    expect(offer.working.some(({ staffId }) => staffId === "kuba")).toBe(false);
  });
});

describe("a new break", () => {
  it("cannot cover a booked visit", () => {
    const team = BRZYTWA_PLAN.team.map((member) => ({ ...member, pause: { start: 900, end: 930 } }));
    const visit = { staffId: "kuba", date: "2027-01-14", start: 870, end: 915 } as const;

    expect(leftOutside(BRZYTWA_PLAN, { ...BRZYTWA_PLAN, team }, [visit])).toEqual([visit]);
  });
});

describe("publishing", () => {
  const [service] = BRZYTWA_PLAN.services;
  const online = { ...service, online: true, staff: ["kuba"] };

  it.each([
    [{ ...BRZYTWA_PLAN, team: [] }, "Najpierw dodaj kogoś"],
    [{ ...BRZYTWA_PLAN, services: [] }, "Najpierw dodaj usługę"],
    [{ ...BRZYTWA_PLAN, services: [{ ...online, online: false }] }, "Najpierw dodaj usługę"],
    [{ ...BRZYTWA_PLAN, services: [{ ...online, staff: [] }] }, "Najpierw dodaj usługę"],
  ])("waits until clients can book something", (plan, problem) => {
    expect(findPublishProblem(plan)).toContain(problem);
  });

  it("is possible with a working person and a service", () => {
    expect(findPublishProblem({ ...BRZYTWA_PLAN, services: [online] })).toBeNull();
  });
});
