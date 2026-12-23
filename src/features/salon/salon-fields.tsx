import { Field, SelectField, TextAreaField } from "@/components/field";
import { CATEGORIES, CATEGORY_NAME } from "./category";
import { LONGEST_ABOUT, LONGEST_NAME, LONGEST_PLACE, type SalonValues } from "./salon-form";

type SalonFieldsProps = {
  values: SalonValues;
  disabled?: boolean;
  onChange: (values: SalonValues) => void;
};

export function SalonFields({ values, disabled, onChange }: SalonFieldsProps) {
  function changeCategory(input: string) {
    const category = CATEGORIES.find((known) => known === input);

    if (category) onChange({ ...values, category });
  }

  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-4">
      <Field
        label="Nazwa salonu"
        maxLength={LONGEST_NAME}
        value={values.name}
        onChange={(event) => onChange({ ...values, name: event.target.value })}
      />
      <SelectField
        label="Rodzaj"
        value={values.category}
        onChange={(event) => changeCategory(event.target.value)}
      >
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {CATEGORY_NAME[category]}
          </option>
        ))}
      </SelectField>
      <Field
        label="Ulica i numer"
        placeholder="ul. Długa 14"
        maxLength={LONGEST_PLACE}
        value={values.street}
        onChange={(event) => onChange({ ...values, street: event.target.value })}
      />
      <Field
        label="Miasto"
        maxLength={LONGEST_PLACE}
        value={values.city}
        onChange={(event) => onChange({ ...values, city: event.target.value })}
      />
      <TextAreaField
        label="Opis dla klientów, nieobowiązkowy"
        maxLength={LONGEST_ABOUT}
        value={values.about}
        onChange={(event) => onChange({ ...values, about: event.target.value })}
      />
    </fieldset>
  );
}
