import type { Visit } from "@/features/calendar/visit";
import type { Category } from "@/features/salon/category";
import {
  breakOn,
  shiftOn,
  type DaysOff,
  type SalonInfo,
  type SalonPlan,
  type Service,
  type TeamMember,
} from "@/features/salon/plan";
import { addDays, mondayOf, type IsoDate } from "@/lib/dates";
import { seededRandom } from "@/lib/seeded-random";
import { overlaps, type TimeRange } from "@/lib/time";
import { BRZYTWA, BRZYTWA_PLAN } from "./brzytwa";
import { DEMO_ACCOUNTS } from "./demo-accounts";
import { demoHistory } from "./demo-history";
import { demoLeaves } from "./demo-plan";
import { withReviews, type DemoVisit } from "./demo-reviews";
import { demoDays, demoVisits } from "./demo-visits";
import type { OpeningHours } from "./salon";

export type DemoSalon = {
  info: SalonInfo;
  plan: SalonPlan;
  leaves: readonly DaysOff[];
  visits: readonly DemoVisit[];
};

type Hours = readonly [from: number, to: number];

type Person = {
  id: string;
  name: string;
  days: readonly number[];
  hours: Hours;
  pause: number | null;
};

type PricedService = readonly [
  name: string,
  minutes: number,
  price: number,
  deposit: number,
  onlyBy?: readonly string[],
];

type Blueprint = {
  id: string;
  name: string;
  category: Category;
  street: string;
  city: string;
  about: string;
  weekdays: Hours;
  saturday: Hours | null;
  team: readonly Person[];
  services: readonly PricedService[];
  busyness: number;
};

const DAYS_IN_WEEK = [0, 1, 2, 3, 4, 5, 6];
const PAUSE_LENGTH = 30;
const STEP = 15;
const PAST_VISITS = 14;
const DAYS_BETWEEN = 3;
const REVIEW_EVERY = 9;

const BLUEPRINTS: readonly Blueprint[] = [
  {
    id: "pod-nozyczkami",
    name: "Pod Nożyczkami",
    category: "hairdresser",
    street: "ul. Ogarna 27",
    city: "Gdańsk",
    about: "Rodzinny salon fryzjerski. Strzyżemy, farbujemy i doradzamy bez pośpiechu.",
    weekdays: [9, 18],
    saturday: [9, 14],
    busyness: 0.72,
    team: [
      { id: "ola", name: "Ola Zięba", days: [1, 2, 3, 4, 5], hours: [9, 17], pause: 12.5 },
      { id: "hania", name: "Hania Bąk", days: [2, 3, 4, 5, 6], hours: [10, 18], pause: 13.5 },
    ],
    services: [
      ["Strzyżenie damskie", 60, 130, 30],
      ["Modelowanie", 45, 80, 20],
      ["Koloryzacja", 120, 290, 60, ["ola"]],
      ["Strzyżenie męskie", 30, 70, 0],
    ],
  },
  {
    id: "lakier-i-pilnik",
    name: "Lakier i Pilnik",
    category: "nails",
    street: "ul. Wajdeloty 9",
    city: "Gdańsk",
    about: "Manicure i pedicure we Wrzeszczu. Sterylne narzędzia i ponad dwieście kolorów.",
    weekdays: [10, 20],
    saturday: [10, 16],
    busyness: 0.8,
    team: [
      { id: "zuza", name: "Zuza Klon", days: [1, 2, 3, 4, 5], hours: [10, 18], pause: 14 },
      { id: "maja", name: "Maja Rak", days: [1, 3, 4, 5, 6], hours: [12, 20], pause: 16 },
      { id: "nina", name: "Nina Osa", days: [2, 3, 5, 6], hours: [10, 17], pause: 13 },
    ],
    services: [
      ["Manicure hybrydowy", 60, 120, 20],
      ["Manicure klasyczny", 45, 80, 20],
      ["Pedicure", 75, 160, 30, ["zuza", "nina"]],
      ["Zdjęcie hybrydy", 30, 40, 0],
    ],
  },
  {
    id: "broda-i-spolka",
    name: "Broda i Spółka",
    category: "barber",
    street: "ul. Abrahama 18",
    city: "Gdynia",
    about: "Barber blisko portu. Szybkie strzyżenie, porządna broda i mocna kawa.",
    weekdays: [10, 20],
    saturday: [10, 16],
    busyness: 0.62,
    team: [
      { id: "bruno", name: "Bruno Jeż", days: [1, 2, 3, 4, 5], hours: [10, 18], pause: 13 },
      { id: "kacper", name: "Kacper Łoś", days: [2, 3, 4, 5, 6], hours: [12, 20], pause: 16 },
    ],
    services: [
      ["Strzyżenie", 45, 80, 20],
      ["Strzyżenie z brodą", 75, 125, 30],
      ["Sama broda", 30, 50, 0],
    ],
  },
  {
    id: "studio-mgielka",
    name: "Studio Mgiełka",
    category: "beauty",
    street: "ul. Świętojańska 61",
    city: "Gdynia",
    about: "Zabiegi na twarz, brwi i rzęsy. Zaczynamy od rozmowy o skórze, nie od cennika.",
    weekdays: [9, 19],
    saturday: [9, 14],
    busyness: 0.68,
    team: [
      { id: "iga", name: "Iga Sarna", days: [1, 2, 3, 4, 5], hours: [9, 17], pause: 13 },
      { id: "lena", name: "Lena Mak", days: [1, 2, 4, 5, 6], hours: [11, 19], pause: 15 },
    ],
    services: [
      ["Oczyszczanie twarzy", 75, 190, 40],
      ["Henna i regulacja brwi", 30, 65, 0],
      ["Laminacja rzęs", 60, 150, 30, ["lena"]],
      ["Masaż twarzy", 45, 130, 30],
    ],
  },
  {
    id: "spokojne-dlonie",
    name: "Spokojne Dłonie",
    category: "massage",
    street: "ul. Haffnera 12",
    city: "Sopot",
    about: "Masaż klasyczny i sportowy kilka minut od plaży. Cisza jest w cenie.",
    weekdays: [10, 20],
    saturday: [10, 16],
    busyness: 0.55,
    team: [
      { id: "tymon", name: "Tymon Grab", days: [1, 2, 3, 4], hours: [12, 20], pause: 16 },
      { id: "ada", name: "Ada Wierzba", days: [2, 3, 4, 5, 6], hours: [10, 18], pause: 14 },
    ],
    services: [
      ["Masaż klasyczny", 60, 170, 40],
      ["Masaż pleców", 30, 100, 20],
      ["Masaż sportowy", 75, 210, 50, ["tymon"]],
    ],
  },
  {
    id: "salon-fala",
    name: "Salon Fala",
    category: "hairdresser",
    street: "ul. Kościuszki 33",
    city: "Sopot",
    about: "Fryzury na co dzień i na wielkie wyjścia. Specjalizujemy się w lokach.",
    weekdays: [9, 18],
    saturday: null,
    busyness: 0.88,
    team: [
      { id: "pola", name: "Pola Wydra", days: [1, 2, 3, 4, 5], hours: [9, 17], pause: 13 },
      { id: "roma", name: "Roma Szpak", days: [1, 2, 3, 5], hours: [10, 18], pause: 14 },
    ],
    services: [
      ["Strzyżenie na mokro", 60, 150, 30],
      ["Strzyżenie loków", 90, 220, 50],
      ["Upięcie", 75, 200, 50, ["pola"]],
      ["Modelowanie", 45, 90, 20],
    ],
  },
  {
    id: "kosmyk",
    name: "Kosmyk",
    category: "hairdresser",
    street: "ul. Hoża 42",
    city: "Warszawa",
    about: "Kameralny salon w Śródmieściu. Jedna osoba zajmuje się Tobą od mycia do suszenia.",
    weekdays: [10, 20],
    saturday: [10, 17],
    busyness: 0.76,
    team: [
      { id: "wera", name: "Wera Dzik", days: [1, 2, 3, 4, 5], hours: [10, 18], pause: 14 },
      { id: "gabi", name: "Gabi Jawor", days: [2, 3, 4, 5, 6], hours: [12, 20], pause: 16 },
      { id: "natan", name: "Natan Buk", days: [1, 3, 4, 6], hours: [10, 17], pause: 13 },
    ],
    services: [
      ["Strzyżenie damskie", 60, 180, 40],
      ["Strzyżenie męskie", 45, 110, 20],
      ["Koloryzacja", 150, 420, 100, ["wera", "gabi"]],
      ["Pielęgnacja włosów", 45, 140, 30],
    ],
  },
  {
    id: "ostry-kant",
    name: "Ostry Kant",
    category: "barber",
    street: "ul. Ząbkowska 15",
    city: "Warszawa",
    about: "Praski barber z trzema fotelami. Fade, klasyka i broda na ciepło.",
    weekdays: [11, 21],
    saturday: [10, 18],
    busyness: 0.7,
    team: [
      { id: "borys", name: "Borys Kruk", days: [1, 2, 3, 4, 5], hours: [11, 19], pause: 15 },
      { id: "sonia", name: "Sonia Lin", days: [2, 3, 4, 5, 6], hours: [13, 21], pause: 17 },
      { id: "olaf", name: "Olaf Cis", days: [1, 3, 5, 6], hours: [11, 19], pause: 14 },
    ],
    services: [
      ["Strzyżenie", 45, 110, 20],
      ["Fade", 60, 130, 30],
      ["Strzyżenie i broda", 75, 170, 40],
      ["Broda na ciepło", 30, 80, 20, ["borys", "sonia"]],
    ],
  },
  {
    id: "rzesa-i-brew",
    name: "Rzęsa i Brew",
    category: "beauty",
    street: "ul. Mokotowska 8",
    city: "Warszawa",
    about: "Stylizacja rzęs i brwi. Naturalny efekt i dokładny pomiar przed każdym zabiegiem.",
    weekdays: [9, 19],
    saturday: [10, 15],
    busyness: 0.74,
    team: [
      { id: "liwia", name: "Liwia Czyż", days: [1, 2, 3, 4, 5], hours: [9, 17], pause: 12.5 },
      { id: "marcel", name: "Marcel Dąb", days: [2, 3, 4, 5, 6], hours: [11, 19], pause: 15 },
    ],
    services: [
      ["Przedłużanie rzęs", 120, 240, 60, ["liwia"]],
      ["Laminacja brwi", 45, 130, 30],
      ["Henna brwi", 30, 70, 0],
    ],
  },
];

const CLIENTS = [
  "Anna Kłos",
  "Basia Grusza",
  "Celina Lipiec",
  "Dawid Osika",
  "Eryk Pawłowski",
  "Gosia Trzcina",
  "Jacek Jesion",
  "Kinga Modrzew",
  "Lucjan Bóbr",
  "Monika Świerk",
  "Radek Sójka",
  "Tosia Kalina",
];

function toRange([from, to]: Hours): TimeRange {
  return { start: from * 60, end: to * 60 };
}

function toPlan(blueprint: Blueprint): SalonPlan {
  const idOf = (key: string) => `${blueprint.id}-${key}`;
  const everyone = blueprint.team.map(({ id }) => id);

  const team = blueprint.team.map(
    ({ id, name, days, hours, pause }): TeamMember => ({
      id: idOf(id),
      name,
      pause: pause === null ? null : { start: pause * 60, end: pause * 60 + PAUSE_LENGTH },
      week: DAYS_IN_WEEK.map((day) => (days.includes(day) ? toRange(hours) : null)),
    }),
  );

  const services = blueprint.services.map(
    ([name, minutes, price, deposit, onlyBy = everyone], index): Service => ({
      id: idOf(String(index + 1)),
      name,
      minutes,
      price,
      deposit,
      pauseAfter: 0,
      staff: onlyBy.map(idOf),
      online: true,
    }),
  );

  const opening: OpeningHours = {
    weekdays: toRange(blueprint.weekdays),
    saturday: blueprint.saturday && toRange(blueprint.saturday),
    sunday: null,
  };

  return { team, services, opening, shiftChanges: [], daysOff: [] };
}

type FillQuery = { plan: SalonPlan; member: TeamMember; date: IsoDate; busyness: number };

function fillShift({ plan, member, date, busyness }: FillQuery, seed: number) {
  const shift = shiftOn(plan, member.id, date);
  const pause = breakOn(plan, member.id, date);
  const offered = plan.services.filter(({ staff }) => staff.includes(member.id));
  const visits: Omit<Visit, "id">[] = [];

  if (!shift) return visits;

  let start = shift.start;

  for (let step = seed; start < shift.end; step += 1) {
    const service = offered[Math.floor(seededRandom(step + 700) * offered.length)];
    const end = start + service.minutes;

    if (pause && overlaps({ start, end }, pause)) {
      start = pause.end;
      continue;
    }

    if (end > shift.end) break;

    if (seededRandom(step) > busyness) {
      start += STEP * 3;
      continue;
    }

    visits.push({
      date,
      staffId: member.id,
      start,
      end,
      pauseAfter: service.pauseAfter,
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      deposit: service.deposit,
      client: CLIENTS[Math.floor(seededRandom(step + 300) * CLIENTS.length)],
      email: null,
      depositPaid: service.deposit > 0,
      paidByCard: false,
      finished: false,
    });
    start = end;
  }

  return visits;
}

function pastVisits(plan: SalonPlan, today: IsoDate, seed: number): DemoVisit[] {
  const monday = mondayOf(today);

  return Array.from({ length: PAST_VISITS }, (_, index) => {
    const date = addDays(monday, (index - PAST_VISITS) * DAYS_BETWEEN);
    const working = plan.team.filter(({ id }) => shiftOn(plan, id, date));
    const member = working[index % Math.max(1, working.length)];

    return member ? fillShift({ plan, member, date, busyness: 1 }, seed + index).slice(0, 1) : [];
  }).flat();
}

function toDemoSalon(blueprint: Blueprint, salonIndex: number, today: IsoDate): DemoSalon {
  const { id, name, category, street, city, about, busyness } = blueprint;
  const plan = toPlan(blueprint);

  const visits = demoDays(today).flatMap((date, dayIndex) =>
    plan.team.flatMap((member, memberIndex) =>
      fillShift(
        { plan, member, date, busyness },
        10_000 * (salonIndex + 1) + 1_000 * dayIndex + 100 * memberIndex,
      ),
    ),
  );

  const past = withReviews(pastVisits(plan, today, 10_000 * (salonIndex + 1) + 5_000), {
    category,
    salonIndex: salonIndex + 1,
    every: 1,
  });

  return {
    info: { id, name, category, street, city, about },
    plan,
    leaves: [],
    visits: [...past, ...visits],
  };
}

export const DEMO_SALON_IDS = [BRZYTWA.id, ...BLUEPRINTS.map(({ id }) => id)];

const { name: CLIENT_NAME, email: CLIENT_EMAIL } = DEMO_ACCOUNTS.client;
const MASSAGE_ID = "spokojne-dlonie";

function giveToClient(visits: readonly DemoVisit[], chosen: readonly (DemoVisit | undefined)[]) {
  return visits.map((visit) =>
    chosen.includes(visit) ? { ...visit, client: CLIENT_NAME, email: CLIENT_EMAIL } : visit,
  );
}

function withClientVisits(salon: DemoSalon, today: IsoDate): DemoSalon {
  const { info, visits } = salon;
  const past = visits.filter(({ date }) => date < mondayOf(today));
  const lastWithout = past.findLast(({ review }) => !review);
  const lastWith = past.findLast(({ review }) => review?.text);
  const ahead = visits.find(({ date }) => date > addDays(today, 1));

  if (info.id === BRZYTWA.id) {
    return { ...salon, visits: giveToClient(visits, [lastWithout, lastWith]) };
  }

  return info.id === MASSAGE_ID
    ? { ...salon, visits: giveToClient(visits, [lastWithout, ahead]) }
    : salon;
}

export function demoSalons(today: IsoDate): DemoSalon[] {
  const history = demoHistory(today);
  const reviewed = withReviews(history.visits, {
    category: BRZYTWA.category,
    salonIndex: 0,
    every: REVIEW_EVERY,
  });

  const salons: DemoSalon[] = [
    {
      info: BRZYTWA,
      plan: { ...BRZYTWA_PLAN, shiftChanges: history.shiftChanges },
      leaves: demoLeaves(today),
      visits: [...reviewed, ...demoVisits(today)],
    },
    ...BLUEPRINTS.map((blueprint, index) => toDemoSalon(blueprint, index, today)),
  ];

  return salons.map((salon) => withClientVisits(salon, today));
}
