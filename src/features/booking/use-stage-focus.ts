import { useEffect, useRef } from "react";
import type { Step } from "./booking-state";

export function useStageFocus(kind: Step["kind"]) {
  const screen = useRef<HTMLDivElement>(null);
  const shown = useRef(kind);

  useEffect(() => {
    if (shown.current === kind) return;

    shown.current = kind;
    window.scrollTo({ top: 0, behavior: "instant" });
    screen.current?.focus({ preventScroll: true });
  }, [kind]);

  return screen;
}
