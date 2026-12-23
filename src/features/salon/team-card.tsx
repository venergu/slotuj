import { useState } from "react";
import { buttonClass } from "@/components/button";
import { CardHeading } from "@/components/panel-heading";
import type { StaffId } from "@/data/salon";
import { countHours } from "@/lib/polish";
import { MemberAccess } from "./member-access";
import { MemberEditor, WEEKDAYS } from "./member-editor";
import { toMemberValues, usualWeek, type MemberValues } from "./member-form";
import { currentTeam, type SalonPlan, type TeamMember } from "./plan";
import type { SalonSettings } from "./settings";

const NOBODY = "nobody";
const NEW_MEMBER = "new";

function describeWeek({ week }: TeamMember): string {
  const days = WEEKDAYS.filter(({ weekday }) => week[weekday] !== null);

  if (days.length === 0) return "Bez stałych godzin pracy";

  const minutes = week.reduce((total, shift) => total + (shift ? shift.end - shift.start : 0), 0);

  return `${days.map(({ short }) => short).join(", ")} Razem ${countHours(minutes / 60)}`;
}

type TeamCardProps = {
  plan: SalonPlan;
  access: SalonSettings["access"];
  shared: boolean;
  pending: boolean;
  onStartEditing: () => void;
  onSave: (id: StaffId | null, values: MemberValues, onSaved: () => void) => void;
  onRemove: (id: StaffId, onSaved: () => void) => void;
  onInvite: (id: StaffId, onReady: (link: string) => void) => void;
  onWithdraw: (id: StaffId, onDone: () => void) => void;
  onRevoke: (id: StaffId, onDone: () => void) => void;
};

export function TeamCard(props: TeamCardProps) {
  const { plan, access, shared, pending, onStartEditing, onSave, onRemove } = props;
  const [edited, setEdited] = useState(NOBODY);
  const team = currentTeam(plan);

  function open(id: string) {
    setEdited(id);
    onStartEditing();
  }

  const close = () => open(NOBODY);

  return (
    <section
      id="zespol"
      className="flex min-w-0 flex-[1.4_1_min(480px,100%)] flex-col rounded-[10px] bg-white px-6 pt-6 pb-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <CardHeading>Zespół</CardHeading>
        <button
          type="button"
          onClick={() => open(NEW_MEMBER)}
          className={`${buttonClass({ variant: "wall" })} px-5`}
        >
          Dodaj osobę
        </button>
      </div>
      {edited === NEW_MEMBER && (
        <div className="border-t border-line-soft">
          <MemberEditor
            isNew
            start={{ name: "", pause: null, week: usualWeek(plan.opening) }}
            pending={pending}
            onSave={(values) => onSave(null, values, close)}
            onRemove={close}
            onClose={close}
          />
        </div>
      )}
      {team.length === 0 && edited !== NEW_MEMBER && (
        <p className="border-t border-line-soft py-[18px] text-muted">
          Nikogo tu jeszcze nie ma. Dodaj osoby, które przyjmują klientów.
        </p>
      )}
      <ul>
        {team.map((member) => (
          <li key={member.id} className="border-t border-line-soft py-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 flex-col">
                <strong className="text-[17px] break-words">{member.name}</strong>
                <span className="text-muted">{describeWeek(member)}</span>
              </div>
              {edited !== member.id && (
                <button
                  type="button"
                  aria-label={`Zmień: ${member.name}`}
                  onClick={() => open(member.id)}
                  className={buttonClass({ variant: "quiet" })}
                >
                  Zmień
                </button>
              )}
            </div>
            {!shared && edited !== member.id && (
              <MemberAccess
                name={member.name}
                access={access[member.id]}
                pending={pending}
                onInvite={(onReady) => props.onInvite(member.id, onReady)}
                onWithdraw={(onDone) => props.onWithdraw(member.id, onDone)}
                onRevoke={(onDone) => props.onRevoke(member.id, onDone)}
              />
            )}
            {edited === member.id && (
              <MemberEditor
                isNew={false}
                start={toMemberValues(member)}
                pending={pending}
                onSave={(values) => onSave(member.id, values, close)}
                onRemove={() => onRemove(member.id, close)}
                onClose={close}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
