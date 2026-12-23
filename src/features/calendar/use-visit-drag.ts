import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { StaffId } from "@/data/salon";
import type { TimeRange } from "@/lib/time";
import type { Visit } from "./visit";
import { STEP } from "./planner";

export type Drag = { id: string; staffId: StaffId; start: number };

const DRAG_THRESHOLD = 5;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

type DragOptions = {
  frame: TimeRange;
  staffIds: readonly StaffId[];
  onDrop: (drag: Drag) => void;
};

export function useVisitDrag({ frame, staffIds, onDrop }: DragOptions) {
  const gridRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  function beginDrag(visit: Visit, event: PointerEvent) {
    const grid = gridRef.current?.getBoundingClientRect();

    if (!grid || event.pointerType === "touch" || event.button !== 0) return;

    const frameLength = frame.end - frame.start;
    const toMinutes = (y: number) =>
      frame.start + ((y - grid.top) / grid.height) * frameLength;
    const { start, end } = visit;
    const grabOffset = toMinutes(event.clientY) - start;
    const origin = { x: event.clientX, y: event.clientY };
    let current: Drag | null = null;

    const move = (moved: globalThis.PointerEvent) => {
      const distance = Math.hypot(moved.clientX - origin.x, moved.clientY - origin.y);

      if (!current && distance < DRAG_THRESHOLD) return;

      const snapped = Math.round((toMinutes(moved.clientY) - grabOffset) / STEP) * STEP;
      const column = Math.floor(((moved.clientX - grid.left) / grid.width) * staffIds.length);

      current = {
        id: visit.id,
        staffId: staffIds[clamp(column, 0, staffIds.length - 1)],
        start: clamp(snapped, frame.start, frame.end - (end - start)),
      };
      setDrag(current);
    };

    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", stop);
      stopRef.current = null;
      setDrag(null);
    };

    const drop = () => {
      stop();

      if (current) onDrop(current);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", stop);
    stopRef.current = stop;
  }

  return { drag, gridRef, beginDrag };
}
