import type { Reservation } from "@/features/booking/availability";
import { isDayAhead } from "@/features/booking/change-rules";
import { describeReservation } from "@/features/booking/reservation-text";
import { firstNameOf } from "@/lib/names";
import { Card, Details, EmailButton, EmailText, Heading, LitWindow, SmallPrint } from "./parts";

type VisitEmailProps = {
  reservation: Reservation;
  clientName: string;
  calendarUrl: string;
  manageUrl: string;
  hasAccount: boolean;
  moved?: boolean;
};

export function VisitEmail(props: VisitEmailProps) {
  const { reservation, clientName, calendarUrl, manageUrl, hasAccount, moved = false } = props;
  const visit = describeReservation(reservation);
  const firstName = firstNameOf(clientName);

  return (
    <EmailText>
      <LitWindow day={visit.day} time={visit.time} />
      <Card>
        <Heading>
          {moved ? `${firstName}, masz nowy termin` : `${firstName}, okienko jest Twoje`}
        </Heading>
        <Details
          rows={[
            ["Usługa", visit.serviceWithTime],
            ["U kogo", visit.staff],
            ["Gdzie", `${visit.salon}, ${visit.address}`],
            ["Zaliczka", visit.deposit > 0 ? `${visit.deposit} zł, zapłacona` : "bez zaliczki"],
            ["Na miejscu", `${visit.rest} zł`],
          ]}
        />
        <EmailButton href={calendarUrl}>Dodaj do kalendarza</EmailButton>
        <EmailButton href={manageUrl} outline>
          Przełóż lub odwołaj
        </EmailButton>
        {!hasAccount && (
          <SmallPrint>
            Żeby zmienić termin, załóż konto na ten adres e-mail i go potwierdź. Ta wizyta sama się
            tam pojawi.
          </SmallPrint>
        )}
        {visit.deposit > 0 && (
          <SmallPrint>
            {isDayAhead(reservation.slot)
              ? `Zwrócimy całą zaliczkę, jeśli odwołasz do ${visit.refundDeadline}.`
              : "Do wizyty zostało mniej niż 24 godziny, więc zaliczka nie wróci po odwołaniu."}
          </SmallPrint>
        )}
      </Card>
    </EmailText>
  );
}
