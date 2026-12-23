import { leave } from "./actions";

export function SignOutButton() {
  return (
    <form action={leave}>
      <button type="submit" className="min-h-11 font-semibold underline underline-offset-[3px]">
        Wyloguj
      </button>
    </form>
  );
}
