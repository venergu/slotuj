import { describe, expect, it } from "vitest";
import { readSiteAddress } from "./site";

const RENDER_EXTERNAL_URL = "https://slotuj.example.app";

describe("readSiteAddress", () => {
  it("uses the address from the settings first", () => {
    const env = { BETTER_AUTH_URL: "https://okienko.example", RENDER_EXTERNAL_URL };

    expect(readSiteAddress(env)).toBe("https://okienko.example");
  });

  it("takes the address from Render when none is set", () => {
    expect(readSiteAddress({ BETTER_AUTH_URL: "", RENDER_EXTERNAL_URL })).toBe(
      "https://slotuj.example.app",
    );
  });

  it("falls back to this computer", () => {
    expect(readSiteAddress({})).toBe("http://localhost:3000");
  });
});
