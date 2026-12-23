export type TimeRange = { start: number; end: number };

export function formatTime(minutes: number): string {
  const rest = String(minutes % 60).padStart(2, "0");

  return `${Math.floor(minutes / 60)}:${rest}`;
}

export function formatRange({ start, end }: TimeRange): string {
  return `${formatTime(start)} do ${formatTime(end)}`;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [hours && `${hours} h`, rest && `${rest} min`];

  return parts.filter(Boolean).join(" ");
}

export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return a.start < b.end && a.end > b.start;
}
