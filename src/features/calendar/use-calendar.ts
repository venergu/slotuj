import { useReducer, useRef, useState } from "react";
import { saveChange } from "./actions";
import { calendarReducer, initialCalendar, type CalendarStart } from "./calendar-state";
import { planChange, type Change } from "./changes";

const CONNECTION_PROBLEM = "Brak połączenia z serwerem. Zmiana nie została zapisana.";

export function useCalendar(start: CalendarStart) {
  const [state, dispatch] = useReducer(calendarReducer, start, initialCalendar);
  const [seenVisits, setSeenVisits] = useState(start.visits);
  const [seenDate, setSeenDate] = useState(start.date);
  const lastSave = useRef(0);

  if (seenVisits !== start.visits) {
    setSeenVisits(start.visits);
    dispatch({ type: "synced", visits: start.visits, plan: start.plan, problem: null });
  }

  if (seenDate !== start.date) {
    setSeenDate(start.date);
    dispatch({ type: "showDay", date: start.date });
  }

  async function save(change: Change) {
    const before = state.visits;

    lastSave.current += 1;

    const thisSave = lastSave.current;

    try {
      const { problem, visits, plan } = await saveChange(change);

      if (problem || thisSave === lastSave.current) {
        dispatch({ type: "synced", visits, plan, problem });
      }
    } catch {
      dispatch({ type: "synced", visits: before, problem: CONNECTION_PROBLEM });
    }
  }

  function send(type: "change" | "undo", change: Change) {
    dispatch({ type, change });

    if (planChange(state.plan, state.visits, change).ok) void save(change);
  }

  return {
    state,
    dispatch,
    change: (change: Change) => send("change", change),
    undo: (change: Change) => send("undo", change),
  };
}
