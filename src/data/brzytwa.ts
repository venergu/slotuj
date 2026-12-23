import type { SalonInfo, SalonPlan, Service, TeamMember } from "@/features/salon/plan";
import { USUAL_OPENING, type Shift } from "./salon";

type BrzytwaService = Pick<Service, "name" | "minutes" | "price" | "deposit">;

export type ServiceId = "cut" | "cutAndBeard" | "beardTrim" | "shave" | "kidsCut";

export const SERVICE_IDS: readonly ServiceId[] = [
  "cut",
  "cutAndBeard",
  "beardTrim",
  "shave",
  "kidsCut",
];

export const SERVICES: Record<ServiceId, BrzytwaService> = {
  cut: { name: "Strzyżenie męskie", minutes: 45, price: 90, deposit: 20 },
  cutAndBeard: { name: "Strzyżenie i broda", minutes: 75, price: 140, deposit: 30 },
  beardTrim: { name: "Trymowanie brody", minutes: 30, price: 60, deposit: 20 },
  shave: { name: "Golenie brzytwą", minutes: 45, price: 80, deposit: 20 },
  kidsCut: { name: "Strzyżenie dziecka", minutes: 30, price: 70, deposit: 20 },
};

export const BRZYTWA: SalonInfo = {
  id: "zaklad-brzytwa",
  name: "Zakład Brzytwa",
  category: "barber",
  street: "ul. Długa 14",
  city: "Gdańsk",
  about:
    "Klasyczny barber na Głównym Mieście. Strzyżenie, broda i golenie brzytwą na gorący ręcznik.",
};

const shift = (startHour: number, endHour: number): Shift => ({
  start: startHour * 60,
  end: endHour * 60,
});

const TEAM: readonly TeamMember[] = [
  {
    id: "kuba",
    name: "Kuba Wrona",
    pause: { start: 780, end: 810 },
    week: [
      null,
      shift(10, 18),
      null,
      shift(10, 19),
      shift(10, 19),
      shift(10, 19),
      shift(10, 15),
    ],
  },
  {
    id: "marta",
    name: "Marta Lis",
    pause: { start: 780, end: 810 },
    week: [
      null,
      shift(10, 19),
      shift(10, 19),
      shift(10, 19),
      null,
      shift(11, 19),
      shift(10, 15),
    ],
  },
  {
    id: "igor",
    name: "Igor Sowa",
    pause: { start: 840, end: 870 },
    week: [null, null, shift(11, 19), shift(11, 19), shift(10, 18), shift(10, 19), null],
  },
];

export const TEAM_IDS = TEAM.map(({ id }) => id);

export const BRZYTWA_PLAN: SalonPlan = {
  team: TEAM,
  services: [
    ...SERVICE_IDS.map((id) => ({
      ...SERVICES[id],
      id,
      staff: TEAM_IDS,
      online: true,
      pauseAfter: 0,
    })),
    {
      id: "homeVisit",
      name: "Strzyżenie w domu klienta",
      minutes: 90,
      price: 220,
      deposit: 0,
      staff: ["marta"],
      online: false,
      pauseAfter: 0,
    },
  ],
  opening: USUAL_OPENING,
  shiftChanges: [],
  daysOff: [],
};
