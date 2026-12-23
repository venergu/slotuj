"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import { Notice } from "@/components/notice";
import { PanelHeading } from "@/components/panel-heading";
import { SHIFTS, STAFF, WEEK, type Shift, type StaffId } from "@/data/salon";
import { addDays, formatDateSpan, formatShortDay } from "@/lib/dates";
import { LeaveRequests } from "./leave-requests";
import { OpeningHours } from "./opening-hours";
import { ShiftDialog } from "./shift-dialog";
import { WeekGrid, type WeekShifts } from "./week-grid";

type EditedShift = { staffId: StaffId; dayIndex: number };

function datesOf(week: number) {
  return WEEK.map((date) => addDays(date, week * 7));
}

function spanOf(week: number): string {
  const dates = datesOf(week);

  return formatDateSpan(dates[0], dates[dates.length - 1]);
}

export function ScheduleScreen() {
  const [week, setWeek] = useState(0);
  const [changedWeeks, setChangedWeeks] = useState<Partial<Record<number, WeekShifts>>>({});
  const [edited, setEdited] = useState<EditedShift | null>(null);
  const [copiedTo, setCopiedTo] = useState<number | null>(null);

  const dates = datesOf(week);
  const shifts = changedWeeks[week] ?? SHIFTS;

  function showWeek(next: number) {
    setWeek(next);
    setCopiedTo(null);
  }

  function copyToNextWeek() {
    setChangedWeeks({ ...changedWeeks, [week + 1]: shifts });
    setCopiedTo(week + 1);
  }

  function saveShift({ staffId, dayIndex }: EditedShift, shift: Shift) {
    const changed = shifts[staffId].map((current, index) => (index === dayIndex ? shift : current));

    setChangedWeeks({ ...changedWeeks, [week]: { ...shifts, [staffId]: changed } });
    setEdited(null);
  }

  return (
    <>
      <PanelHeading title={`Grafik, ${spanOf(week)}`}>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => showWeek(week - 1)}
            className={buttonClass({ variant: "quiet" })}
          >
            Poprzedni tydzień
          </button>
          <button
            type="button"
            onClick={() => showWeek(week + 1)}
            className={buttonClass({ variant: "quiet" })}
          >
            Następny tydzień
          </button>
          <button
            type="button"
            onClick={copyToNextWeek}
            className={`${buttonClass({ variant: "wall" })} px-5`}
          >
            Skopiuj na kolejny
          </button>
        </div>
      </PanelHeading>

      <div role="status" className="empty:hidden">
        {copiedTo !== null && (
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
        dates={dates}
        shifts={shifts}
        onEdit={(staffId, dayIndex) => setEdited({ staffId, dayIndex })}
      />
      <div className="flex flex-wrap items-start gap-6">
        <LeaveRequests />
        <OpeningHours />
      </div>

      {edited && (
        <ShiftDialog
          title={`${STAFF[edited.staffId].name}, ${formatShortDay(dates[edited.dayIndex])}`}
          shift={shifts[edited.staffId][edited.dayIndex]}
          onSave={(shift) => saveShift(edited, shift)}
          onClose={() => setEdited(null)}
        />
      )}
    </>
  );
}
