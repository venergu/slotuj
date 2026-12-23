import type { Reservation } from "@/features/booking/availability";
import { isDayAhead } from "@/features/booking/change-rules";
import { describeReservation } from "@/features/booking/reservation-text";
import { firstNameOf } from "@/lib/names";
import { Card, Details, EmailButton, EmailText, Heading, LitWindow, SmallPrint } from "./parts";

export type VisitEmailNews = "booked" | "moved" | "reminder";

const HEADINGS: Record<VisitEmailNews, string> = {
  booked: "okienko jest Twoje",
  moved: "masz nowy termin",
  reminder: "do zobaczenia jutro",
};

type VisitEmailProps = {
  reservation: Reservation;
  clientName: string;
  calendarUrl: string;
  manageUrl: string;
  hasAccount: boolean;
  news?: VisitEmailNews;
};

export function VisitEmail(props: VisitEmailProps) {
  const { reservation, clientName, calendarUrl, manageUrl, hasAccount, news = "booked" } = props;
  const visit = describeReservation(reservation);
  const canMove = isDayAhead(reservation.slot);

  return (
    <EmailText>
      <LitWindow day={visit.day} time={visit.time} />
      <Card>
        <Heading>
          {firstNameOf(clientName)}, {HEADINGS[news]}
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
          {canMove ? "Przełóż lub odwołaj" : "Odwołaj wizytę"}
        </EmailButton>
        {!hasAccount && (
          <SmallPrint>
            Żeby {canMove ? "zmienić termin" : "odwołać wizytę"}, załóż konto na ten adres e-mail i go
            potwierdź. Ta wizyta sama się tam pojawi.
          </SmallPrint>
        )}
        {visit.deposit > 0 && (
          <SmallPrint>
            {canMove
              ? `Zwrócimy całą zaliczkę, jeśli odwołasz do ${visit.refundDeadline}.`
              : "Do wizyty zostało mniej niż 24 godziny, więc zaliczka nie wróci po odwołaniu."}
          </SmallPrint>
        )}
      </Card>
    </EmailText>
  );
}
