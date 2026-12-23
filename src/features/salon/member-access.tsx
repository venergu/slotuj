import { useState } from "react";
import { buttonClass } from "@/components/button";
import { Field } from "@/components/field";
import type { Access } from "./settings";

export type AccessHandlers = {
  onInvite: (onReady: (link: string) => void) => void;
  onWithdraw: (onDone: () => void) => void;
  onRevoke: (onDone: () => void) => void;
};

type MemberAccessProps = AccessHandlers & {
  name: string;
  access: Access | undefined;
  pending: boolean;
};

const textButton = "min-h-11 font-semibold underline underline-offset-[3px] disabled:opacity-60";

export function MemberAccess(props: MemberAccessProps) {
  const { name, access, pending, onInvite, onWithdraw, onRevoke } = props;
  const [link, setLink] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  if (access?.kind === "account") {
    return (
      <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-x-4">
          <span className="min-w-0 break-all text-muted">Loguje się jako {access.email}</span>
          {!asking && (
            <button
              type="button"
              aria-label={`Odbierz dostęp: ${name}`}
              onClick={() => setAsking(true)}
              className={textButton}
            >
              Odbierz dostęp
            </button>
          )}
        </div>
        {asking && (
          <div className="flex flex-col items-start gap-3 rounded-[10px] bg-alarm-soft px-5 py-4">
            <p className="font-semibold">
              {name} nie zobaczy już swojego dnia ani grafiku. Wizyty i miejsce w zespole zostaną.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => onRevoke(() => setAsking(false))}
                className={buttonClass({ variant: "danger" })}
              >
                Tak, odbierz
              </button>
              <button
                type="button"
                onClick={() => setAsking(false)}
                className={buttonClass({ variant: "quiet" })}
              >
                Zostaw
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const invited = access?.kind === "invited";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4">
        <span className="text-muted">
          {invited ? "Zaproszenie czeka na przyjęcie" : "Bez konta pracownika"}
        </span>
        <button
          type="button"
          disabled={pending}
          aria-label={`${invited ? "Nowy link" : "Zaproś do logowania"}: ${name}`}
          onClick={() => onInvite(setLink)}
          className={textButton}
        >
          {invited ? "Nowy link" : "Zaproś do logowania"}
        </button>
        {invited && (
          <button
            type="button"
            disabled={pending}
            aria-label={`Wycofaj zaproszenie: ${name}`}
            onClick={() => onWithdraw(() => setLink(null))}
            className={textButton}
          >
            Wycofaj
          </button>
        )}
      </div>
      {invited && link && <InvitationLink link={link} />}
    </div>
  );
}

function InvitationLink({ link }: { link: string }) {
  const [note, setNote] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNote("Link skopiowany.");
    } catch {
      setNote("Zaznacz link i skopiuj go ręcznie.");
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-[10px] bg-tint px-5 py-4">
      <Field
        label="Link z zaproszeniem"
        readOnly
        value={link}
        onFocus={(event) => event.target.select()}
      />
      <p>
        Wyślij go tylko tej osobie. Działa raz, przez 7 dni, a po odświeżeniu strony już go tu nie
        zobaczysz.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className={buttonClass({ variant: "wall" })}>
          Kopiuj link
        </button>
        <span role="status" className="font-semibold">
          {note}
        </span>
      </div>
    </div>
  );
}
