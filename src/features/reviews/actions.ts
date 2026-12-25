"use server";

import { isUuid } from "@/lib/parse";
import type { SaveResult } from "@/lib/use-saved";
import { loadPanelReviews, removeReply, saveReply } from "@/server/reviews";
import { requireOwner } from "@/server/session";
import { parseOpinion, parseReply, type SalonReviews } from "./review";

const NOT_SAVED = "Nie udało się zapisać tej odpowiedzi.";

export async function replyToReview(
  visitId: unknown,
  input: unknown,
  seenInput: unknown,
): Promise<SaveResult<SalonReviews>> {
  const owner = await requireOwner();
  const reply = parseReply(input);
  const seen = parseOpinion(seenInput);
  const problem =
    isUuid(visitId) && reply && seen
      ? await saveReply(owner, { visitId, reply, seen })
      : NOT_SAVED;

  return { problem, saved: await loadPanelReviews(owner.salonId) };
}

export async function withdrawReply(visitId: unknown): Promise<SaveResult<SalonReviews>> {
  const { salonId } = await requireOwner();

  if (isUuid(visitId)) await removeReply(salonId, visitId);

  return {
    problem: isUuid(visitId) ? null : NOT_SAVED,
    saved: await loadPanelReviews(salonId),
  };
}
