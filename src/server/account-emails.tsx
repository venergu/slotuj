import { AccountEmail } from "@/emails/account-email";
import { EmailDocument } from "@/emails/parts";
import { PRODUCT_NAME } from "@/data/salon";
import { siteUrl } from "@/lib/site";
import { sendLater } from "./email";

type Letter = { to: string; token: string };

export function sendAddressCheck({ to, token }: Letter): void {
  const subject = "Potwierdź swój adres e-mail";
  const query = new URLSearchParams({ token, callbackURL: "/konto" });

  sendLater(async () => ({
    to,
    subject,
    body: (
      <EmailDocument title={subject}>
        <AccountEmail
          heading={subject}
          text={`Ktoś założył konto w ${PRODUCT_NAME} na ten adres. Potwierdź go, a zobaczysz na koncie też wizyty zarezerwowane wcześniej bez logowania.`}
          button="Potwierdzam adres"
          url={siteUrl(`/api/auth/verify-email?${query}`)}
          warning="Link działa przez godzinę. Jeśli to nie Ty, nie klikaj i zignoruj tę wiadomość."
        />
      </EmailDocument>
    ),
  }));
}

export function sendPasswordReset({ to, token }: Letter): void {
  const subject = "Ustaw nowe hasło";

  sendLater(async () => ({
    to,
    subject,
    body: (
      <EmailDocument title={subject}>
        <AccountEmail
          heading={subject}
          text={`Dostaliśmy prośbę o nowe hasło do konta w ${PRODUCT_NAME}.`}
          button="Ustaw nowe hasło"
          url={siteUrl(`/haslo/nowe?${new URLSearchParams({ token })}`)}
          warning="Link działa przez godzinę i tylko raz. Jeśli to nie Ty, zignoruj tę wiadomość, hasło się nie zmieni."
        />
      </EmailDocument>
    ),
  }));
}
