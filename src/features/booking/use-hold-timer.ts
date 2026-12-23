import { useEffect, useEffectEvent, useState } from "react";
import { HOLD_MINUTES } from "./availability";

const HOLD_SECONDS = HOLD_MINUTES * 60;

export function useHoldTimer(onExpire: () => void): string {
  const [secondsLeft, setSecondsLeft] = useState(HOLD_SECONDS);
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    const deadline = Date.now() + HOLD_SECONDS * 1000;

    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

      setSecondsLeft(left);

      if (left === 0) {
        clearInterval(timer);
        expire();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const seconds = String(secondsLeft % 60).padStart(2, "0");

  return `${Math.floor(secondsLeft / 60)}:${seconds}`;
}
