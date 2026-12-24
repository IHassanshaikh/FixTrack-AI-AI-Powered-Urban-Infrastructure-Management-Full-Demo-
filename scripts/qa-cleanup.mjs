// Temporary QA cleanup script — runs during Vercel build with the live DB env.
import { createClient } from "@libsql/client/web";
import fs from "node:fs/promises";
import path from "node:path";

const url =
  process.env.TURSO_DATABASE_URL ||
  (process.env.DATABASE_URL?.startsWith("libsql://") ||
  process.env.DATABASE_URL?.startsWith("https://")
    ? process.env.DATABASE_URL
    : "");
const authToken = process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN;

const report = { ranAt: new Date().toISOString(), host: url ? new URL(url).host : null };

if (url) {
  const db = createClient({ url, authToken });
  try {
    const qaUploadNames = [
      "1798124893940-82cc22df-a3ac-4afd-bd5d-7ef47be6381c.jpg",
      "1798124954564-ab6500b1-0498-4ef9-82f9-5885ecec8aaf.jpg",
      "1798124429813-14abc46d-f7ec-475d-a84d-77dd00e3a9be.jpg",
      "1798124452994-6a4981fd-8115-4088-913f-27965654b0f9.jpg",
    ];
    const counts = async () => {
      const r = await db.execute(
        `SELECT
          (SELECT COUNT(*) FROM Complaint) AS complaints,
          (SELECT COUNT(*) FROM Upload) AS uploads,
          (SELECT COUNT(*) FROM User) AS users,
          (SELECT COUNT(*) FROM Team) AS teams,
          (SELECT COUNT(*) FROM Notification) AS notifications`
      );
      return r.rows[0];
    };
    report.before = await counts();

    const qaComplaints = await db.execute(
      `SELECT id, trackingNumber, title FROM Complaint
       WHERE title LIKE 'QA-%' OR description LIKE 'QA-%' OR description LIKE 'Temporary QA database visibility probe%'`
    );
    report.qaComplaints = qaComplaints.rows.map((r) => ({ id: r.id, trackingNumber: r.trackingNumber, title: r.title }));

    const qaUsers = await db.execute(
      `SELECT id, email FROM User WHERE email LIKE 'qa+%@fixtrack.test' OR email LIKE 'qa%@fixtrack.test'`
    );
    report.qaUsers = qaUsers.rows.map((r) => ({ id: r.id, email: r.email }));

    const qaTeams = await db.execute(`SELECT id, name FROM Team WHERE name LIKE 'QA-%'`);
    report.qaTeams = qaTeams.rows.map((r) => ({ id: r.id, name: r.name }));

    for (const c of qaComplaints.rows) {
      await db.execute({ sql: "DELETE FROM Notification WHERE complaintId = ?", args: [c.id] });
    }
    for (const c of qaComplaints.rows) {
      await db.execute({ sql: "DELETE FROM Complaint WHERE id = ?", args: [c.id] });
    }
    for (const t of qaTeams.rows) {
      await db.execute({ sql: "DELETE FROM Team WHERE id = ?", args: [t.id] });
    }
    for (const u of qaUsers.rows) {
      await db.execute({ sql: "DELETE FROM Notification WHERE userId = ?", args: [u.id] });
      await db.execute({ sql: "DELETE FROM User WHERE id = ?", args: [u.id] });
    }
    for (const fileName of qaUploadNames) {
      await db.execute({ sql: "DELETE FROM Upload WHERE fileName = ?", args: [fileName] });
    }

    report.after = await counts();
  } finally {
    db.close();
  }
}

await fs.mkdir(path.join(process.cwd(), "public"), { recursive: true });
await fs.writeFile(
  path.join(process.cwd(), "public", "qa-cleanup-result.json"),
  JSON.stringify(report, null, 2)
);
console.log("QA cleanup report:", JSON.stringify(report));
