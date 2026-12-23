import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { Field, SelectField } from "@/components/field";
import { Notice } from "@/components/notice";
import { CardHeading } from "@/components/panel-heading";
import { STAFF, STAFF_IDS, type StaffId } from "@/data/salon";
import {
  EMPTY_FORM,
  parseForm,
  toForm,
  type CatalogService,
  type ParsedForm,
  type ServiceForm,
} from "./catalog";

const PAUSES = [0, 5, 10, 15];

type ServiceEditorProps = {
  service: CatalogService | null;
  onSave: (values: Extract<ParsedForm, { ok: true }>["values"]) => void;
  onRemove: (id: string) => void;
};

type Result = { tone: "good" | "bad"; text: string };

export function ServiceEditor({ service, onSave, onRemove }: ServiceEditorProps) {
  const [form, setForm] = useState<ServiceForm>(service ? toForm(service) : EMPTY_FORM);
  const [result, setResult] = useState<Result | null>(null);

  function edit(change: Partial<ServiceForm>) {
    setForm({ ...form, ...change });
    setResult(null);
  }

  function toggleStaff(id: StaffId) {
    edit({
      staff: STAFF_IDS.filter((candidate) =>
        candidate === id ? !form.staff.includes(id) : form.staff.includes(candidate),
      ),
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();

    const parsed = parseForm(form);

    if (!parsed.ok) {
      setResult({ tone: "bad", text: parsed.problem });
      return;
    }

    onSave(parsed.values);
    setResult({ tone: "good", text: "Zmiany zapisane." });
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
        {STAFF_IDS.map((id) => (
          <label key={id} className="flex min-h-11 items-center gap-3 font-medium">
            <input
              type="checkbox"
              checked={form.staff.includes(id)}
              onChange={() => toggleStaff(id)}
              className="size-[22px] accent-wall"
            />
            {STAFF[id].name}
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
        <button type="submit" className={`${buttonClass({ variant: "wall" })} flex-1`}>
          {service ? "Zapisz zmiany" : "Dodaj usługę"}
        </button>
        {service && (
          <button
            type="button"
            onClick={() => onRemove(service.id)}
            className={buttonClass({ variant: "quiet" })}
          >
            Usuń
          </button>
        )}
      </div>
      <div role="status" className="empty:hidden">
        {result && <Notice tone={result.tone}>{result.text}</Notice>}
      </div>
    </form>
  );
}
