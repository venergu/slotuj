import type { CSSProperties, ReactNode } from "react";

type LoadingScreenProps = { label: string; className?: string; children: ReactNode };

export function LoadingScreen({ label, className = "", children }: LoadingScreenProps) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function Shape({ className }: { className: string }) {
  return <div aria-hidden="true" className={`waiting-shape rounded-lg ${className}`} />;
}

export function Shapes({ count, className }: { count: number; className: string }) {
  return Array.from({ length: count }, (_, index) => <Shape key={index} className={className} />);
}

type WaitingWindowsProps = {
  columns: number;
  rows: number;
  className?: string;
  windowClassName: string;
};

const WINDOW_DELAY = 90;

export function WaitingWindows(props: WaitingWindowsProps) {
  const { columns, rows, className = "", windowClassName } = props;

  return (
    <div
      aria-hidden="true"
      className={`grid ${className}`}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: columns * rows }, (_, index) => {
        const wait = ((index % columns) + Math.floor(index / columns)) * WINDOW_DELAY;

        return (
          <span
            key={index}
            style={{ "--wait": `${wait}ms` } as CSSProperties}
            className={`waiting-window ${windowClassName}`}
          />
        );
      })}
    </div>
  );
}

export function FormLoading() {
  return (
    <LoadingScreen label="Wczytuję formularz…" className="flex flex-col gap-4">
      <Shape className="h-[76px]" />
      <Shape className="h-[76px]" />
      <Shape className="h-13" />
    </LoadingScreen>
  );
}
