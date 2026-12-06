import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";
import { retryRead } from "./retry";

export * from "./generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  const adapter = new PrismaPg({
    connectionString,
    // Fail (and let reads retry) instead of hanging when the network is down.
    connectionTimeoutMillis: 15_000,
    // Neon URLs carry channel_binding=require; node-postgres needs this flag to honour it.
    enableChannelBinding: !!connectionString?.includes("channel_binding=require"),
  });
  const client = new PrismaClient({ adapter });
  return client.$extends({
    query: { $allOperations: ({ operation, args, query }) => retryRead(operation, () => query(args)) },
  }) as unknown as PrismaClient;
}

/** One shared Prisma client (reused across Next.js hot reloads in development). */
export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
