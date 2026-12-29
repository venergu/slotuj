import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { readDatabaseAddress } from "@/lib/database-address";
import { repeatWhenLost } from "@/lib/lost-connection";
import { onWorkers } from "@/lib/workers";

const REQUEST = Symbol.for("__cloudflare-context__");
const MOST_CONNECTIONS = 10;
const MOST_ON_WORKERS = 5;

export type Source = PrismaClient | Prisma.TransactionClient;

type WorkersScope = { [REQUEST]?: { ctx: object } };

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
  const pool = new Pool({
    connectionString: readDatabaseAddress(address),
    max: onWorkers ? MOST_ON_WORKERS : MOST_CONNECTIONS,
  });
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

function connectPerRequest(): PrismaClient {
  const clients = new WeakMap<object, PrismaClient>();

  function clientOfRequest(): PrismaClient {
    const request = (globalThis as WorkersScope)[REQUEST]?.ctx;

    if (!request) throw new Error("The database can be used only while answering a request.");

    const client = clients.get(request) ?? connect();

    clients.set(request, client);

    return client;
  }

  return new Proxy({} as PrismaClient, {
    get(_, name) {
      const client = clientOfRequest();
      const value: unknown = Reflect.get(client, name);

      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}

export const db = onWorkers ? connectPerRequest() : reuse();

if (!onWorkers && process.env.NODE_ENV !== "production") {
  globalForDb.db = { madeBy: PrismaClient, client: db };
}
