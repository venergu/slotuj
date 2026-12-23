import { useState, type FormEvent } from "react";
import { buttonClass } from "@/components/button";
import { CardHeading } from "@/components/panel-heading";
import type { SalonInfo } from "./plan";
import { SalonFields } from "./salon-fields";
import type { SalonValues } from "./salon-form";

type SalonDetailsFormProps = {
  info: SalonInfo;
  shared: boolean;
  pending: boolean;
  onSave: (values: SalonValues) => void;
};

export function SalonDetailsForm({ info, shared, pending, onSave }: SalonDetailsFormProps) {
  const { name, category, street, city, about } = info;
  const [values, setValues] = useState<SalonValues>({ name, category, street, city, about });

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(values);
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex min-w-0 flex-col gap-[18px] rounded-[10px] bg-white p-6"
    >
      <CardHeading>Dane salonu</CardHeading>
      <SalonFields values={values} disabled={shared} onChange={setValues} />
      {shared ? (
        <p className="text-muted">To salon z demo, więc jego danych nie da się zmienić.</p>
      ) : (
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass({ variant: "wall" })} disabled:opacity-60`}
        >
          Zapisz dane
        </button>
      )}
    </form>
  );
}
