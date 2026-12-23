import type { StaffRole } from "@/lib/roles";
import { BRZYTWA } from "./brzytwa";
import type { StaffId } from "./salon";

type DemoAccount = { name: string; email: string; salonId: string; staffId: StaffId | null };

export const DEMO_ACCOUNTS: Record<StaffRole, DemoAccount> = {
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
};
