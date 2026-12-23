import { SERVICES, STAFF, type ServiceId, type StaffId } from "@/data/salon";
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

export function describeStaffAndTime(staffId: StaffId, serviceId: ServiceId): string {
  return `${STAFF[staffId].name}, ${SERVICES[serviceId].minutes} min`;
}

export function describeReservation({ serviceId, staffId, slot }: Reservation) {
  const service = SERVICES[serviceId];
  const dayBefore = addDays(slot.date, -1);

  return {
    day: formatLongDay(slot.date),
    time: formatTime(slot.start),
    service: service.name,
    serviceWithTime: `${service.name}, ${service.minutes} min`,
    staff: STAFF[staffId].name,
    staffGenitive: STAFF[staffId].genitive,
    staffWithTime: describeStaffAndTime(staffId, serviceId),
    deposit: service.deposit,
    rest: service.price - service.deposit,
    refundDeadline: `${weekdayOf(dayBefore).genitive} ${formatDayMonth(dayBefore)}, godz.\u00a0${formatTime(slot.start)}`,
  };
}
