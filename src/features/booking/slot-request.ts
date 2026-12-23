import { SERVICE_IDS, STAFF_IDS } from "@/data/salon";
import { BOOKING_DAYS, slotStarts, type SlotRequest, type StaffChoice } from "./availability";

const STAFF_CHOICES: readonly StaffChoice[] = ["any", ...STAFF_IDS];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseSlotRequest(input: unknown): SlotRequest | null {
  if (!isRecord(input) || !isRecord(input.slot)) return null;

  const { slot } = input;
  const serviceId = SERVICE_IDS.find((id) => id === input.serviceId);
  const staffChoice = STAFF_CHOICES.find((choice) => choice === input.staffChoice);
  const date = BOOKING_DAYS.find((day) => day === slot.date);

  if (!serviceId || !staffChoice || !date) return null;

  const start = slotStarts(serviceId).find((candidate) => candidate === slot.start);

  return start === undefined ? null : { serviceId, staffChoice, slot: { date, start } };
}
