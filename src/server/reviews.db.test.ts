import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { READY_REPLIES, type Opinion } from "@/features/reviews/review";
import { toDate, type IsoDate } from "@/lib/dates";
import { changeVisits } from "./calendar";
import { loadCatalogue } from "./catalogue";
import { db } from "./db";
import {
  loadPanelReviews,
  loadSalonReviews,
  removeReply,
  removeReview,
  saveReply,
  saveReview,
} from "./reviews";
import { addNeighbour, NEIGHBOUR_ID, resetSalon, SALON_ID } from "./test-salon";
import { loadClientVisits } from "./visits";

const EWA = { id: "ewa", shared: false };
const JAN = { id: "jan", shared: false };
const DEMO = { id: "demo-client", shared: true };
const GREAT: Opinion = { stars: 5, text: "Świetna broda." };
const YESTERDAY = "2027-01-12";
const NOT_YET = "Opinię można dodać dopiero po wizycie.";
const GONE = "Tej wizyty nie można ocenić.";

type Booking = { date?: IsoDate; start?: number; clientId?: string; clientName?: string };

async function book(booking: Booking = {}, extra: object = {}) {
  const { date = YESTERDAY, start = 600, clientId = EWA.id, clientName = "Ewa Lis" } = booking;
  const { id } = await db.visit.create({
    data: {
      date: toDate(date),
      startMinute: start,
      endMinute: start + 45,
      staffId: "kuba",
      serviceId: "cut",
      serviceName: "Strzyżenie męskie",
      price: 90,
      deposit: 20,
      clientId,
      clientName,
      clientEmail: "ewa@example.com",
      ...extra,
    },
  });

  return id;
}

beforeEach(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.user.createMany({
    data: [EWA, JAN, DEMO].map(({ id, shared }) => ({
      id,
      shared,
      name: id,
      email: `${id}@example.com`,
    })),
  });
});

afterAll(async () => {
  await resetSalon();
  await db.user.deleteMany();
  await db.$disconnect();
});

describe("reviewing a visit", () => {
  it("publishes it under a short name, without the surname or the email", async () => {
    const id = await book();

    expect(await saveReview(EWA, id, GREAT)).toBeNull();

    const reviews = await loadSalonReviews(SALON_ID);

    expect(reviews).toEqual({
      rating: { average: 5, count: 1 },
      latest: [
        {
          ...GREAT,
          id,
          reply: "",
          author: "Ewa L.",
          date: YESTERDAY,
          serviceName: "Strzyżenie męskie",
          staffName: "Kuba Wrona",
        },
      ],
    });
    expect(await loadClientVisits(EWA.id)).toMatchObject([{ review: GREAT }]);
  });

  it("is open once the visit ends and earlier when the salon finishes it", async () => {
    const today = "2027-01-13";
    const running = await book({ date: today, start: 700 });
    const ended = await book({ date: today, start: 645 });
    const finished = await book({ date: today, start: 750 }, { finishedAt: new Date() });

    expect(await saveReview(EWA, running, GREAT)).toBe(NOT_YET);
    expect(await saveReview(EWA, ended, GREAT)).toBeNull();
    expect(await saveReview(EWA, finished, GREAT)).toBeNull();
  });

  it("is closed for other people, cancelled visits and visits that were never paid", async () => {
    const id = await book();
    const cancelled = await book({ start: 700 }, { cancelledAt: new Date() });
    const held = await book({ start: 800 }, { heldUntil: new Date() });

    expect(await saveReview(JAN, id, GREAT)).toBe(GONE);
    expect(await saveReview(EWA, cancelled, GREAT)).toBe(GONE);
    expect(await saveReview(EWA, held, GREAT)).toBe(GONE);
    expect(await db.review.count()).toBe(0);
  });

  it("keeps one review for one visit, even when sent many times at once", async () => {
    const id = await book();

    await Promise.all([1, 2, 3, 4].map(() => saveReview(EWA, id, GREAT)));
    await saveReview(EWA, id, { stars: 2, text: "Jednak nie." });

    expect(await loadSalonReviews(SALON_ID)).toMatchObject({
      rating: { average: 2, count: 1 },
      latest: [{ stars: 2, text: "Jednak nie." }],
    });
  });

  it("saves only stars from the shared demo account", async () => {
    const id = await book({ clientId: DEMO.id });

    expect(await saveReview(DEMO, id, GREAT)).toBeNull();
    expect(await loadSalonReviews(SALON_ID)).toEqual({
      rating: { average: 5, count: 1 },
      latest: [],
    });
  });

  it("can be removed only by its author", async () => {
    const id = await book();

    await saveReview(EWA, id, GREAT);
    await removeReview(JAN.id, id);
    expect(await db.review.count()).toBe(1);

    await removeReview(EWA.id, id);
    expect(await loadSalonReviews(SALON_ID)).toEqual({ rating: null, latest: [] });
  });

  it("never lets the database keep a rating outside 1 to 5", async () => {
    const visitId = await book();

    for (const stars of [0, 6]) {
      await expect(
        db.review.create({ data: { visitId, salonId: SALON_ID, stars } }),
      ).rejects.toThrow(/reviews_stars_range/);
    }
  });
});

describe("a salon's reply", () => {
  const OWNER = { salonId: SALON_ID, shared: false };
  const NEIGHBOUR = { salonId: NEIGHBOUR_ID, shared: false };
  const THANKS = "Dziękujemy, do zobaczenia!";
  const CHANGED = "Klient właśnie zmienił tę opinię. Przeczytaj ją jeszcze raz.";

  async function review(opinion = GREAT) {
    const id = await book();

    await saveReview(EWA, id, opinion);

    return id;
  }

  const replyOf = async () => (await loadPanelReviews(SALON_ID)).latest[0]?.reply;

  it("shows under the review for everyone and for its author", async () => {
    const visitId = await review();

    expect(await saveReply(OWNER, { visitId, reply: THANKS, seen: GREAT })).toBeNull();
    expect((await loadSalonReviews(SALON_ID)).latest).toMatchObject([{ reply: THANKS }]);
    expect(await loadClientVisits(EWA.id)).toMatchObject([{ review: { reply: THANKS } }]);

    await removeReply(SALON_ID, visitId);
    expect(await replyOf()).toBe("");
  });

  it("cannot be written or removed by another salon", async () => {
    await addNeighbour();

    const visitId = await review();

    expect(await saveReply(NEIGHBOUR, { visitId, reply: THANKS, seen: GREAT })).toBe(CHANGED);
    expect(await replyOf()).toBe("");

    await saveReply(OWNER, { visitId, reply: THANKS, seen: GREAT });
    await removeReply(NEIGHBOUR_ID, visitId);
    expect(await replyOf()).toBe(THANKS);
  });

  it("disappears when the client changes the review, but not when nothing changed", async () => {
    const visitId = await review();

    await saveReply(OWNER, { visitId, reply: THANKS, seen: GREAT });
    await saveReview(EWA, visitId, GREAT);
    expect(await replyOf()).toBe(THANKS);

    await saveReview(EWA, visitId, { ...GREAT, stars: 1 });
    expect(await replyOf()).toBe("");
  });

  it("never lands under words the salon has not read", async () => {
    const angry: Opinion = { stars: 1, text: "Oszukali mnie." };
    const visitId = await review();

    await saveReview(EWA, visitId, angry);
    expect(await saveReply(OWNER, { visitId, reply: THANKS, seen: GREAT })).toBe(CHANGED);

    await Promise.all([
      saveReview(EWA, visitId, GREAT),
      saveReply(OWNER, { visitId, reply: "Przepraszamy.", seen: angry }),
    ]);
    expect(await loadPanelReviews(SALON_ID)).toMatchObject({ latest: [{ ...GREAT, reply: "" }] });
  });

  it("needs a review with words", async () => {
    const seen: Opinion = { stars: 5, text: "" };
    const visitId = await review(seen);

    expect(await saveReply(OWNER, { visitId, reply: THANKS, seen })).toBe(CHANGED);
  });

  it("from the shared demo account can only be a ready one", async () => {
    const visitId = await review();
    const demo = { ...OWNER, shared: true };

    expect(await saveReply(demo, { visitId, reply: THANKS, seen: GREAT })).toContain("gotową");
    expect(await replyOf()).toBe("");
    expect(await saveReply(demo, { visitId, reply: READY_REPLIES[0], seen: GREAT })).toBeNull();
  });
});

describe("a rating of a salon", () => {
  it("counts every review and shows it in the catalogue of that salon only", async () => {
    await addNeighbour();
    await saveReview(EWA, await book(), GREAT);
    await saveReview(JAN, await book({ start: 700, clientId: JAN.id }), { stars: 4, text: "" });

    const cards = await loadCatalogue();
    const ratingOf = (id: string) => cards.find(({ salon }) => salon.id === id)?.rating;

    expect(ratingOf(SALON_ID)).toEqual({ average: 4.5, count: 2 });
    expect(ratingOf(NEIGHBOUR_ID)).toBeNull();
  });

  it("cannot be improved by an owner who cancels the visit afterwards", async () => {
    const id = await book();

    await saveReview(EWA, id, { stars: 1, text: "Nie polecam." });
    await changeVisits(SALON_ID, YESTERDAY, { kind: "cancel", id });

    expect((await loadSalonReviews(SALON_ID)).rating).toEqual({ average: 1, count: 1 });
  });
});

it("a client's page never carries the name and email typed while booking", async () => {
  await book();

  const [visit] = await loadClientVisits(EWA.id);

  expect(visit).not.toHaveProperty("email");
  expect(visit).not.toHaveProperty("client");
});
