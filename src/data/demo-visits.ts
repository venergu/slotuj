import type { Visit } from "@/features/calendar/visit";
import { breakOn, shiftOn } from "@/features/salon/plan";
import { addDays, type IsoDate } from "@/lib/dates";
import { overlaps } from "@/lib/time";
import { BRZYTWA_PLAN, SERVICE_IDS, SERVICES, TEAM_IDS, type ServiceId } from "./brzytwa";
import { WEEK, type StaffId } from "./salon";

type VisitDraft = Pick<Visit, "date" | "staffId" | "start" | "client" | "depositPaid"> & {
  serviceId: ServiceId;
};
type HandWritten = [StaffId, number, ServiceId, string, boolean];

const HAND_WRITTEN: Partial<Record<IsoDate, readonly HandWritten[]>> = {
  "2027-01-13": [
    ["kuba", 600, "cut", "Paweł Mazur", true],
    ["kuba", 645, "cutAndBeard", "Tomek Zając", true],
    ["kuba", 735, "shave", "Rafał Dudek", true],
    ["kuba", 870, "cut", "Michał Król", true],
    ["kuba", 915, "cutAndBeard", "Jan Pawlak", false],
    ["kuba", 990, "shave", "Adrian Kos", true],
    ["marta", 600, "kidsCut", "Franek Mróz", true],
    ["marta", 630, "cutAndBeard", "Damian Kruk", true],
    ["marta", 720, "cut", "Krzysztof Wilk", false],
    ["marta", 810, "shave", "Łukasz Baran", true],
    ["marta", 900, "cut", "Wojtek Gil", true],
    ["marta", 960, "kidsCut", "Staś Lipa", true],
    ["marta", 1050, "cutAndBeard", "Piotr Dąb", true],
    ["igor", 660, "cut", "Olek Cis", true],
    ["igor", 705, "beardTrim", "Bartek Sum", false],
    ["igor", 750, "cutAndBeard", "Marcin Żak", true],
    ["igor", 900, "cut", "Kamil Szpak", true],
    ["igor", 1005, "shave", "Grzegorz Lin", true],
  ],
  "2027-01-14": [
    ["kuba", 600, "cut", "Leon Czyż", true],
    ["kuba", 690, "cutAndBeard", "Artur Cis", true],
    ["kuba", 825, "cut", "Filip Drozd", true],
    ["kuba", 1005, "cutAndBeard", "Hubert Sęk", true],
    ["kuba", 1080, "shave", "Daniel Ptak", false],
    ["igor", 600, "cutAndBeard", "Oskar Kalina", true],
    ["igor", 720, "cut", "Maks Jawor", true],
    ["igor", 900, "shave", "Szymon Gaj", true],
    ["igor", 960, "cutAndBeard", "Wiktor Sokół", true],
  ],
};

export const CLIENTS = [
  "Paweł Mazur",
  "Leon Czyż",
  "Oskar Kalina",
  "Filip Drozd",
  "Artur Cis",
  "Hubert Sęk",
  "Norbert Olsza",
  "Szymon Gaj",
  "Daniel Ptak",
  "Maks Jawor",
  "Wiktor Sokół",
  "Tymek Buk",
];

const LEAVE_VISITS: readonly [IsoDate, number, ServiceId, string][] = [
  ["2027-01-26", 690, "cut", "Norbert Olsza"],
  ["2027-01-27", 960, "cutAndBeard", "Tymek Buk"],
  ["2027-01-29", 720, "shave", "Szymon Gaj"],
];

const IGOR_LEAVE_VISITS = LEAVE_VISITS.map(
  ([date, start, serviceId, client]): VisitDraft => ({
    date,
    start,
    serviceId,
    client,
    staffId: "igor",
    depositPaid: true,
  }),
);

const DEMO_DAYS = [...WEEK, addDays(WEEK[0], 7), addDays(WEEK[0], 8)];
const EMPTY_WINDOW = 45;

function fillShift(date: IsoDate, staffId: StaffId): VisitDraft[] {
  const dayIndex = DEMO_DAYS.indexOf(date);
  const staffIndex = TEAM_IDS.indexOf(staffId);
  const shift = shiftOn(BRZYTWA_PLAN, staffId, date);

  if (!shift) return [];

  const visits: VisitDraft[] = [];
  const pause = breakOn(BRZYTWA_PLAN, staffId, date);
  let start = shift.start;
  let seed = dayIndex * 5 + staffIndex * 3;

  while (start < shift.end) {
    const serviceId = SERVICE_IDS[(seed * 7 + staffIndex) % SERVICE_IDS.length];
    const end = start + SERVICES[serviceId].minutes;

    if (pause && overlaps({ start, end }, pause)) {
      start = pause.end;
      seed += 1;
      continue;
    }

    if (end > shift.end) break;

    const staysEmpty = seed % 4 === 2;

    if (!staysEmpty) {
      visits.push({
        date,
        staffId,
        serviceId,
        start,
        client: CLIENTS[seed % CLIENTS.length],
        depositPaid: seed % 5 !== 0,
      });
    }

    start = staysEmpty ? start + EMPTY_WINDOW : end;
    seed += 1;
  }

  return visits;
}

function visitsOn(date: IsoDate): VisitDraft[] {
  const handWritten = HAND_WRITTEN[date];

  if (!handWritten) return TEAM_IDS.flatMap((staffId) => fillShift(date, staffId));

  return handWritten.map(([staffId, start, serviceId, client, depositPaid]) => ({
    date,
    staffId,
    serviceId,
    start,
    client,
    depositPaid,
  }));
}

export const DEMO_VISITS: readonly Visit[] = [
  ...DEMO_DAYS.flatMap(visitsOn),
  ...IGOR_LEAVE_VISITS,
].map((draft, index) => {
  const { name, minutes, price, deposit } = SERVICES[draft.serviceId];

  return {
    ...draft,
    id: `demo-${index}`,
    end: draft.start + minutes,
    serviceName: name,
    price,
    deposit,
    pauseAfter: 0,
    email: null,
    paidByCard: false,
    finished: false,
  };
});
