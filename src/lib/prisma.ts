import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql/web";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getTursoUrl() {
  if (process.env.TURSO_DATABASE_URL) return process.env.TURSO_DATABASE_URL;
  const databaseUrl = process.env.DATABASE_URL;
  if (
    databaseUrl?.startsWith("libsql://") ||
    databaseUrl?.startsWith("https://")
  ) {
    return databaseUrl;
  }
  return "";
}

function createPrismaClient() {
  const log: Array<"error" | "warn"> =
    process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"];

  // On Vercel (and other serverless hosts) the local SQLite file is not
  // writable or shared between invocations, so connect to a hosted Turso
  // database when TURSO_DATABASE_URL is configured.
  const tursoUrl = getTursoUrl();
  if (tursoUrl) {
    const adapter = new PrismaLibSQL({
      url: tursoUrl,
      authToken:
        process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN,
    });
    return new PrismaClient({ adapter, log });
  }

  // Local development: use the local SQLite database file.
  return new PrismaClient({ log });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
