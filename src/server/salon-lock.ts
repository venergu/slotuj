import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";

type Work<Result> = (transaction: Prisma.TransactionClient) => Promise<Result>;

export function whileBooking<Result>(salonId: string, work: Work<Result>): Promise<Result> {
  return db.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT "id" FROM "salons" WHERE "id" = ${salonId} FOR SHARE`;

    return work(transaction);
  });
}

export function whilePlanning<Result>(salonId: string, work: Work<Result>): Promise<Result> {
  return db.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT "id" FROM "salons" WHERE "id" = ${salonId} FOR NO KEY UPDATE`;

    return work(transaction);
  });
}
