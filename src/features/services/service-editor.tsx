import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { Field, SelectField } from "@/components/field";
import { Notice } from "@/components/notice";
import { CardHeading } from "@/components/panel-heading";
import type { StaffId } from "@/data/salon";
import type { Service, TeamMember } from "../salon/plan";
import {
  emptyForm,
  PAUSES,
  parseForm,
  toForm,
  type ServiceForm,
} from "./catalog";

type ServiceEditorProps = {
  team: readonly TeamMember[];
  service: Service | null;
  problem: string | null;
  savedNow: boolean;
  pending: boolean;
  onEdit: () => void;
  onSave: (form: ServiceForm) => void;
  onRemove: (id: string) => void;
};

export function ServiceEditor(props: ServiceEditorProps) {
  const { team, service, savedNow, pending, onEdit, onSave, onRemove } = props;
  const teamIds = team.map(({ id }) => id);
  const [form, setForm] = useState(service ? toForm(service) : emptyForm(teamIds));
  const [formProblem, setFormProblem] = useState<string | null>(null);
  const problem = formProblem ?? props.problem;

  function edit(change: Partial<ServiceForm>) {
    setForm({ ...form, ...change });
    setFormProblem(null);
    onEdit();
  }

  function toggleStaff(id: StaffId) {
    edit({
      staff: teamIds.filter((candidate) =>
        candidate === id ? !form.staff.includes(id) : form.staff.includes(candidate),
      ),
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();

    const parsed = parseForm(form);

    if (!parsed.ok) {
      setFormProblem(parsed.problem);
      return;
    }

    onSave(form);
  }

  return (
    <form
      id="edycja"
      noValidate
      onSubmit={submit}
      className="flex min-w-0 flex-[1_1_360px] flex-col gap-[18px] rounded-[10px] bg-white p-6"
    >
      <CardHeading>{service?.name ?? "Nowa usługa"}</CardHeading>
      <Field
        label="Nazwa"
        type="text"
        value={form.name}
        onChange={(event) => edit({ name: event.target.value })}
      />
      <div className="grid grid-cols-3 gap-3">
        <Field
          label="Czas, min"
          type="text"
          inputMode="numeric"
          value={form.minutes}
          onChange={(event) => edit({ minutes: event.target.value })}
        />
        <Field
          label="Cena, zł"
          type="text"
          inputMode="numeric"
          value={form.price}
          onChange={(event) => edit({ price: event.target.value })}
        />
        <Field
          label="Zaliczka, zł"
          type="text"
          inputMode="numeric"
          value={form.deposit}
          onChange={(event) => edit({ deposit: event.target.value })}
        />
      </div>
      <SelectField
        label="Przerwa po wizycie"
        value={form.pauseAfter}
        onChange={(event) => edit({ pauseAfter: Number(event.target.value) })}
      >
        {PAUSES.map((minutes) => (
          <option key={minutes} value={minutes}>
            {minutes ? `${minutes} min` : "Bez przerwy"}
          </option>
        ))}
      </SelectField>
      <fieldset>
        <legend className="font-semibold">Kto wykonuje</legend>
        {team.length === 0 && (
          <p className="text-muted">Najpierw dodaj kogoś do zespołu w zakładce Salon.</p>
        )}
        {team.map(({ id, name }) => (
          <label key={id} className="flex min-h-11 items-center gap-3 font-medium">
            <input
              type="checkbox"
              checked={form.staff.includes(id)}
              onChange={() => toggleStaff(id)}
              className="size-[22px] accent-wall"
            />
            {name}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-2">
        <span className="font-semibold">Tak zobaczy to klient</span>
        <div className="flex min-h-16 items-center justify-between gap-4 rounded-lg border-[1.5px] border-line px-[18px] py-2.5">
          <span className="flex flex-col">
            <strong>{form.name || "Nazwa usługi"}</strong>
            <span className="text-[14px] text-muted">{form.minutes || 0} min</span>
          </span>
          <span className="display text-[20px]">{form.price || 0} zł</span>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass({ variant: "wall" })} flex-1`}
        >
          {service ? "Zapisz zmiany" : "Dodaj usługę"}
        </button>
        {service && (
          <button
            type="button"
            disabled={pending}
            onClick={() => onRemove(service.id)}
            className={buttonClass({ variant: "quiet" })}
          >
            Usuń
          </button>
        )}
      </div>
      <div role="status" className="empty:hidden">
        {problem && <Notice tone="bad">{problem}</Notice>}
        {savedNow && !problem && <Notice tone="good">Zmiany zapisane.</Notice>}
      </div>
    </form>
  );
}
