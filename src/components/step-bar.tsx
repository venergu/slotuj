export type BarStep = { label: string; value?: string; onReturn?: () => void };

type StepBarProps = { steps: readonly BarStep[]; current: number; disabled?: boolean };

function barColor(index: number, current: number): string {
  if (index === current) return "bg-lamp";

  return index < current ? "bg-wall" : "bg-line";
}

export function StepBar({ steps, current, disabled = false }: StepBarProps) {
  return (
    <nav aria-label="Kroki">
      <ol
        className="grid gap-1.5 md:gap-3"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map(({ label, value, onReturn }, index) => {
          const isDone = index < current;

          return (
            <li
              key={label}
              aria-current={index === current ? "step" : undefined}
              className="flex min-w-0 flex-col"
            >
              <span
                aria-hidden="true"
                className={`h-2.5 rounded-[6px_6px_2px_2px] motion-safe:transition-colors ${barColor(index, current)}`}
              />
              {isDone && onReturn ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onReturn}
                  aria-label={`${label}: ${value}, zmień`}
                  className="group flex min-h-11 min-w-0 flex-col items-start pt-2 text-left disabled:opacity-60"
                >
                  <span className="text-[15px] font-semibold underline underline-offset-[3px]">
                    {label}
                  </span>
                  <span className="hidden max-w-full truncate text-muted group-hover:text-ink md:block">
                    {value}
                  </span>
                </button>
              ) : (
                <span
                  className={`min-h-11 pt-2 text-[15px] ${index === current ? "font-bold" : "text-muted"}`}
                >
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
