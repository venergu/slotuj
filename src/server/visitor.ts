import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { ADDRESS_HEADER } from "@/lib/address-header";
import { networkOf } from "@/lib/network";
import { db } from "./db";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const MOST_HELD = 5;
const MOST_IN_HOUR = 20;

export async function getVisitor(): Promise<string | null> {
  const address = (await headers()).get(ADDRESS_HEADER)?.split(",")[0].trim();
  const secret = process.env.BETTER_AUTH_SECRET;

  if (!address || !secret) return null;

  return createHmac("sha256", secret).update(networkOf(address)).digest("base64url");
}

export async function takesTooMuch(
  transaction: Prisma.TransactionClient,
  visitor: string,
): Promise<boolean> {
  await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${visitor}, 0))`;

  const held = await transaction.visit.count({ where: { visitor, heldUntil: { gt: new Date() } } });

  if (held >= MOST_HELD) return true;

  const lately = { visitor, createdAt: { gt: new Date(Date.now() - HOUR) } };

  return (await transaction.visit.count({ where: lately })) >= MOST_IN_HOUR;
}

export async function forgetVisitors(): Promise<void> {
  await db.visit.updateMany({
    where: { visitor: { not: null }, createdAt: { lt: new Date(Date.now() - DAY) } },
    data: { visitor: null },
  });
}
