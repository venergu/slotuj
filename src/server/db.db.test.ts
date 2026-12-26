import { connect as openSocket, createServer, type AddressInfo, type Server } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { connect, db } from "./db";
import { resetSalon, SALON_ID } from "./test-salon";

let server: Server | null = null;
let dropped = 0;

async function connectThroughCuts(cuts: number) {
  const target = new URL(process.env.DATABASE_URL ?? "");

  dropped = 0;
  server = createServer((socket) => {
    socket.on("error", () => {});

    if (dropped < cuts) {
      dropped += 1;
      socket.once("data", () => socket.resetAndDestroy());
      return;
    }

    const database = openSocket(Number(target.port), target.hostname);

    database.on("error", () => socket.destroy());
    socket.on("close", () => database.destroy());
    socket.pipe(database).pipe(socket);
  });

  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));

  const address = new URL(target);

  address.hostname = "127.0.0.1";
  address.port = String((server.address() as AddressInfo).port);

  return connect(address.toString());
}

afterEach(async () => {
  server?.close();
  await resetSalon();
  await db.$disconnect();
});

describe("a connection lost while the server slept", () => {
  it("does not stop a page from reading", async () => {
    await resetSalon();

    const client = await connectThroughCuts(2);

    expect(await client.salon.count({ where: { id: SALON_ID } })).toBe(1);
    expect(dropped).toBe(2);
    await client.$disconnect();
  });

  it("is reported when it lasts", async () => {
    const client = await connectThroughCuts(100);

    await expect(client.salon.count()).rejects.toThrow();
    expect(dropped).toBe(3);
    await client.$disconnect();
  });

  it("never repeats a write", async () => {
    await resetSalon();

    const client = await connectThroughCuts(1);
    const rename = () => client.salon.updateMany({ where: { id: SALON_ID }, data: { about: "Raz" } });

    await expect(rename()).rejects.toThrow();
    expect(dropped).toBe(1);
    await client.$disconnect();
  });
});
