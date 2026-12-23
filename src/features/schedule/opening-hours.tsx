import { useState } from "react";
import { buttonClass } from "@/components/button";
import { HoursPicker } from "@/components/hours-picker";
import { CardHeading } from "@/components/panel-heading";
import { DAY_KINDS, type DayKind, type OpeningHours } from "@/data/salon";
import { formatRange } from "@/lib/time";

const LABELS: Record<DayKind, string> = {
  weekdays: "Poniedziałek do piątku",
  saturday: "Sobota",
  sunday: "Niedziela",
};

type OpeningHoursCardProps = {
  opening: OpeningHours;
  pending: boolean;
  onSave: (opening: OpeningHours, onSaved: () => void) => void;
};

export function OpeningHoursCard({ opening, pending, onSave }: OpeningHoursCardProps) {
  const [draft, setDraft] = useState<OpeningHours | null>(null);
  const shown = draft ?? opening;

  function submit() {
    if (draft) onSave(draft, () => setDraft(null));
    else setDraft(opening);
  }

  return (
    <section className="flex min-w-0 flex-[1_1_min(320px,100%)] flex-col gap-4 rounded-[10px] bg-white p-6">
      <CardHeading>Godziny otwarcia</CardHeading>
      <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5">
        {DAY_KINDS.map((day) => {
          const hours = shown[day];

          return (
            <div key={day} className="contents">
              <dt>{LABELS[day]}</dt>
              <dd className="font-bold">
                {draft ? (
                  <HoursPicker
                    label={LABELS[day]}
                    hours={hours}
                    emptyLabel="zamknięte"
                    onChange={(changed) => setDraft({ ...draft, [day]: changed })}
                  />
                ) : (
                  (hours && formatRange(hours)) || "zamknięte"
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={submit}
          className={buttonClass({ variant: draft ? "wall" : "quiet" })}
        >
          {draft ? "Zapisz godziny" : "Zmień godziny"}
        </button>
        {draft && (
          <button
            type="button"
            onClick={() => setDraft(null)}
            className={buttonClass({ variant: "quiet" })}
          >
            Anuluj
          </button>
        )}
      </div>
    </section>
  );
}
