import type { Route } from "next";
import { authClient } from "./auth-client";
import type { useAccountRequest } from "./use-account-request";

type GoogleButtonProps = {
  goTo: Route;
  signIn: Route;
  request: ReturnType<typeof useAccountRequest>;
};

export function GoogleButton({ goTo, signIn, request }: GoogleButtonProps) {
  const { pending, setPending, send } = request;

  async function enter() {
    const leaving = await send(
      () =>
        authClient.signIn.social({
          provider: "google",
          callbackURL: goTo,
          errorCallbackURL: signIn,
        }),
      {
        404: "Logowanie przez Google nie jest jeszcze podłączone.",
        other: "Nie udało się połączyć z Google. Spróbuj jeszcze raz.",
      },
    );

    if (leaving) setPending(false);
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={enter}
      className="min-h-13 rounded-lg border-[1.5px] border-wall bg-white font-bold disabled:opacity-60"
    >
      Kontynuuj przez Google
    </button>
  );
}
