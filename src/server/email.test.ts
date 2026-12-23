import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isMadeUp, readEmailSettings } from "@/lib/email-settings";
import { sendEmail } from "./email";

const EMAIL = { to: "ewa@poczta.pl", subject: "Cześć", body: createElement("p", null, "Zażółć <b>") };
const send = vi.fn<typeof fetch>();
const answer = (status: number) => Promise.resolve(new Response("{}", { status }));
const keyOf = (call: number) => new Headers(send.mock.calls[call][1]?.headers).get("idempotency-key");

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", send);
  vi.stubEnv("RESEND_API_KEY", "re_wymyslony");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  send.mockReset();
});

async function sendNow(email = EMAIL) {
  const result = sendEmail(email);

  await vi.runAllTimersAsync();

  return result;
}

describe("sending through Resend", () => {
  it("sends escaped HTML in Polish from the test sender", async () => {
    send.mockReturnValue(answer(200));

    expect(await sendNow()).toBe(true);

    const [url, request] = send.mock.calls[0];
    const body = JSON.parse(String(request?.body));

    expect(url).toBe("https://api.resend.com/emails");
    expect(new Headers(request?.headers).get("user-agent")).toBeTruthy();
    expect(body).toMatchObject({ from: "Okienko <onboarding@resend.dev>", to: ["ewa@poczta.pl"] });
    expect(body.html).toContain("Zażółć &lt;b&gt;");
  });

  it("tries again with the same key after a server problem", async () => {
    send.mockReturnValueOnce(answer(500)).mockRejectedValueOnce(new Error("offline"));
    send.mockReturnValueOnce(answer(200));

    expect(await sendNow()).toBe(true);
    expect(send).toHaveBeenCalledTimes(3);
    expect(new Set([keyOf(0), keyOf(1), keyOf(2)]).size).toBe(1);
  });

  it("gives up at once when Resend refuses, and never throws", async () => {
    send.mockReturnValue(answer(403));

    expect(await sendNow()).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not send to made up addresses", async () => {
    expect(await sendNow({ ...EMAIL, to: "adam@example.com" })).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("email settings", () => {
  it("are off without a key and a folder", () => {
    expect(readEmailSettings({})).toBeNull();
    expect(readEmailSettings({ RESEND_API_KEY: " ", EMAIL_FOLDER: "" })).toBeNull();
  });

  it("prefer Resend over the folder", () => {
    expect(readEmailSettings({ EMAIL_FOLDER: "mails" })?.kind).toBe("folder");
    expect(readEmailSettings({ EMAIL_FOLDER: "mails", RESEND_API_KEY: "re_x" })?.kind).toBe("resend");
  });

  it.each([
    ["adam@example.com", true],
    ["adam@salon.test", true],
    ["adam@myexample.com", false],
    ["adam@example.com.pl", false],
  ])("knows whether %s is made up", (address, madeUp) => {
    expect(isMadeUp(address)).toBe(madeUp);
  });
});
