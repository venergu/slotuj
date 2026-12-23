import { useEffect, useState } from "react";
import { clock, type Moment } from "./clock";

const REFRESH = 30_000;

export function useClock(start: Moment): Moment {
  const [now, setNow] = useState(start);

  useEffect(() => {
    const timer = setInterval(() => setNow(clock()), REFRESH);

    return () => clearInterval(timer);
  }, []);

  return now;
}
