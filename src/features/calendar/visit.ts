import type { StaffId } from "@/data/salon";
import type { IsoDate } from "@/lib/dates";

export type Visit = {
  id: string;
  date: IsoDate;
  staffId: StaffId;
  start: number;
  end: number;
  pauseAfter: number;
  serviceId: string;
  serviceName: string;
  price: number;
  deposit: number;
  client: string;
  email: string | null;
  depositPaid: boolean;
  paidByCard: boolean;
  finished: boolean;
};
