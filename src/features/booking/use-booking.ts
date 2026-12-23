import { useReducer, useState, useTransition } from "react";
import { payDeposit, releaseSlot, reserveSlot } from "./actions";
import { findFreeStaff, toBusyTime, type Slot } from "./availability";
import { bookingReducer, initialBooking, type BookingStart } from "./booking-state";

const CONNECTION_PROBLEM = "Nie udało się połączyć z serwerem. Spróbuj jeszcze raz.";

type BookingOptions = { start: BookingStart; rivalWaiting: boolean };

export function useBooking({ start, rivalWaiting }: BookingOptions) {
  const [state, dispatch] = useReducer(bookingReducer, start, initialBooking);
  const [seen, setSeen] = useState(start.availability);
  const [rivalIsWaiting, setRivalIsWaiting] = useState(rivalWaiting);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
      const result = await reserveSlot({ serviceId: service.id, staffChoice, slot });

      if (result.kind === "taken") {
        dispatch({ type: "slotLost", slot, availability: result.availability });
        return;
      }

      const { visitId, reservation } = result;

      dispatch({ type: "slotHeld", visitId, reservation });
    });
  }

  function release(visitId: string, slot: Slot | null) {
    send(async () => {
      dispatch({ type: "slotReleased", slot, availability: await releaseSlot(visitId) });
    });
  }

  function pay(visitId: string) {
    send(async () => {
      const paid = await payDeposit(visitId, state.contact);

      if (paid) {
        dispatch({ type: "paid" });
        return;
      }

      dispatch({
        type: "slotReleased",
        slot: null,
        availability: await releaseSlot(visitId),
      });
      setProblem("Rezerwacja wygasła, zanim doszła zaliczka. Wybierz okienko jeszcze raz.");
    });
  }

  return { state, dispatch, pending, problem, reserve, release, pay };
}
