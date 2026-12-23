import { describe, expect, it } from "vitest";
import { freeStarts } from "./free-starts";

describe("freeStarts", () => {
  it("offers every step of an empty shift", () => {
    const shift = { start: 600, end: 720 };

    expect(freeStarts({ shift, busy: [], minutes: 30, step: 30 })).toEqual([600, 630, 660, 690]);
  });

  it("does not offer a visit that would end after the shift", () => {
    const shift = { start: 600, end: 720 };

    expect(freeStarts({ shift, busy: [], minutes: 45, step: 30 })).toEqual([600, 630, 660]);
  });

  it("skips every start that would run into a booked visit", () => {
    const shift = { start: 600, end: 780 };
    const busy = [{ start: 660, end: 705 }];

    expect(freeStarts({ shift, busy, minutes: 45, step: 15 })).toEqual([600, 615, 705, 720, 735]);
  });

  it("lets visits touch each other", () => {
    const shift = { start: 600, end: 690 };
    const busy = [{ start: 630, end: 660 }];

    expect(freeStarts({ shift, busy, minutes: 30, step: 30 })).toEqual([600, 660]);
  });

  it("notices a booked visit shorter than the new one", () => {
    const shift = { start: 600, end: 690 };
    const busy = [{ start: 630, end: 645 }];

    expect(freeStarts({ shift, busy, minutes: 90, step: 15 })).toEqual([]);
  });

  it("does not care about the order of booked visits", () => {
    const shift = { start: 600, end: 780 };
    const busy = [
      { start: 720, end: 750 },
      { start: 600, end: 660 },
    ];

    expect(freeStarts({ shift, busy, minutes: 30, step: 30 })).toEqual([660, 690, 750]);
  });
});
