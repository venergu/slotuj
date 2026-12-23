import { isRecord, isShortText } from "@/lib/parse";
import { BOOKING_DAYS, type SlotRequest } from "./availability";

export function parseSlotRequest(input: unknown): SlotRequest | null {
  if (!isRecord(input) || !isRecord(input.slot)) return null;

  const { salonId, serviceId, staffChoice, slot } = input;
  const { start } = slot;
  const date = BOOKING_DAYS.find((day) => day === slot.date);

  if (!isShortText(salonId) || !isShortText(serviceId) || !isShortText(staffChoice)) return null;
  if (!date) return null;
  if (typeof start !== "number" || !Number.isInteger(start)) return null;

  return { salonId, serviceId, staffChoice, slot: { date, start } };
}
