import { useReducer, useRef, useState, useTransition } from "react";
import { finishBooking, releaseSlot, reserveSlot } from "./actions";
import { findFreeStaff, toBusyTime, type Slot } from "./availability";
import { bookingReducer, initialBooking, type BookingStart } from "./booking-state";
import type { Stage } from "./stage";
import { useStageHistory } from "./use-stage-history";

const CONNECTION_PROBLEM = "Nie udało się połączyć z serwerem. Spróbuj jeszcze raz.";
const EXPIRED = "Rezerwacja wygasła, zanim doszła zaliczka. Wybierz okienko jeszcze raz.";
const REFUNDED = "Termin przepadł, zanim doszła płatność. Próbna zaliczka została zwrócona.";
const NOT_PAID = "Próbna płatność nie przeszła. Spróbuj jeszcze raz.";

const TOO_MANY =
  "Trzymasz już kilka okienek albo masz dużo nowych rezerwacji. Dokończ którąś albo spróbuj później.";

type BookingOptions = { start: BookingStart; rivalWaiting: boolean };

export function useBooking({ start, rivalWaiting }: BookingOptions) {
  const [state, dispatch] = useReducer(bookingReducer, start, initialBooking);
  const [seen, setSeen] = useState(start.availability);
  const [rivalIsWaiting, setRivalIsWaiting] = useState(rivalWaiting);
  const [problem, setProblem] = useState<string | null>(null);
  const releasedId = useRef<string | null>(null);
  const [pending, startTransition] = useTransition();
  const salonId = start.availability.offer.salon.id;

  if (seen !== start.availability) {
    setSeen(start.availability);
    dispatch({ type: "synced", availability: start.availability });
  }

  function send(request: () => Promise<void>) {
    setProblem(null);

    startTransition(async () => {
      try {
        await request();
      } catch {
        setProblem(CONNECTION_PROBLEM);
      }
    });
  }

  function loseToRival(slot: Slot) {
    const { offer, busy, service } = state;
    const staffId = findFreeStaff(slot, state);
    const rivalTime = staffId ? [toBusyTime({ service, staffId, slot })] : [];

    setRivalIsWaiting(false);
    dispatch({ type: "slotLost", slot, availability: { offer, busy: [...busy, ...rivalTime] } });
  }

  function reserve(slot: Slot) {
    if (rivalIsWaiting) {
      loseToRival(slot);
      return;
    }

    const { service, staffChoice } = state;

    send(async () => {
      const result = await reserveSlot({ salonId, serviceId: service.id, staffChoice, slot });

      if (result.kind === "tooMany") {
        setProblem(TOO_MANY);
        return;
      }

      if (result.kind === "taken") {
        dispatch({ type: "slotLost", slot, availability: result.availability });
        return;
      }

      const { visitId, reservation } = result;

      dispatch({ type: "slotHeld", visitId, reservation });
    });
  }

  function release(visitId: string, slot: Slot | null, stage: Stage = "choosing") {
    releasedId.current = visitId;

    send(async () => {
      const { paid, availability } = await releaseSlot(salonId, visitId);

      dispatch(paid ? { type: "paid" } : { type: "slotReleased", slot, availability, stage });
    });
  }

  function returnTo(stage: Stage) {
    const { step } = state;

    if (step.kind === "paying") release(step.visitId, step.reservation.slot, stage);
    else dispatch({ type: "returnTo", stage });
  }

  useStageHistory(state.step.kind, returnTo);

  function pay(visitId: string) {
    send(async () => {
      const result = await finishBooking(visitId, state.contact);

      if (result.kind === "paid") {
        dispatch({ type: "paid" });
        return;
      }

      if (releasedId.current === visitId) return;

      if (result.kind === "unpaid") {
        setProblem(NOT_PAID);
        return;
      }

      const { availability } = await releaseSlot(salonId, visitId);

      dispatch({ type: "slotReleased", slot: null, availability, stage: "choosing" });
      setProblem(result.kind === "refunded" ? REFUNDED : EXPIRED);
    });
  }

  return { state, dispatch, pending, problem, reserve, release, returnTo, pay };
}
