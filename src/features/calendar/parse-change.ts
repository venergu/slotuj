import { STAFF_IDS } from "@/data/salon";
import { parseIsoDate } from "@/lib/dates";
import { isRecord, isShortText, isUuid, isWholeNumber } from "@/lib/parse";
import type { Change } from "./changes";
import type { Visit } from "./visit";

function parsePlace(input: Record<string, unknown>) {
  const staffId = STAFF_IDS.find((id) => id === input.staffId);
  const { start } = input;

  if (!staffId || !isWholeNumber(start)) return null;

  return { staffId, start };
}

function parseVisit(input: unknown): Visit | null {
  if (!isRecord(input)) return null;

  const { id, client, email, serviceId, serviceName, end, pauseAfter, price, deposit } = input;
  const place = parsePlace(input);
  const date = parseIsoDate(input.date);

  if (!place || !date || !isUuid(id) || !isShortText(client)) return null;
  if (!isShortText(serviceId) || !isShortText(serviceName)) return null;
  if (!isWholeNumber(end) || !isWholeNumber(pauseAfter) || end <= place.start) return null;
  if (!isWholeNumber(price) || !isWholeNumber(deposit)) return null;
  if (email !== null && !isShortText(email)) return null;

  return {
    ...place,
    id,
    date,
    end,
    pauseAfter,
    serviceId,
    serviceName,
    price,
    deposit,
    client,
    email,
    depositPaid: input.depositPaid === true,
    finished: false,
  };
}

export function parseChange(input: unknown): Change | null {
  if (!isRecord(input)) return null;

  if (input.kind === "add") {
    const visit = parseVisit(input.visit);

    return visit && { kind: "add", visit };
  }

  const { id } = input;

  if (!isUuid(id)) return null;
  if (input.kind === "cancel") return { kind: "cancel", id };
  if (input.kind !== "move") return null;

  const place = parsePlace(input);

  return place && { kind: "move", id, ...place };
}
