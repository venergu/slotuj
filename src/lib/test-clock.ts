import { vi } from "vitest";

vi.mock("@/lib/clock", async (original) => ({
  ...(await original<typeof import("@/lib/clock")>()),
  clock: () => ({ date: "2027-01-13", minute: 740 }),
}));
