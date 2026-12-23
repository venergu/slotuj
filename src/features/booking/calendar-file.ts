import type { Reservation } from "./availability";

const WINTER_OFFSET = "+01:00";

function toUtcStamp(moment: Date): string {
  return moment.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function toText(value: string): string {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");
}

export function buildCalendarFile({ salon, service, staffId, staffName, slot }: Reservation): string {
  const midnight = new Date(`${slot.date}T00:00:00${WINTER_OFFSET}`).getTime();
  const starts = new Date(midnight + slot.start * 60_000);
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
