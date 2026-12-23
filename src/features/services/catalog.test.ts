import { describe, expect, it } from "vitest";
import { TEAM_IDS } from "@/data/brzytwa";
import { DEMO_SERVICES } from "@/data/demo-plan";
import { parseForm, readForm, toForm } from "./catalog";

const FORM = toForm(DEMO_SERVICES[0]);

describe("service form", () => {
  it("reads a correct form", () => {
    const { name, minutes, price, deposit, pauseAfter, staff } = DEMO_SERVICES[0];

    expect(readForm(FORM, TEAM_IDS)).toEqual(FORM);
    expect(parseForm(FORM)).toEqual({
      ok: true,
      values: { name, minutes, price, deposit, pauseAfter, staff },
    });
  });

  it.each([
    [{ name: " " }, "Wpisz nazwę usługi."],
    [{ minutes: "0" }, "Podaj czas w minutach, na przykład 45."],
    [{ minutes: "481" }, "Usługa może trwać do 480 minut."],
    [{ price: "12,50" }, "Podaj cenę w pełnych złotych."],
    [{ deposit: "1" }, "Zaliczka może wynosić 0 albo co najmniej 2 zł."],
    [{ deposit: "91" }, "Zaliczka nie może być wyższa niż cena."],
    [{ staff: [] }, "Zaznacz, kto wykonuje usługę."],
  ])("explains what is wrong with %j", (change, problem) => {
    expect(parseForm({ ...FORM, ...change })).toEqual({ ok: false, problem });
  });

  it("drops people who do not work here", () => {
    expect(readForm({ ...FORM, staff: ["olga", "igor"] }, TEAM_IDS)?.staff).toEqual(["igor"]);
  });

  it.each([null, { ...FORM, price: 90 }, { ...FORM, pauseAfter: 7 }, { ...FORM, staff: "kuba" }])(
    "rejects %j",
    (input) => {
      expect(readForm(input, TEAM_IDS)).toBeNull();
    },
  );
});
