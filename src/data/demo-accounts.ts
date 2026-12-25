import type { Role } from "@/lib/roles";
import { BRZYTWA } from "./brzytwa";
import type { StaffId } from "./salon";

type DemoAccount = {
  name: string;
  email: string;
  salonId: string | null;
  staffId: StaffId | null;
};

export const DEMO_ACCOUNTS: Record<Role, DemoAccount> = {
  owner: {
    name: "Olga Brzoza",
    email: "olga@example.com",
    salonId: BRZYTWA.id,
    staffId: null,
  },
  employee: {
    name: "Kuba Wrona",
    email: "kuba@example.com",
    salonId: BRZYTWA.id,
    staffId: "kuba",
  },
  client: {
    name: "Wiktor Maj",
    email: "wiktor@example.com",
    salonId: null,
    staffId: null,
  },
};
