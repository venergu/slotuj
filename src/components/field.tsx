import { useId, type ComponentProps, type ReactNode } from "react";

const control =
  "w-full rounded-lg border-[1.5px] border-line-strong bg-white text-ink";
const label = "flex flex-col gap-1.5 font-semibold";

type FieldProps = ComponentProps<"input"> & { label: string; tall?: boolean; after?: ReactNode };

export function Field({ label: text, tall = false, after, ...input }: FieldProps) {
  const id = useId();
  const size = tall ? "h-12 px-3.5 md:h-[52px] md:px-4" : "h-12 px-3.5";

  return (
    <div className={label}>
      <label htmlFor={id}>{text}</label>
      <div className="relative">
        <input {...input} id={id} className={`${control} ${size} ${after ? "pr-12" : ""}`} />
        {after}
      </div>
    </div>
  );
}

type TextAreaFieldProps = ComponentProps<"textarea"> & { label: string };

export function TextAreaField({ label: text, ...area }: TextAreaFieldProps) {
  return (
    <label className={label}>
      {text}
      <textarea rows={3} {...area} className={`${control} px-3.5 py-2.5 font-normal`} />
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
