import { toInstant } from "@/lib/clock";
import type { Reservation } from "./availability";

function toUtcStamp(moment: Date): string {
  return moment.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function toText(value: string): string {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");
}

export function buildCalendarFile({ salon, service, staffId, staffName, slot }: Reservation): string {
  const starts = toInstant({ date: slot.date, minute: slot.start });
  const ends = new Date(starts.getTime() + service.minutes * 60_000);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//slotuj//PL",
    "BEGIN:VEVENT",
    `UID:${slot.date}-${slot.start}-${staffId}@slotuj`,
    `DTSTAMP:${toUtcStamp(starts)}`,
    `DTSTART:${toUtcStamp(starts)}`,
    `DTEND:${toUtcStamp(ends)}`,
    `SUMMARY:${toText(service.name)}\\, ${toText(salon.name)}`,
    `DESCRIPTION:${toText(staffName)}`,
    `LOCATION:${toText(salon.street)}\\, ${toText(salon.city)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function downloadCalendarFile(reservation: Reservation): void {
  const file = new Blob([buildCalendarFile(reservation)], { type: "text/calendar" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = "wizyta.ics";
  link.click();
  URL.revokeObjectURL(url);
}
