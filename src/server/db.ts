import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { readDatabaseAddress } from "@/lib/database-address";
import { repeatWhenLost } from "@/lib/lost-connection";

export type Source = PrismaClient | Prisma.TransactionClient;

type SavedClient = { madeBy: unknown; client: PrismaClient };

const globalForDb = globalThis as typeof globalThis & { db?: SavedClient };

const READS = new Set([
  "aggregate",
  "count",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "findUnique",
  "findUniqueOrThrow",
  "groupBy",
]);

export function connect(address = process.env.DATABASE_URL): PrismaClient {
  const pool = new Pool({ connectionString: readDatabaseAddress(address) });

  attachDatabasePool(pool);

  const client = new PrismaClient({ adapter: new PrismaPg(pool, { disposeExternalPool: true }) });

  return client.$extends({
    query: {
      $allModels: {
        $allOperations: ({ operation, args, query }) =>
          READS.has(operation) ? repeatWhenLost(() => query(args)) : query(args),
      },
    },
  }) as unknown as PrismaClient;
}

function reuse(): PrismaClient {
  const saved = globalForDb.db;

  if (saved?.madeBy === PrismaClient) return saved.client;

  void saved?.client.$disconnect();

  return connect();
}

export const db = reuse();

if (process.env.NODE_ENV !== "production") {
  globalForDb.db = { madeBy: PrismaClient, client: db };
}
