import type { StaffRole } from "@/lib/roles";
import { SALON, STAFF, type StaffId } from "./salon";

type DemoAccount = { name: string; email: string; staffId: StaffId | null };

export const DEMO_ACCOUNTS: Record<StaffRole, DemoAccount> = {
  owner: { name: SALON.owner, email: "olga@example.com", staffId: null },
  employee: { name: STAFF.kuba.name, email: "kuba@example.com", staffId: "kuba" },
};
