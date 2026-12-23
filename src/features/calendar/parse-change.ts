import { SERVICE_IDS, STAFF_IDS, WEEK } from "@/data/salon";
import { isRecord, isShortText, isUuid } from "@/lib/parse";
import type { Change } from "./changes";
import type { Visit } from "./visit";

function parsePlace(input: Record<string, unknown>) {
  const staffId = STAFF_IDS.find((id) => id === input.staffId);
  const { start } = input;

  if (!staffId || typeof start !== "number" || !Number.isInteger(start)) return null;

  return { staffId, start };
}

function parseVisit(input: unknown): Visit | null {
  if (!isRecord(input)) return null;

  const { id, client, email, depositPaid } = input;
  const place = parsePlace(input);
  const date = WEEK.find((day) => day === input.date);
  const serviceId = SERVICE_IDS.find((candidate) => candidate === input.serviceId);

  if (!place || !date || !serviceId || !isUuid(id) || !isShortText(client)) return null;
  if (email !== null && !isShortText(email)) return null;

  return {
    ...place,
    id,
    date,
    serviceId,
    client,
    email,
    depositPaid: depositPaid === true,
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
