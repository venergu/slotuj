"use server";

import { clock } from "@/lib/clock";
import { isUuid } from "@/lib/parse";
import type { SaveResult } from "@/lib/use-saved";
import { getClient, requireClient } from "@/server/session";
import { addWait, loadMyWaits, removeWait } from "@/server/waitlist";
import { parseWish, type MyWait } from "./wait";

const WRONG = "Nie udało się tego zapisać. Odśwież stronę i spróbuj jeszcze raz.";
const SIGNED_OUT = "Zaloguj się na konto klienta, żeby czekać na okienko.";

export async function waitForSlot(input: unknown): Promise<string | null> {
  const client = await getClient();
  const wish = parseWish(input, clock().date);

  if (!client) return SIGNED_OUT;

  return wish ? addWait(client.id, wish) : WRONG;
}

export async function stopWaiting(waitId: unknown): Promise<SaveResult<readonly MyWait[]>> {
  const { id } = await requireClient();

  if (isUuid(waitId)) await removeWait(id, waitId);

  return { problem: isUuid(waitId) ? null : WRONG, saved: await loadMyWaits(id) };
}
