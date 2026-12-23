import { useReducer, useRef, useState, useTransition } from "react";
import { confirmBooking, releaseSlot, reserveSlot } from "./actions";
import { findFreeStaff, toBusyTime, type Slot } from "./availability";
import { bookingReducer, initialBooking, type BookingStart } from "./booking-state";
import { payByCard, type CardForm, type PayResult } from "./pay-by-card";

const CONNECTION_PROBLEM = "Nie udało się połączyć z serwerem. Spróbuj jeszcze raz.";
const EXPIRED = "Rezerwacja wygasła, zanim doszła zaliczka. Wybierz okienko jeszcze raz.";
const REFUNDED = "Termin przepadł, zanim doszła płatność. Zwracamy całą zaliczkę na kartę.";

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

      if (result.kind === "taken") {
        dispatch({ type: "slotLost", slot, availability: result.availability });
        return;
      }

      const { visitId, reservation } = result;

      dispatch({ type: "slotHeld", visitId, reservation });
    });
  }

  function release(visitId: string, slot: Slot | null) {
    releasedId.current = visitId;

    send(async () => {
      const { paid, availability } = await releaseSlot(salonId, visitId);

      dispatch(paid ? { type: "paid" } : { type: "slotReleased", slot, availability });
    });
  }

  async function finishBooking(visitId: string, card: CardForm | null): Promise<PayResult> {
    if (card) return payByCard({ visitId, contact: state.contact, card });

    return { kind: (await confirmBooking(visitId, state.contact)) ? "paid" : "expired" };
  }

  function pay(visitId: string, card: CardForm | null) {
    send(async () => {
      const result = await finishBooking(visitId, card);

      if (result.kind === "paid") {
        dispatch({ type: "paid" });
        return;
      }

      if (releasedId.current === visitId) return;

      if (result.kind === "declined") {
        setProblem(result.reason);
        return;
      }

      const { availability } = await releaseSlot(salonId, visitId);

      dispatch({ type: "slotReleased", slot: null, availability });
      setProblem(result.kind === "refunded" ? REFUNDED : EXPIRED);
    });
  }

  return { state, dispatch, pending, problem, reserve, release, pay };
}
