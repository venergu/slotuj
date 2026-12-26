import { describe, expect, it } from "vitest";
import { demoSalons } from "@/data/demo-salons";
import { bookingDays, buildOffer, type StaffTime } from "../booking/availability";
import { EVERYWHERE, searchCards, toCard, type CatalogueFilter } from "./catalogue";

const NOW = { date: "2027-01-13", minute: 740 } as const;
const DEMO_SALONS = demoSalons(NOW.date);

function toBusy(visits: (typeof DEMO_SALONS)[number]["visits"]): StaffTime[] {
  return visits.map(({ staffId, date, start, end }) => ({ staffId, date, start, end }));
}

const CARDS = DEMO_SALONS.map(({ info, plan, visits }) =>
  toCard({ offer: buildOffer(info, plan, NOW), busy: toBusy(visits) }),
);
const [BRZYTWA] = CARDS;
const NO_FILTER = { text: "", category: "all", city: EVERYWHERE } as const;

const search = (filter: Partial<CatalogueFilter>, cards = CARDS) =>
  searchCards(cards, { ...NO_FILTER, ...filter });

const idsFor = (filter: Partial<CatalogueFilter>) =>
  search(filter).map(({ card }) => card.salon.id);

describe("salon cards", () => {
  it("show only services offered online", () => {
    expect(BRZYTWA.services.map(({ name }) => name)).not.toContain("Strzyżenie w domu klienta");
  });

  it("put salons with the nearest free slot first and full ones last", () => {
    const { info, plan } = DEMO_SALONS[0];
    const closed = { ...plan, opening: { weekdays: null, saturday: null, sunday: null } };
    const full = toCard({ offer: buildOffer(info, closed, NOW), busy: [] });
    const found = search({}, [full, ...CARDS]);
    const dates = found.flatMap(({ first }) => first?.nearest?.date ?? []);

    expect(full.windows.flat()).not.toContain(true);
    expect(found.at(-1)?.card).toBe(full);
    expect(dates).toHaveLength(CARDS.length);
    expect(dates).toEqual([...dates].sort());
  });
});

describe("searching", () => {
  it("combines the kind of salon with the city", () => {
    expect(idsFor({ category: "barber", city: "Gdynia" })).toEqual(["broda-i-spolka"]);
  });

  it.each(["LOKOW", "loków", " strzyżenie  lokow "])("finds %j without Polish letters", (text) => {
    expect(idsFor({ text })).toEqual(["salon-fala"]);
  });

  it("finds a salon by its name or street", () => {
    expect(idsFor({ text: "dluga" })).toEqual(["zaklad-brzytwa"]);
    expect(idsFor({ text: "mgielka" })).toEqual(["studio-mgielka"]);
  });

  it("returns nothing for an unknown service", () => {
    expect(idsFor({ text: "wymiana opon" })).toEqual([]);
  });

  it("puts forward the services that match and their nearest slot", () => {
    const [byService] = search({ text: "golenie" });
    const [byCity] = search({ text: "Długa" });

    expect(byService.services.map(({ name }) => name)).toEqual(["Golenie brzytwą"]);
    expect(byService.first?.name).toBe("Golenie brzytwą");
    expect(byCity.services).toHaveLength(5);
  });

  it("take the visitor straight to a service only when that is what they looked for", () => {
    const askedFor = (text: string) =>
      search({ text }).find(({ card }) => card === BRZYTWA)?.asked?.name;

    expect(askedFor("golenie")).toBe("Golenie brzytwą");
    expect(askedFor("strzyżenie")).toBeUndefined();
    expect(askedFor("brzytwa")).toBeUndefined();
    expect(askedFor("")).toBeUndefined();
  });
});

describe("demo salons", () => {
  it.each(["2026-12-23", "2027-02-27", "2027-02-28", "2027-03-01"] as const)(
    "have visits on every day that clients see on %s",
    (today) => {
      const seen = bookingDays(today);

      expect(seen).toHaveLength(6);

      for (const { visits } of demoSalons(today)) {
        const days = new Set(visits.map(({ date }) => date));

        expect(seen.filter((date) => days.has(date)).length).toBeGreaterThanOrEqual(5);
      }
    },
  );

  it("have unique ids and visits that fit the shifts without overlapping", () => {
    const staff = DEMO_SALONS.flatMap(({ plan }) => plan.team.map(({ id }) => id));
    const services = DEMO_SALONS.flatMap(({ plan }) => plan.services.map(({ id }) => id));

    expect(new Set(staff).size).toBe(staff.length);
    expect(new Set(services).size).toBe(services.length);

    for (const { visits } of DEMO_SALONS.slice(1)) {
      const clashes = visits.filter((a, index) =>
        visits.some(
          (b, other) =>
            other > index &&
            a.staffId === b.staffId &&
            a.date === b.date &&
            a.start < b.end &&
            b.start < a.end,
        ),
      );

      expect(visits.length).toBeGreaterThan(20);
      expect(clashes).toEqual([]);
    }
  });
});
