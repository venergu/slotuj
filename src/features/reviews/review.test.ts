import { describe, expect, it } from "vitest";
import { canReview, formatAverage, LONGEST_REVIEW, parseOpinion, parseReply, signReview } from "./review";

const NOW = { date: "2027-01-13", minute: 740 } as const;
const VISIT = { date: NOW.date, end: 740, finished: false, cancelled: false } as const;

describe("canReview", () => {
  it("opens when the visit ends, not when it starts", () => {
    expect(canReview({ ...VISIT, end: 741 }, NOW)).toBe(false);
    expect(canReview(VISIT, NOW)).toBe(true);
  });

  it("opens earlier when the salon marks the visit as finished", () => {
    expect(canReview({ ...VISIT, end: 780, finished: true }, NOW)).toBe(true);
  });

  it("looks at the day before the hour", () => {
    expect(canReview({ ...VISIT, date: "2027-01-12", end: 1100 }, NOW)).toBe(true);
    expect(canReview({ ...VISIT, date: "2027-01-14", end: 600 }, NOW)).toBe(false);
  });

  it("stays closed for a cancelled visit", () => {
    expect(canReview({ ...VISIT, date: "2027-01-12", cancelled: true }, NOW)).toBe(false);
  });
});

describe("parseOpinion", () => {
  it("trims the text and allows stars alone", () => {
    expect(parseOpinion({ stars: 4, text: "  Super  " })).toEqual({ stars: 4, text: "Super" });
    expect(parseOpinion({ stars: 1, text: " " })).toEqual({ stars: 1, text: "" });
  });

  it.each([
    null,
    "5",
    { stars: 5 },
    { stars: 0, text: "" },
    { stars: 6, text: "" },
    { stars: 4.5, text: "" },
    { stars: "5", text: "" },
    { stars: 5, text: "a".repeat(LONGEST_REVIEW + 1) },
  ])("refuses %j", (input) => {
    expect(parseOpinion(input)).toBeNull();
  });
});

describe("parseReply", () => {
  it("trims the reply", () => {
    expect(parseReply("  Dziękujemy!\n")).toBe("Dziękujemy!");
  });

  it.each([undefined, 5, "", "  ", "a".repeat(LONGEST_REVIEW + 1)])("refuses %j", (input) => {
    expect(parseReply(input)).toBeNull();
  });
});

describe("signReview", () => {
  it.each([
    ["Ewa Lis", "Ewa L."],
    ["  Anna  Maria Żak ", "Anna Ż."],
    ["Ewa", "Ewa"],
    ["", "Klient"],
    [null, "Klient"],
  ])("signs %j as %j, without the full surname", (name, expected) => {
    expect(signReview(name)).toBe(expected);
  });
});

it("writes the average the Polish way", () => {
  expect([5, 4.75, 4.333].map(formatAverage)).toEqual(["5,0", "4,8", "4,3"]);
});
