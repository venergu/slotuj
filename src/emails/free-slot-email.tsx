import { formatLongDay } from "@/lib/dates";
import { firstNameOf } from "@/lib/names";
import { formatTime } from "@/lib/time";
import type { MyWait } from "@/features/waitlist/wait";
import {
  Card,
  Details,
  EmailButton,
  EmailText,
  Heading,
  LitWindow,
  Paragraph,
  SmallPrint,
} from "./parts";

type FreeSlotEmailProps = {
  wait: MyWait;
  clientName: string;
  start: number;
  others: readonly number[];
  bookingUrl: string;
  accountUrl: string;
};

export function FreeSlotEmail(props: FreeSlotEmailProps) {
  const { wait, clientName, start, others, bookingUrl, accountUrl } = props;
  const { salon, serviceName, staffName, date } = wait;

  return (
    <EmailText>
      <LitWindow day={formatLongDay(date)} time={formatTime(start)} />
      <Card>
        <Heading>{firstNameOf(clientName)}, zwolniło się okienko</Heading>
        <Details
          rows={[
            ["Usługa", serviceName],
            ["U kogo", staffName ?? "Ktokolwiek"],
            ["Gdzie", `${salon.name}, ${salon.street}, ${salon.city}`],
          ]}
        />
        {others.length > 0 && (
          <Paragraph>Wolne jest też o {others.map(formatTime).join(", ")}.</Paragraph>
        )}
        <EmailButton href={bookingUrl}>Zarezerwuj {formatTime(start)}</EmailButton>
        <SmallPrint>
          Nie trzymamy tego okienka, dostanie je ten, kto pierwszy zarezerwuje. Nie chcesz już
          czekać? Usuń je w <a href={accountUrl}>Moich wizytach</a>.
        </SmallPrint>
      </Card>
    </EmailText>
  );
}
