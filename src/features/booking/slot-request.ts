import { clock } from "@/lib/clock";
import { isRecord, isShortText } from "@/lib/parse";
import { bookingDays, type Slot, type SlotRequest } from "./availability";

export function parseSlot(input: unknown): Slot | null {
  if (!isRecord(input)) return null;

  const { start } = input;
  const date = bookingDays(clock().date).find((day) => day === input.date);

  if (!date || typeof start !== "number" || !Number.isInteger(start)) return null;

  return { date, start };
}

export function parseSlotRequest(input: unknown): SlotRequest | null {
  if (!isRecord(input)) return null;

  const { salonId, serviceId, staffChoice } = input;
  const slot = parseSlot(input.slot);

  if (!isShortText(salonId) || !isShortText(serviceId) || !isShortText(staffChoice)) return null;

  return slot && { salonId, serviceId, staffChoice, slot };
}
