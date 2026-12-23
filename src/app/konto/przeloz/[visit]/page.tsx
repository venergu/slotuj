import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MoveVisit } from "@/features/account/move-visit";
import { isUuid } from "@/lib/parse";
import { findMovable } from "@/server/client-visits";
import { requireClient } from "@/server/session";

export const metadata: Metadata = { title: "Przełóż wizytę" };

export default async function MoveVisitPage({ params }: PageProps<"/konto/przeloz/[visit]">) {
  const [{ id }, { visit }] = await Promise.all([requireClient(), params]);
  const movable = isUuid(visit) ? await findMovable(id, visit) : null;

  if (!movable) notFound();

  return <MoveVisit {...movable} />;
}
