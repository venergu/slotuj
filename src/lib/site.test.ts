import { describe, expect, it } from "vitest";
import { readSiteAddress } from "./site";

const VERCEL_PROJECT_PRODUCTION_URL = "slotuj.example.app";

describe("readSiteAddress", () => {
  it("uses the address from the settings first", () => {
    const env = { BETTER_AUTH_URL: "https://okienko.example", VERCEL_PROJECT_PRODUCTION_URL };

    expect(readSiteAddress(env)).toBe("https://okienko.example");
  });

  it("takes the address from Vercel when none is set", () => {
    expect(readSiteAddress({ BETTER_AUTH_URL: "", VERCEL_PROJECT_PRODUCTION_URL })).toBe(
      "https://slotuj.example.app",
    );
  });

  it("falls back to this computer", () => {
    expect(readSiteAddress({})).toBe("http://localhost:3000");
  });
});
