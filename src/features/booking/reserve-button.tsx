import { buttonClass } from "@/components/button";

type ReserveButtonProps = { deposit: number; pending: boolean; onReserve: () => void };

export function ReserveButton({ deposit, pending, onReserve }: ReserveButtonProps) {
  const next = deposit ? `Przejdź do zaliczki ${deposit} zł` : "Przejdź dalej";

  return (
    <button
      type="button"
      disabled={pending}
      onClick={onReserve}
      className={`${buttonClass({ variant: "light", size: "lg" })} disabled:opacity-70`}
    >
      {pending ? "Zajmuję okienko…" : next}
    </button>
  );
}
