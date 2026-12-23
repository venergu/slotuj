import Link from "next/link";

export const headerLink =
  "inline-flex min-h-11 items-center font-semibold text-wall underline underline-offset-[3px] hover:text-[#2c5f5a]";

export function AllSalonsLink() {
  return (
    <Link href="/" className={headerLink}>
      Wszystkie salony
    </Link>
  );
}
