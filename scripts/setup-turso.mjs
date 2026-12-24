/**
 * Initializes a hosted Turso (libSQL) database for Vercel deployments.
 *
 * - Skipped automatically for local development when TURSO_DATABASE_URL is unset.
 * - On Vercel a Turso database is required because the local SQLite file is not
 *   writable or shared between serverless invocations.
 *
 * Steps:
 *   1. Create the schema from prisma/turso-schema.sql if missing.
 *   2. Add the Upload table if upgrading an older database.
 *   3. Seed demo accounts/data when the database is empty.
 */
import { createClient } from "@libsql/client/web";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const UPLOAD_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS "Upload" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "folder" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "data" BLOB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "Upload_folder_fileName_key" ON "Upload"("folder", "fileName");
CREATE INDEX IF NOT EXISTS "Upload_createdAt_idx" ON "Upload"("createdAt");
`;

function runSeedScript(scriptPath) {
  const tsxCli = path.join(rootDir, "node_modules", "tsx", "dist", "cli.mjs");
  console.log(`Running seed: ${scriptPath}`);
  const result = spawnSync(process.execPath, [tsxCli, scriptPath], {
    cwd: rootDir,
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) {
    throw new Error(`Seed script failed (${scriptPath}), exit code ${result.status}`);
  }
}

async function main() {
  const url =
    process.env.TURSO_MAIN_DATABASE_URL?.trim() ||
    process.env.TURSO_DATABASE_URL?.trim() ||
    (process.env.DATABASE_URL?.startsWith("libsql://") ||
    process.env.DATABASE_URL?.startsWith("https://")
      ? process.env.DATABASE_URL
      : "");

  if (!url) {
    if (process.env.VERCEL) {
      throw new Error(
        "Missing Turso database URL. Connect a Turso database to this Vercel project " +
          "and set TURSO_MAIN_DATABASE_URL / TURSO_MAIN_AUTH_TOKEN (main persistent database) " +
          "or TURSO_DATABASE_URL / TURSO_AUTH_TOKEN, then redeploy. " +
          "Local SQLite files cannot persist on Vercel serverless functions."
      );
    }
    console.log("TURSO_DATABASE_URL is not set; skipping Turso setup (local SQLite mode).");
    return;
  }

  const authToken =
    process.env.TURSO_MAIN_AUTH_TOKEN ||
    process.env.TURSO_AUTH_TOKEN ||
    process.env.DATABASE_AUTH_TOKEN;
  const client = createClient({ url, authToken });

  const tablesResult = await client.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('User', 'Upload')"
  );
  const tables = new Set(tablesResult.rows.map((row) => String(row.name)));

  if (!tables.has("User")) {
    const schemaSql = await fs.readFile(
      path.join(rootDir, "prisma", "turso-schema.sql"),
      "utf8"
    );
    await client.executeMultiple(schemaSql);
    console.log("Created Turso database schema.");
  } else if (!tables.has("Upload")) {
    await client.executeMultiple(UPLOAD_TABLE_SQL);
    console.log("Added Upload table to existing Turso database.");
  }

  const stateResult = await client.execute(
    `SELECT
       (SELECT COUNT(*) FROM "User") AS user_count,
       (SELECT COUNT(*) FROM "Complaint" WHERE "trackingNumber" IN ('FT-2026-0001', 'FT-DEMO-1001')) AS seeded_count`
  );
  const userCount = Number(stateResult.rows[0]?.user_count ?? 0);
  const seededCount = Number(stateResult.rows[0]?.seeded_count ?? 0);

  if (userCount === 0 || seededCount < 2) {
    console.log("Seeding Turso database with demo data...");
    runSeedScript("prisma/seed.ts");
    runSeedScript("prisma/seed-demo-video.ts");
  } else {
    console.log("Turso database already initialized and seeded.");
  }

  client.close();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
