import { describe, expect, it } from "vitest";
import { readDatabaseAddress } from "./database-address";

const HOST = "postgresql://user:pass@db.example/app";

describe("readDatabaseAddress", () => {
  it.each([
    [`${HOST}?sslmode=require`, `${HOST}?sslmode=verify-full`],
    [
      `${HOST}?channel_binding=require&sslmode=require&connect_timeout=5`,
      `${HOST}?channel_binding=require&sslmode=verify-full&connect_timeout=5`,
    ],
  ])("always checks the certificate of an online database", (address, expected) => {
    expect(readDatabaseAddress(address)).toBe(expected);
  });

  it.each([HOST, `${HOST}?sslmode=disable`, `${HOST}?sslmode=verify-full`, undefined])(
    "leaves %j as it is",
    (address) => {
      expect(readDatabaseAddress(address)).toBe(address);
    },
  );
});
