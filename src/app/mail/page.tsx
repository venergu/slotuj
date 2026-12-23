import type { Metadata } from "next";
import { BRZYTWA } from "@/data/brzytwa";
import { DEMO_SERVICES } from "@/data/demo-plan";
import { VisitEmail } from "@/emails/visit-email";
import type { Reservation } from "@/features/booking/availability";

export const metadata: Metadata = { title: "Mail z potwierdzeniem" };

const RESERVATION: Reservation = {
  salon: BRZYTWA,
  service: DEMO_SERVICES[0],
  staffId: "kuba",
  staffName: "Kuba Wrona",
  slot: { date: "2027-01-14", start: 870 },
};

export default function EmailPreviewPage() {
  return (
    <main className="mx-auto max-w-[640px] px-4 py-8 sm:px-10">
      <div className="flex flex-col pb-5 text-[15px]">
        <strong className="text-[18px]">Potwierdzenie: czwartek 14 stycznia, 14:30</strong>
        <span className="text-muted">{BRZYTWA.name} do adam@example.com</span>
      </div>
      <VisitEmail
        reservation={RESERVATION}
        clientName="Adam Nowak"
        calendarUrl="/konto"
        manageUrl="/konto"
        hasAccount
        canMove
      />
    </main>
  );
}
