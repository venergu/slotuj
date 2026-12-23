import Link from "next/link";
import { buttonClass } from "@/components/button";
import { CardHeading } from "@/components/panel-heading";
import { readiness, type SalonSettings } from "./settings";

type PublicationProps = {
  settings: SalonSettings;
  shared: boolean;
  pending: boolean;
  onPublish: (published: boolean) => void;
};

export function Publication({ settings, shared, pending, onPublish }: PublicationProps) {
  const { info, published, plan } = settings;

  if (published) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] bg-wall p-6 text-white">
        <div className="flex flex-col gap-1.5">
          <CardHeading>Salon jest w katalogu</CardHeading>
          <p className="text-hush-strong">Klienci widzą wolne okienka i mogą rezerwować.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/salon/${info.id}`} className={buttonClass({ variant: "light" })}>
            Zobacz stronę salonu
          </Link>
          {!shared && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onPublish(false)}
              className="min-h-11 rounded-lg border-[1.5px] border-white/40 px-4 font-semibold"
            >
              Ukryj salon
            </button>
          )}
        </div>
      </section>
    );
  }

  const { hasTeam, hasService } = readiness(plan);

  return (
    <section className="flex flex-wrap items-end justify-between gap-6 rounded-[10px] bg-wall p-6 text-white">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <CardHeading>Klienci jeszcze nie widzą salonu</CardHeading>
          <p className="text-hush-strong">Zapal oba okienka i opublikuj go w katalogu.</p>
        </div>
        <ul className="flex flex-col gap-3">
          <Step done={hasTeam}>
            <a href="#zespol" className="underline underline-offset-[3px]">
              Ktoś przyjmuje klientów
            </a>
          </Step>
          <Step done={hasService}>
            <Link href="/panel/uslugi" className="underline underline-offset-[3px]">
              Jest usługa włączona online
            </Link>
          </Step>
        </ul>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => onPublish(true)}
        className={buttonClass({ variant: "light", size: "lg" })}
      >
        Opublikuj salon
      </button>
    </section>
  );
}

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 font-semibold">
      <span
        aria-hidden="true"
        className={`h-7 w-6 flex-none rounded-[8px_8px_2px_2px] ${done ? "bg-lamp" : "bg-unlit"}`}
      />
      <span>
        {children}
        <span className="sr-only">{done ? ", gotowe" : ", do zrobienia"}</span>
      </span>
    </li>
  );
}
