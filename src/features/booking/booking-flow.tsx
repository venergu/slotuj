"use client";

import Link from "next/link";
import type { Dispatch } from "react";
import { CATEGORY_NAME } from "../salon/category";
import type { Rating, SalonReviews } from "../reviews/review";
import { REVIEWS_ID, SalonReviewsSection } from "../reviews/salon-reviews";
import { RatingLine } from "../reviews/stars";
import type { SalonInfo } from "../salon/plan";
import { AllSalonsLink, headerLink } from "./all-salons-link";
import { WaitPanel, type WaitNews } from "../waitlist/wait-panel";
import type { Availability, Slot, Wanted } from "./availability";
import type { BookingAction, BookingStart, BookingState, Step } from "./booking-state";
import type { Contact } from "./contact";
import { BookingSteps } from "./booking-steps";
import { DesktopChooser } from "./desktop-chooser";
import { DoneStep } from "./done-step";
import { PaymentStep } from "./payment-step";
import { PhoneChooser } from "./phone-chooser";
import { SalonDetails } from "./salon-details";
import { ServiceStage } from "./service-stage";
import { StaffStage } from "./staff-stage";
import { useBooking } from "./use-booking";
import { useStageFocus } from "./use-stage-focus";

export type ChooserProps = {
  state: BookingState;
  step: Extract<Step, { kind: "choosing" | "conflict" }>;
  pending: boolean;
  onReserve: (slot: Slot) => void;
  dispatch: Dispatch<BookingAction>;
};

export type BookingSetup = { signedIn: boolean; emailsOn: boolean; waitNews: WaitNews };

type BookingFlowProps = {
  availability: Availability;
  reviews: SalonReviews;
  setup: BookingSetup;
  contact: Contact;
  wantedServiceId?: string;
  wanted?: Wanted;
  rivalWaiting?: boolean;
};

export function BookingFlow(props: BookingFlowProps) {
  const { availability, reviews, setup, contact, wantedServiceId, wanted } = props;
  const { rivalWaiting = false } = props;
  const { salon, services } = availability.offer;
  const wantedService = services.find(({ id }) => id === wantedServiceId);
  const service = wantedService ?? services[0];

  if (!service) {
    return (
      <>
        <SalonHeader salon={salon} rating={reviews.rating} />
        <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-6">
          <h1 className="display text-[38px] leading-none tracking-[-0.03em] md:hidden">
            {salon.name}
          </h1>
          <p className="py-4 text-[18px]">
            Teraz nie przyjmujemy zapisów przez internet. Zadzwoń albo zajrzyj do nas.
          </p>
          <AllSalonsLink />
        </main>
        <SalonDetails {...availability.offer} />
        <SalonReviewsSection {...reviews} />
      </>
    );
  }

  return (
    <OpenBooking
      start={{ availability, service, contact, serviceKnown: wantedService !== undefined, wanted }}
      reviews={reviews}
      setup={setup}
      rivalWaiting={rivalWaiting}
    />
  );
}

type OpenBookingProps = {
  start: BookingStart;
  reviews: SalonReviews;
  setup: BookingSetup;
  rivalWaiting: boolean;
};

function OpenBooking({ start, reviews, setup, rivalWaiting }: OpenBookingProps) {
  const booking = useBooking({ start, rivalWaiting });
  const { state, problem, pending, returnTo } = booking;
  const { kind } = state.step;
  const screen = useStageFocus(kind);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className={kind === "conflict" || kind === "done" ? "hidden md:block" : ""}>
        <SalonHeader
          salon={state.offer.salon}
          rating={reviews.rating}
          linksToReviews={kind === "service"}
        />
        {kind !== "done" && (
          <BookingSteps state={state} pending={pending} onReturn={returnTo} />
        )}
      </div>
      {problem && kind !== "paying" && (
        <p
          role="alert"
          className="mx-auto w-full max-w-[1200px] bg-alarm-soft px-6 py-3 font-semibold text-alarm-ink"
        >
          {problem}
        </p>
      )}
      <div key={kind} ref={screen} tabIndex={-1} className="stage-in flex flex-1 flex-col outline-none *:w-full">
        <CurrentStep booking={booking} reviews={reviews} setup={setup} />
      </div>
    </div>
  );
}

type CurrentStepProps = {
  booking: ReturnType<typeof useBooking>;
  reviews: SalonReviews;
  setup: BookingSetup;
};

function CurrentStep({ booking, reviews, setup }: CurrentStepProps) {
  const { state, dispatch, pending, problem, reserve, release, pay } = booking;
  const { step } = state;

  switch (step.kind) {
    case "service":
      return (
        <>
          <ServiceStage state={state} dispatch={dispatch} />
          <SalonDetails {...state.offer} />
          <SalonReviewsSection {...reviews} />
        </>
      );

    case "staff":
      return <StaffStage state={state} dispatch={dispatch} />;

    case "paying":
      return (
        <PaymentStep
          reservation={step.reservation}
          now={state.offer.now}
          contact={state.contact}
          pending={pending}
          refusal={problem}
          onEditContact={(contact) => dispatch({ type: "editContact", contact })}
          onPay={() => pay(step.visitId)}
          onChangeSlot={() => release(step.visitId, step.reservation.slot)}
          onExpire={() => release(step.visitId, null)}
        />
      );

    case "done":
      return (
        <DoneStep
          reservation={step.reservation}
          email={state.contact.email}
          setup={setup}
          dispatch={dispatch}
        />
      );

    case "choosing":
    case "conflict": {
      const chooser = { state, step, pending, onReserve: reserve, dispatch };

      return (
        <>
          <PhoneChooser {...chooser} />
          <DesktopChooser {...chooser} />
          <WaitPanel query={state} news={setup.waitNews} />
        </>
      );
    }

    default: {
      const unhandled: never = step;
      return unhandled;
    }
  }
}

type SalonHeaderProps = { salon: SalonInfo; rating: Rating | null; linksToReviews?: boolean };

function SalonHeader({ salon, rating, linksToReviews = true }: SalonHeaderProps) {
  return (
    <header className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-1 px-5 py-3 md:px-6 md:py-5">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="display text-[20px] tracking-[-0.01em] md:text-[24px]">{salon.name}</span>
        <span className="hidden text-muted md:inline">
          {CATEGORY_NAME[salon.category]}, {salon.street}, {salon.city}
        </span>
        {rating && (
          <span className="hidden md:inline">
            {linksToReviews ? (
              <a href={`#${REVIEWS_ID}`} className="hover:underline">
                <RatingLine rating={rating} />
              </a>
            ) : (
              <RatingLine rating={rating} />
            )}
          </span>
        )}
      </div>
      <div className="flex gap-6">
        <AllSalonsLink />
        <span className="hidden md:block">
          <Link href="/konto" className={headerLink}>
            Moje wizyty
          </Link>
        </span>
      </div>
    </header>
  );
}
