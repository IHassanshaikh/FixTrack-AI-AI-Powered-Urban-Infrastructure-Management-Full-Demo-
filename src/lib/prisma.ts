import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql/web";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getTursoUrl() {
  // Prefer an explicit main database over the per-deployment branch URL that
  // the Turso Vercel integration injects (its host starts with "dpl-").
  if (process.env.TURSO_MAIN_DATABASE_URL?.trim()) {
    return process.env.TURSO_MAIN_DATABASE_URL.trim();
  }
  if (process.env.TURSO_DATABASE_URL?.trim()) {
    return process.env.TURSO_DATABASE_URL.trim();
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (
    databaseUrl?.startsWith("libsql://") ||
    databaseUrl?.startsWith("https://")
  ) {
    return databaseUrl;
  }
  return "";
}

function getTursoAuthToken() {
  return (
    process.env.TURSO_MAIN_AUTH_TOKEN ||
    process.env.TURSO_AUTH_TOKEN ||
    process.env.DATABASE_AUTH_TOKEN
  );
}

function createPrismaClient() {
  const log: Array<"error" | "warn"> =
    process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"];

  // On Vercel (and other serverless hosts) the local SQLite file is not
  // writable or shared between invocations, so connect to a hosted Turso
  // database when configured.
  const tursoUrl = getTursoUrl();
  if (tursoUrl) {
    const adapter = new PrismaLibSQL({
      url: tursoUrl,
      authToken: getTursoAuthToken(),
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
