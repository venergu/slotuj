import { createHash, randomBytes } from "node:crypto";
import type { StaffId } from "@/data/salon";
import type { Access } from "@/features/salon/settings";
import type { Prisma } from "@/generated/prisma/client";
import { isInvitationToken } from "@/lib/invitation-token";
import { siteUrl } from "@/lib/site";
import { hasClientVisits } from "./claim-visits";
import { db } from "./db";

const TOKEN_BYTES = 32;
const LIFETIME = 7 * 24 * 60 * 60 * 1000;

const NOT_IN_TEAM = "Tej osoby nie ma w zespole.";
const HAS_ACCOUNT = "Ta osoba ma już konto pracownika.";
const NO_ACCOUNT = "Ta osoba nie ma konta pracownika.";
const LINK_EXPIRED = "Ten link już nie działa. Poproś w salonie o nowy.";
const HAS_VISITS = "Na tym koncie masz wizyty. Do pracy załóż osobne konto, na inny e-mail.";
const NOT_A_CLIENT = "To konto należy już do salonu.";

class Refused extends Error {}

export type Invited = { staffName: string; salonName: string };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function lockMember(
  transaction: Prisma.TransactionClient,
  staffId: StaffId,
): Promise<void> {
  await transaction.$queryRaw`SELECT "id" FROM "staff" WHERE "id" = ${staffId} FOR UPDATE`;
}

type InviteResult = { problem: string; link: null } | { problem: null; link: string };

export async function inviteMember(salonId: string, staffId: StaffId): Promise<InviteResult> {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  const invitation = { tokenHash: hashToken(token), expiresAt: new Date(Date.now() + LIFETIME) };

  const problem = await db.$transaction(async (transaction) => {
    await lockMember(transaction, staffId);

    const member = await transaction.staff.findFirst({
      where: { id: staffId, salonId, leftOn: null },
      select: { _count: { select: { users: true } } },
    });

    if (!member) return NOT_IN_TEAM;
    if (member._count.users > 0) return HAS_ACCOUNT;

    await transaction.invitation.upsert({
      where: { staffId },
      create: { staffId, ...invitation },
      update: invitation,
    });

    return null;
  });

  return problem ? { problem, link: null } : { problem: null, link: siteUrl(`/zaproszenie/${token}`) };
}

export async function withdrawInvitation(salonId: string, staffId: StaffId): Promise<void> {
  await db.invitation.deleteMany({ where: { staffId, staff: { salonId } } });
}

export async function revokeAccess(salonId: string, staffId: StaffId): Promise<string | null> {
  return db.$transaction(async (transaction) => {
    const employee = { staffId, salonId, role: "employee", shared: false } as const;

    await transaction.session.deleteMany({ where: { user: employee } });

    const { count } = await transaction.user.updateMany({
      where: employee,
      data: { role: "client", salonId: null, staffId: null },
    });

    return count > 0 ? null : NO_ACCOUNT;
  });
}

export async function findInvitation(token: unknown): Promise<Invited | null> {
  if (!isInvitationToken(token)) return null;

  const found = await db.invitation.findUnique({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() }, staff: { leftOn: null } },
    select: { staff: { select: { name: true, salon: { select: { name: true } } } } },
  });

  return found && { staffName: found.staff.name, salonName: found.staff.salon.name };
}

export async function acceptInvitation(userId: string, token: unknown): Promise<string | null> {
  if (!isInvitationToken(token)) return LINK_EXPIRED;
  if (await hasClientVisits(userId)) return HAS_VISITS;

  const tokenHash = hashToken(token);

  try {
    await db.$transaction(async (transaction) => {
      const invitation = await transaction.invitation.findUnique({ where: { tokenHash } });

      if (!invitation) throw new Refused(LINK_EXPIRED);

      const { staffId } = invitation;

      await lockMember(transaction, staffId);

      const member = await transaction.staff.findFirst({
        where: { id: staffId, leftOn: null, users: { none: {} } },
      });
      const used = await transaction.invitation.deleteMany({
        where: { tokenHash, expiresAt: { gt: new Date() } },
      });

      if (!member || used.count === 0) throw new Refused(LINK_EXPIRED);

      const { count } = await transaction.user.updateMany({
        where: { id: userId, role: "client", salonId: null, shared: false },
        data: { role: "employee", salonId: member.salonId, staffId },
      });

      if (count === 0) throw new Refused(NOT_A_CLIENT);
    });
  } catch (error) {
    if (error instanceof Refused) return error.message;

    throw error;
  }

  return null;
}

export async function loadAccess(salonId: string): Promise<Record<StaffId, Access>> {
  const team = await db.staff.findMany({
    where: { salonId, leftOn: null },
    select: {
      id: true,
      users: { select: { email: true } },
      invitation: { select: { expiresAt: true } },
    },
  });
  const now = new Date();

  return Object.fromEntries(
    team.flatMap(({ id, users: [user], invitation }): [StaffId, Access][] => {
      if (user) return [[id, { kind: "account", email: user.email }]];

      return invitation && invitation.expiresAt > now ? [[id, { kind: "invited" }]] : [];
    }),
  );
}
