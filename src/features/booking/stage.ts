export const BOOKING_LABELS = ["Usługa", "Osoba", "Termin", "Dane"] as const;

export type Stage = "service" | "staff" | "choosing";

const STAGES: readonly Stage[] = ["service", "staff", "choosing"];

export function isStage(value: unknown): value is Stage {
  return STAGES.some((stage) => stage === value);
}
