import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";

export type Source = PrismaClient | Prisma.TransactionClient;

type SavedClient = Pick<PrismaClient, "$disconnect">;

const globalForDb = globalThis as typeof globalThis & { db?: SavedClient };

function connect(): PrismaClient {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  attachDatabasePool(pool);

  return new PrismaClient({ adapter: new PrismaPg(pool, { disposeExternalPool: true }) });
}

function reuse(): PrismaClient {
  const saved = globalForDb.db;

  if (saved instanceof PrismaClient) return saved;

  void saved?.$disconnect();

  return connect();
}

export const db = reuse();

if (process.env.NODE_ENV !== "production") globalForDb.db = db;
