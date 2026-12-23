import { STAFF, type StaffId } from "@/data/salon";
import { capitalize } from "@/lib/polish";
import { addDays, formatDayMonth, formatLongDay, weekdayOf } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import type { Service } from "../salon/plan";
import type { Reservation, Slot } from "./availability";

export function describeSlot({ date, start }: Slot): string {
  return `${capitalize(weekdayOf(date).name)} ${formatDayMonth(date)}, ${formatTime(start)}`;
}

export function describeShortSlot({ date, start }: Slot): string {
  return `${weekdayOf(date).short} ${formatTime(start)}`;
}

export function describeStaffAndTime(staffId: StaffId, { minutes }: Service): string {
  return `${STAFF[staffId].name}, ${minutes} min`;
}

export function describeReservation({ service, staffId, slot }: Reservation) {
  const dayBefore = addDays(slot.date, -1);

  return {
    day: formatLongDay(slot.date),
    time: formatTime(slot.start),
    service: service.name,
    serviceWithTime: `${service.name}, ${service.minutes} min`,
    staff: STAFF[staffId].name,
    staffGenitive: STAFF[staffId].genitive,
    staffWithTime: describeStaffAndTime(staffId, service),
    deposit: service.deposit,
    rest: service.price - service.deposit,
    refundDeadline: `${weekdayOf(dayBefore).genitive} ${formatDayMonth(dayBefore)}, godz.\u00a0${formatTime(slot.start)}`,
  };
}
