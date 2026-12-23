import { useReducer, useState, useTransition } from "react";
import { payDeposit, releaseSlot, reserveSlot } from "./actions";
import { findFreeStaff, toBusyTime, type BusyTime, type Slot } from "./availability";
import { bookingReducer, initialBooking } from "./booking-state";

const CONNECTION_PROBLEM = "Nie udało się połączyć z serwerem. Spróbuj jeszcze raz.";

type BookingOptions = { busy: readonly BusyTime[]; rivalWaiting: boolean };

export function useBooking({ busy, rivalWaiting }: BookingOptions) {
  const [state, dispatch] = useReducer(bookingReducer, busy, initialBooking);
  const [rivalIsWaiting, setRivalIsWaiting] = useState(rivalWaiting);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
    const { serviceId } = state;
    const staffId = findFreeStaff(slot, state);
    const rivalTime = staffId ? [toBusyTime({ serviceId, staffId, slot })] : [];

    setRivalIsWaiting(false);
    dispatch({ type: "slotLost", slot, busy: [...state.busy, ...rivalTime] });
  }

  function reserve(slot: Slot) {
    if (rivalIsWaiting) {
      loseToRival(slot);
      return;
    }

    const { serviceId, staffChoice } = state;

    send(async () => {
      const result = await reserveSlot({ serviceId, staffChoice, slot });

      if (result.kind === "taken") {
        dispatch({ type: "slotLost", slot, busy: result.busy });
        return;
      }

      const { visitId, reservation } = result;

      dispatch({ type: "slotHeld", visitId, reservation });
    });
  }

  function release(visitId: string, slot: Slot | null) {
    send(async () => {
      const freshBusy = await releaseSlot(visitId);

      dispatch({ type: "slotReleased", slot, busy: freshBusy });
    });
  }

  function pay(visitId: string) {
    send(async () => {
      const paid = await payDeposit(visitId, state.contact);

      if (paid) {
        dispatch({ type: "paid" });
        return;
      }

      dispatch({ type: "slotReleased", slot: null, busy: await releaseSlot(visitId) });
      setProblem("Rezerwacja wygasła, zanim doszła zaliczka. Wybierz okienko jeszcze raz.");
    });
  }

  return { state, dispatch, pending, problem, reserve, release, pay };
}
