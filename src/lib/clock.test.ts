import { describe, expect, it } from "vitest";
import { clockAt, toInstant } from "./clock";

describe("the clock in Poland", () => {
  it.each([
    ["2027-01-13T11:20:00Z", "2027-01-13", 740],
    ["2027-07-13T10:20:00Z", "2027-07-13", 740],
    ["2026-12-31T23:30:00Z", "2027-01-01", 30],
    ["2027-01-13T23:00:00Z", "2027-01-14", 0],
  ])("reads %s as %s, minute %i", (instant, date, minute) => {
    expect(clockAt(new Date(instant))).toEqual({ date, minute });
  });

  it.each([
    ["2027-01-14", 870, "2027-01-14T13:30:00.000Z"],
    ["2027-07-14", 870, "2027-07-14T12:30:00.000Z"],
    ["2027-03-28", 600, "2027-03-28T08:00:00.000Z"],
    ["2027-10-31", 600, "2027-10-31T09:00:00.000Z"],
  ] as const)("turns %s, minute %i into %s", (date, minute, instant) => {
    expect(toInstant({ date, minute }).toISOString()).toBe(instant);
  });
});
