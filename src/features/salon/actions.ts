"use server";

import { refresh } from "next/cache";
import { isShortText } from "@/lib/parse";
import type { SaveResult } from "@/lib/use-saved";
import { acceptInvitation, inviteMember, revokeAccess, withdrawInvitation } from "@/server/invitations";
import { openSalon } from "@/server/open-salon";
import { hideSalon, loadSettings, publishSalon, updateSalon } from "@/server/salon";
import { requireClient, requireOwner } from "@/server/session";
import { addMember, removeMember, updateMember } from "@/server/team";
import { parseMember } from "./member-form";
import { parseSalon } from "./salon-form";
import type { SalonSettings } from "./settings";

type SavedSettings = SaveResult<SalonSettings>;

type InvitedMember = SavedSettings & { link: string | null };

const NOT_SAVED = "Nie udało się zapisać tej zmiany.";
const DEMO_SALON = "To salon z demo. Jego danych nie da się zmienić ani ukryć.";
const DEMO_ACCESS = "To salon z demo. Nie da się w nim zmieniać kont pracowników.";

async function describe(salonId: string, problem: string | null): Promise<SavedSettings> {
  return { problem, saved: await loadSettings(salonId) };
}

export async function startSalon(input: unknown, takesClients: unknown): Promise<string | null> {
  const user = await requireClient();
  const parsed = parseSalon(input);

  if (!parsed.ok) return parsed.problem;

  return openSalon({ user, values: parsed.values, takesClients: takesClients === true });
}

export async function saveSalon(input: unknown): Promise<SavedSettings> {
  const { salonId, shared } = await requireOwner();
  const parsed = parseSalon(input);

  if (shared) return describe(salonId, DEMO_SALON);
  if (!parsed.ok) return describe(salonId, parsed.problem);

  await updateSalon(salonId, parsed.values);
  refresh();

  return describe(salonId, null);
}

export async function setPublished(published: unknown): Promise<SavedSettings> {
  const { salonId, shared } = await requireOwner();

  if (shared) return describe(salonId, DEMO_SALON);
  if (published === true) return describe(salonId, await publishSalon(salonId));

  await hideSalon(salonId);

  return describe(salonId, null);
}

export async function saveMember(id: unknown, input: unknown): Promise<SavedSettings> {
  const { salonId } = await requireOwner();
  const parsed = parseMember(input);

  if (!parsed.ok) return describe(salonId, parsed.problem);
  if (id === null) return describe(salonId, await addMember(salonId, parsed.values));
  if (!isShortText(id)) return describe(salonId, NOT_SAVED);

  return describe(salonId, await updateMember(salonId, id, parsed.values));
}

export async function dismissMember(id: unknown): Promise<SavedSettings> {
  const { salonId } = await requireOwner();

  return describe(salonId, isShortText(id) ? await removeMember(salonId, id) : NOT_SAVED);
}

export async function invite(id: unknown): Promise<InvitedMember> {
  const { salonId, shared } = await requireOwner();

  if (shared) return { ...(await describe(salonId, DEMO_ACCESS)), link: null };
  if (!isShortText(id)) return { ...(await describe(salonId, NOT_SAVED)), link: null };

  const { problem, link } = await inviteMember(salonId, id);

  return { ...(await describe(salonId, problem)), link };
}

export async function withdrawInvite(id: unknown): Promise<SavedSettings> {
  const { salonId, shared } = await requireOwner();

  if (shared) return describe(salonId, DEMO_ACCESS);
  if (!isShortText(id)) return describe(salonId, NOT_SAVED);

  await withdrawInvitation(salonId, id);

  return describe(salonId, null);
}

export async function takeAccess(id: unknown): Promise<SavedSettings> {
  const { salonId, shared } = await requireOwner();

  if (shared) return describe(salonId, DEMO_ACCESS);

  return describe(salonId, isShortText(id) ? await revokeAccess(salonId, id) : NOT_SAVED);
}

export async function joinSalon(token: unknown): Promise<string | null> {
  const { id } = await requireClient();

  return acceptInvitation(id, token);
}
