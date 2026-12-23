import { DAY_KINDS, USUAL_OPENING } from "@/data/salon";
import { usualWeek } from "@/features/salon/member-form";
import type { SalonValues } from "@/features/salon/salon-form";
import { toSlug } from "@/lib/slug";
import { db } from "./db";
import { toShiftRows } from "./team";

const HAS_VISITS = "Na tym koncie masz wizyty. Dla salonu załóż osobne konto, na inny e-mail.";
const HAS_SALON = "To konto prowadzi już salon.";

class AlreadyTaken extends Error {}

export async function hasClientVisits(userId: string): Promise<boolean> {
  return (await db.visit.count({ where: { clientId: userId } })) > 0;
}

async function freeSlug(name: string): Promise<string> {
  const slug = toSlug(name);
  const taken = await db.salon.count({ where: { id: slug } });

  return taken ? `${slug}-${crypto.randomUUID().slice(0, 6)}` : slug;
}

type Opening = { user: { id: string; name: string }; values: SalonValues; takesClients: boolean };

export async function openSalon({ user, values, takesClients }: Opening): Promise<string | null> {
  if (await hasClientVisits(user.id)) return HAS_VISITS;

  const salonId = await freeSlug(values.name);
  const team = takesClients
    ? [
        {
          id: crypto.randomUUID(),
          name: user.name,
          usualShifts: { create: toShiftRows(usualWeek(USUAL_OPENING)) },
        },
      ]
    : [];

  try {
    await db.$transaction(async (transaction) => {
      await transaction.salon.create({
        data: {
          id: salonId,
          ...values,
          opening: {
            create: DAY_KINDS.map((day) => ({
              day,
              startMinute: USUAL_OPENING[day]?.start,
              endMinute: USUAL_OPENING[day]?.end,
            })),
          },
          team: { create: team },
        },
      });

      const { count } = await transaction.user.updateMany({
        where: { id: user.id, role: "client", salonId: null },
        data: { role: "owner", salonId },
      });

      if (count === 0) throw new AlreadyTaken();
    });
  } catch (error) {
    if (error instanceof AlreadyTaken) return HAS_SALON;

    throw error;
  }

  return null;
}
