import type { ComponentProps } from "react";

const control =
  "w-full rounded-lg border-[1.5px] border-line-strong bg-white text-ink";
const label = "flex flex-col gap-1.5 font-semibold";

type FieldProps = ComponentProps<"input"> & { label: string; tall?: boolean };

export function Field({ label: text, tall = false, ...input }: FieldProps) {
  const size = tall ? "h-12 px-3.5 md:h-[52px] md:px-4" : "h-12 px-3.5";

  return (
    <label className={label}>
      {text}
      <input {...input} className={`${control} ${size}`} />
    </label>
  );
}

type SelectFieldProps = ComponentProps<"select"> & { label: string };

export function SelectField({ label: text, ...select }: SelectFieldProps) {
  return (
    <label className={label}>
      {text}
      <select {...select} className={`${control} h-12 px-3.5`} />
    </label>
  );
}
