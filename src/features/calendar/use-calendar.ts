import { useReducer, useRef, useState } from "react";
import { saveChange } from "./actions";
import { calendarReducer, initialCalendar } from "./calendar-state";
import { planChange, type Change } from "./changes";
import type { Visit } from "./visit";

const CONNECTION_PROBLEM = "Brak połączenia z serwerem. Zmiana nie została zapisana.";

export function useCalendar(savedVisits: readonly Visit[]) {
  const [state, dispatch] = useReducer(calendarReducer, savedVisits, initialCalendar);
  const [seenVisits, setSeenVisits] = useState(savedVisits);
  const lastSave = useRef(0);

  if (seenVisits !== savedVisits) {
    setSeenVisits(savedVisits);
    dispatch({ type: "synced", visits: savedVisits, problem: null });
  }

  async function save(change: Change) {
    const before = state.visits;

    lastSave.current += 1;

    const thisSave = lastSave.current;

    try {
      const { problem, visits } = await saveChange(change);

      if (problem || thisSave === lastSave.current) dispatch({ type: "synced", visits, problem });
    } catch {
      dispatch({ type: "synced", visits: before, problem: CONNECTION_PROBLEM });
    }
  }

  function send(type: "change" | "undo", change: Change) {
    dispatch({ type, change });

    if (planChange(state.visits, change).ok) void save(change);
  }

  return {
    state,
    dispatch,
    change: (change: Change) => send("change", change),
    undo: (change: Change) => send("undo", change),
  };
}
