import { STAFF_IDS } from "@/data/salon";
import { isRecord, isShortText } from "@/lib/parse";
import { BOOKING_DAYS, type SlotRequest, type StaffChoice } from "./availability";

const STAFF_CHOICES: readonly StaffChoice[] = ["any", ...STAFF_IDS];

export function parseSlotRequest(input: unknown): SlotRequest | null {
  if (!isRecord(input) || !isRecord(input.slot)) return null;

  const { serviceId, slot } = input;
  const { start } = slot;
  const staffChoice = STAFF_CHOICES.find((choice) => choice === input.staffChoice);
  const date = BOOKING_DAYS.find((day) => day === slot.date);

  if (!isShortText(serviceId) || !staffChoice || !date) return null;
  if (typeof start !== "number" || !Number.isInteger(start)) return null;

  return { serviceId, staffChoice, slot: { date, start } };
}
