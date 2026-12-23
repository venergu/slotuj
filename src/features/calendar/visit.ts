import type { ServiceId, StaffId } from "@/data/salon";
import type { IsoDate } from "@/lib/dates";

export type Visit = {
  id: string;
  date: IsoDate;
  staffId: StaffId;
  serviceId: ServiceId;
  start: number;
  client: string;
  email: string | null;
  depositPaid: boolean;
  finished: boolean;
};
