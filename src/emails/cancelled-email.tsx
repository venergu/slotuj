import type { Reservation } from "@/features/booking/availability";
import { describeReservation } from "@/features/booking/reservation-text";
import { firstNameOf } from "@/lib/names";
import { Card, Details, EmailButton, EmailText, Heading, LitWindow, Paragraph } from "./parts";

export type CancelledBy = "client" | "salon";

type CancelledEmailProps = {
  reservation: Reservation;
  clientName: string;
  by: CancelledBy;
  refunded: boolean;
  salonUrl: string;
};

export function CancelledEmail(props: CancelledEmailProps) {
  const { reservation, clientName, by, refunded, salonUrl } = props;
  const visit = describeReservation(reservation);

  return (
    <EmailText>
      <LitWindow day={visit.day} time={visit.time} dark />
      <Card>
        <Heading>
          {by === "salon"
            ? `${firstNameOf(clientName)}, salon odwołał Twoją wizytę`
            : `${firstNameOf(clientName)}, wizyta jest odwołana`}
        </Heading>
        <Details
          rows={[
            ["Usługa", visit.service],
            ["U kogo", visit.staff],
            ["Gdzie", `${visit.salon}, ${visit.address}`],
          ]}
        />
        {visit.deposit > 0 && (
          <Paragraph>
            {refunded
              ? `Zaliczka ${visit.deposit} zł wraca na kartę, którą była zapłacona. Bank zwykle księguje ją w kilka dni.`
              : `Zaliczka ${visit.deposit} zł nie wraca, bo do wizyty zostało mniej niż 24 godziny.`}
          </Paragraph>
        )}
        <EmailButton href={salonUrl}>Wybierz inny termin</EmailButton>
      </Card>
    </EmailText>
  );
}
