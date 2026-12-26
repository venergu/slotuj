import { useEffect, useEffectEvent, useRef } from "react";
import type { Step } from "./booking-state";
import { isStage, type Stage } from "./stage";

type HistoryStage = Exclude<Step["kind"], "conflict">;

function savedStage(state: unknown): unknown {
  return typeof state === "object" && state !== null && "stage" in state ? state.stage : undefined;
}

export function useStageHistory(kind: Step["kind"], onReturn: (stage: Stage) => void) {
  const stage: HistoryStage = kind === "conflict" ? "choosing" : kind;
  const shown = useRef<HistoryStage | null>(null);

  const handleReturn = useEffectEvent((saved: unknown) => {
    if (!isStage(saved)) return;

    if (saved === stage) window.history.back();
    else onReturn(saved);
  });

  useEffect(() => {
    const previous = shown.current;
    const saved = savedStage(window.history.state);

    shown.current = stage;

    if (saved === stage) return;

    const entry = { ...window.history.state, stage };
    const isNewPage = previous === null || saved === undefined;

    if (isNewPage || previous === "paying") window.history.replaceState(entry, "");
    else window.history.pushState(entry, "");
  }, [stage]);

  useEffect(() => {
    const listen = (event: PopStateEvent) => handleReturn(savedStage(event.state));

    window.addEventListener("popstate", listen);

    return () => window.removeEventListener("popstate", listen);
  }, []);
}
