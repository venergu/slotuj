import { beforeEach, describe, expect, it } from "vitest";
import { demoSalons } from "@/data/demo-salons";
import { db } from "./db";
import { insertSalon, removeDemoSalons } from "./demo-data";
import { resetSalon } from "./test-salon";

const OWN_ID = "wlasny-salon";
const [, , THIRD] = demoSalons("2027-01-13");

beforeEach(resetSalon);

describe("removing demo salons", () => {
  it("leaves salons opened by people alone", async () => {
    const plan = {
      ...THIRD.plan,
      team: THIRD.plan.team.map((member) => ({ ...member, id: `own-${member.id}` })),
      services: THIRD.plan.services.map((service) => ({
        ...service,
        id: `own-${service.id}`,
        staff: service.staff.map((id) => `own-${id}`),
      })),
    };
    const visits = THIRD.visits.map((visit) => ({
      ...visit,
      staffId: `own-${visit.staffId}`,
      serviceId: `own-${visit.serviceId}`,
    }));

    await insertSalon({ info: { ...THIRD.info, id: OWN_ID }, plan, leaves: [], visits });
    await removeDemoSalons();

    expect(await db.salon.findMany({ select: { id: true } })).toEqual([{ id: OWN_ID }]);
    expect(await db.visit.count()).toBe(visits.length);
  });
});
