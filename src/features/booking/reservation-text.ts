import { capitalize } from "@/lib/polish";
import { addDays, formatDayMonth, formatLongDay, weekdayOf } from "@/lib/dates";
import { formatTime } from "@/lib/time";
import type { Reservation, Slot } from "./availability";

export function describeSlot({ date, start }: Slot): string {
  return `${capitalize(weekdayOf(date).name)} ${formatDayMonth(date)}, ${formatTime(start)}`;
}

export function describeShortSlot({ date, start }: Slot): string {
  return `${weekdayOf(date).short} ${formatTime(start)}`;
}

export function describeStaffAndTime(staffName: string, minutes: number): string {
  return `${staffName}, ${minutes} min`;
}

export function describeReservation({ salon, service, staffName, slot }: Reservation) {
  const dayBefore = addDays(slot.date, -1);

  return {
    day: formatLongDay(slot.date),
    time: formatTime(slot.start),
    service: service.name,
    serviceWithTime: `${service.name}, ${service.minutes} min`,
    staff: staffName,
    staffWithTime: describeStaffAndTime(staffName, service.minutes),
    salon: salon.name,
    address: `${salon.street}, ${salon.city}`,
    deposit: service.deposit,
    rest: service.price - service.deposit,
    refundDeadline: `${weekdayOf(dayBefore).genitive} ${formatDayMonth(dayBefore)}, godz.\u00a0${formatTime(slot.start)}`,
  };
}
