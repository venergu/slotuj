import { isRecord } from "./parse";

const LOST = new Set(["P1001", "P1017", "ECONNRESET", "EPIPE", "ETIMEDOUT"]);
const PAUSES = [50, 250];

export function isLostConnection(error: unknown): boolean {
  if (!isRecord(error)) return false;
  if (typeof error.code === "string" && LOST.has(error.code)) return true;

  return typeof error.message === "string" && error.message.includes("Connection terminated");
}

export async function repeatWhenLost<Result>(read: () => Promise<Result>): Promise<Result> {
  for (const pause of PAUSES) {
    try {
      return await read();
    } catch (error) {
      if (!isLostConnection(error)) throw error;

      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }

  return read();
}
