"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import { Notice } from "@/components/notice";
import { PanelHeading } from "@/components/panel-heading";
import type { Shift, StaffId } from "@/data/salon";
import { addDays, formatDateSpan, formatShortDay, workWeekOf, type IsoDate } from "@/lib/dates";
import { useSaved } from "@/lib/use-saved";
import { nameOf, openingOn, shiftOn } from "../salon/plan";
import { answerLeave, copyWeek, saveOpening, saveShift } from "./actions";
import { LeaveRequests } from "./leave-requests";
import { OpeningHoursCard } from "./opening-hours";
import type { Schedule } from "./schedule";
import { ShiftDialog } from "./shift-dialog";
import { WeekGrid } from "./week-grid";

type EditedShift = { staffId: StaffId; date: IsoDate };

function spanOf(day: IsoDate): string {
  const dates = workWeekOf(day);

  return formatDateSpan(dates[0], dates[dates.length - 1]);
}

type ScheduleScreenProps = { schedule: Schedule; today: IsoDate };

export function ScheduleScreen({ schedule, today }: ScheduleScreenProps) {
  const { data, problem, pending, save, clearProblem } = useSaved(schedule);
  const [day, setDay] = useState(today);
  const [edited, setEdited] = useState<EditedShift | null>(null);
  const [copiedTo, setCopiedTo] = useState<IsoDate | null>(null);

  const { plan, leaves } = data;
  const editedOpening = edited && openingOn(plan, edited.date);

  function showWeek(next: IsoDate) {
    setDay(next);
    setCopiedTo(null);
    clearProblem();
  }

  function copyToNextWeek() {
    setCopiedTo(null);
    save(
      () => copyWeek(day),
      () => setCopiedTo(addDays(day, 7)),
    );
  }

  function changeShift(place: EditedShift, shift: Shift) {
    setEdited(null);
    setCopiedTo(null);
    save(() => saveShift({ ...place, shift }));
  }

  return (
    <>
      <PanelHeading title={`Grafik, ${spanOf(day)}`}>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => showWeek(addDays(day, -7))}
            className={buttonClass({ variant: "quiet" })}
          >
            Poprzedni tydzień
          </button>
          <button
            type="button"
            onClick={() => showWeek(addDays(day, 7))}
            className={buttonClass({ variant: "quiet" })}
          >
            Następny tydzień
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={copyToNextWeek}
            className={`${buttonClass({ variant: "wall" })} px-5`}
          >
            Skopiuj na kolejny
          </button>
        </div>
      </PanelHeading>

      <div role="status" className="empty:hidden">
        {problem && <Notice tone="bad">{problem}</Notice>}
        {copiedTo && (
          <Notice
            tone="good"
            action={
              <button
                type="button"
                onClick={() => showWeek(copiedTo)}
                className={buttonClass({ variant: "quiet" })}
              >
                Pokaż
              </button>
            }
          >
            Grafik skopiowany na {spanOf(copiedTo)}.
          </Notice>
        )}
      </div>

      <WeekGrid
        plan={plan}
        dates={workWeekOf(day)}
        onEdit={(staffId, date) => setEdited({ staffId, date })}
      />
      <div className="flex flex-wrap items-start gap-6">
        <LeaveRequests
          team={plan.team}
          leaves={leaves}
          pending={pending}
          onDecide={(id, status) => save(() => answerLeave(id, status))}
        />
        <OpeningHoursCard
          opening={plan.opening}
          pending={pending}
          onSave={(opening, onSaved) => save(() => saveOpening(opening), onSaved)}
        />
      </div>

      {edited && editedOpening && (
        <ShiftDialog
          title={`${nameOf(plan.team, edited.staffId)}, ${formatShortDay(edited.date)}`}
          opening={editedOpening}
          shift={shiftOn(plan, edited.staffId, edited.date)}
          onSave={(shift) => changeShift(edited, shift)}
          onClose={() => setEdited(null)}
        />
      )}
    </>
  );
}
