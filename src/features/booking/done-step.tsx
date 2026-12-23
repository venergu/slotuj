import Link from "next/link";
import type { Dispatch } from "react";
import { buttonClass } from "@/components/button";
import { Cornice } from "@/components/cornice";
import type { Reservation } from "./availability";
import type { BookingSetup } from "./booking-flow";
import type { BookingAction } from "./booking-state";
import { downloadCalendarFile } from "./calendar-file";
import { describeReservation } from "./reservation-text";

type DoneStepProps = {
  reservation: Reservation;
  email: string;
  setup: BookingSetup;
  dispatch: Dispatch<BookingAction>;
};

export function DoneStep(props: DoneStepProps) {
  return (
    <>
      <PhoneDone {...props} />
      <DesktopDone {...props} />
    </>
  );
}

function DesktopDone({ reservation, email, setup, dispatch }: DoneStepProps) {
  const visit = describeReservation(reservation);

  return (
    <main className="mx-auto hidden max-w-[1200px] flex-wrap items-center gap-x-[72px] gap-y-12 px-6 py-14 md:flex">
      <div className="min-w-0 flex-[1_1_min(340px,100%)]">
        <Cornice />
        <div className="mt-1 bg-wall px-10 pt-12 pb-14">
          <div className="flex flex-col gap-1.5 rounded-[48px_48px_4px_4px] bg-lamp px-7 pt-12 pb-8">
            <span className="text-[20px] font-semibold">{visit.day}</span>
            <span className="display text-[112px] leading-[.95] tracking-[-0.05em] tabular-nums">
              {visit.time}
            </span>
            <span className="text-[18px] font-semibold">{visit.service}</span>
            <span>{visit.staffWithTime}</span>
          </div>
        </div>
      </div>
      <div className="flex min-w-0 flex-[1.2_1_min(420px,100%)] flex-col gap-6">
        <h1 className="display text-[60px] leading-none tracking-[-0.03em] text-balance">
          Okienko jest Twoje
        </h1>
        <p className="max-w-[34em] text-[19px] text-pretty">
          {visit.deposit > 0 && `Zaliczka ${visit.deposit} zł wpłynęła. `}
          {setup.emailsOn && `Potwierdzenie wysyłamy na ${email}.`}
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => downloadCalendarFile(reservation)}
            className={buttonClass({ variant: "wall", size: "lg" })}
          >
            Dodaj do kalendarza
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "bookAnother" })}
            className={buttonClass({ variant: "outline", size: "lg" })}
          >
            Zarezerwuj kolejną
          </button>
        </div>
        <p className="max-w-[34em] text-muted">
          {visit.salon}, {visit.address}. Na miejscu zapłacisz {visit.rest} zł. <ChangeHint {...setup} />
        </p>
      </div>
    </main>
  );
}

function PhoneDone({ reservation, email, setup }: DoneStepProps) {
  const visit = describeReservation(reservation);

  return (
    <main className="flex min-h-dvh bg-wall px-5 pt-9 md:hidden">
      <div className="flex flex-1 flex-col gap-1.5 rounded-t-[175px] bg-lamp px-7 pt-[88px] pb-8">
        <span className="text-center text-[18px] font-semibold">{visit.day}</span>
        <span className="display text-center text-[124px] leading-[.9] tracking-[-0.06em] tabular-nums">
          {visit.time}
        </span>
        <h1 className="display mt-9 mb-1 text-[38px] leading-none tracking-[-0.03em]">
          Okienko jest Twoje
        </h1>
        <p className="text-[17px] text-pretty">
          {visit.service}, {visit.staff}. {setup.emailsOn && `Potwierdzenie wysyłamy na ${email}.`}
        </p>
        <p className="mt-2 text-[17px]">
          {visit.salon}, {visit.address}
          <br />
          Na miejscu zapłacisz {visit.rest} zł
        </p>
        <div className="mt-auto flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => downloadCalendarFile(reservation)}
            className={buttonClass({ variant: "wall", size: "lg" })}
          >
            Dodaj do kalendarza
          </button>
          <p className="text-center text-[15px]">
            <ChangeHint {...setup} />
          </p>
        </div>
      </div>
    </main>
  );
}

function ChangeHint({ signedIn, emailsOn }: BookingSetup) {
  if (!signedIn && !emailsOn) return "Żeby zmienić termin, skontaktuj się z salonem.";

  if (!signedIn) {
    return (
      <>
        Żeby zmienić termin,{" "}
        <Link href="/rejestracja" className="font-semibold underline underline-offset-[3px]">
          załóż konto
        </Link>{" "}
        na ten sam e-mail.
      </>
    );
  }

  return (
    <>
      Termin przełożysz lub odwołasz w{" "}
      <Link href="/konto" className="font-semibold underline underline-offset-[3px]">
        Moich wizytach
      </Link>
      .
    </>
  );
}
