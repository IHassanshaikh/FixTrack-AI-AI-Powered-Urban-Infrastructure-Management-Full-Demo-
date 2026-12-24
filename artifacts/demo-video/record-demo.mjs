import { chromium } from "./tools/node_modules/playwright-core/index.mjs";
import fs from "fs";
import path from "path";

const BASE = "http://localhost:3000";
const RAW_DIR = path.resolve("artifacts/demo-video/raw");
const SHOT_DIR = path.resolve("artifacts/demo-video/screenshots");
const DEMO_PASSWORD = "DemoUser123!";
const SAMPLE_IMG = path.resolve("uploads/complaints/delhi-uneven-road.jpg");

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function pause(ms = 1400) {
  await new Promise((r) => setTimeout(r, ms));
}

async function smoothScroll(page, maxSteps = 3) {
  for (let i = 0; i < maxSteps; i++) {
    await page.evaluate(() => window.scrollBy({ top: 520, behavior: "smooth" }));
    await pause(900);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await pause(700);
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`), fullPage: false });
}

async function signInUI(page, email, password) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await pause(1000);
  await page.fill('input[type="email"]', email);
  await pause(300);
  await page.fill('input[type="password"]', password);
  await pause(400);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  await pause(1600);
}

async function newRecordedContext(browser, name) {
  const videoDir = path.join(RAW_DIR, name);
  fs.mkdirSync(videoDir, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: videoDir,
      size: { width: 1920, height: 1080 },
    },
  });
  return { ctx, videoDir };
}

function getLatestWebm(dir) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".webm"));
  if (!files.length) return null;
  return path.join(dir, files[0]);
}

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const executablePath = fs.existsSync(chromePath) ? chromePath : edgePath;
  console.log("Launching browser:", executablePath);

  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  const outputs = {};

  try {
    // ===== SCENE 1: INTRO & PUBLIC PAGES =====
    console.log("Recording Scene 1: Intro & Public Pages...");
    const intro = await newRecordedContext(browser, "intro");
    const ip = await intro.ctx.newPage();
    await ip.goto(BASE, { waitUntil: "networkidle" });
    await pause(2200);
    await shot(ip, "01-landing");
    await smoothScroll(ip, 4);

    await ip.goto(`${BASE}/feed`, { waitUntil: "networkidle" });
    await pause(2000);
    await shot(ip, "02-community-feed");
    await smoothScroll(ip, 2);

    await ip.goto(`${BASE}/track?q=FT-DEMO-1001`, { waitUntil: "networkidle" });
    await pause(2000);
    await shot(ip, "03-track-clusters");

    await ip.goto(`${BASE}/gallery`, { waitUntil: "networkidle" });
    await pause(1800);
    await shot(ip, "04-gallery");

    await intro.ctx.close();
    outputs.intro = getLatestWebm(intro.videoDir);

    // ===== SCENE 2: CITIZEN DASHBOARD =====
    console.log("Recording Scene 2: Citizen Dashboard...");
    const cit = await newRecordedContext(browser, "citizen");
    const cp = await cit.ctx.newPage();
    await signInUI(cp, "citizen@fixtrack.demo", DEMO_PASSWORD);
    await pause(1800);
    await shot(cp, "05-citizen-overview");

    await cp.goto(`${BASE}/citizen/complaints`, { waitUntil: "networkidle" });
    await pause(1800);
    await shot(cp, "06-citizen-complaints");

    // Open a complaint detail
    const firstDetail = cp.locator('a[href^="/citizen/complaints/"]').first();
    if (await firstDetail.count()) {
      await firstDetail.click();
      await cp.waitForLoadState("networkidle");
      await pause(2000);
      await smoothScroll(cp, 2);
      await shot(cp, "07-citizen-detail");
    }

    // Visit complaint report wizard & upload real photo
    await cp.goto(`${BASE}/citizen/report`, { waitUntil: "networkidle" });
    await pause(1500);
    await shot(cp, "08-citizen-report-step1");
    await cp.click('button:has-text("Next step")');
    await pause(900);
    const fileInput = cp.locator('input[type="file"]');
    if ((await fileInput.count()) && fs.existsSync(SAMPLE_IMG)) {
      await fileInput.setInputFiles(SAMPLE_IMG);
      await pause(2000);
    }
    await cp.click('button:has-text("Next step")');
    await pause(1200);
    await shot(cp, "09-citizen-report-ai");
    await cp.click('button:has-text("Next step")');
    await pause(1400);
    await shot(cp, "10-citizen-report-address");

    await cp.goto(`${BASE}/citizen/map`, { waitUntil: "networkidle" });
    await pause(2400);
    await shot(cp, "11-citizen-map");

    await cp.goto(`${BASE}/citizen/profile`, { waitUntil: "networkidle" });
    await pause(1400);
    await shot(cp, "12-citizen-profile");

    await cit.ctx.close();
    outputs.citizen = getLatestWebm(cit.videoDir);

    // ===== SCENE 3: MUNICIPAL OFFICER DASHBOARD =====
    console.log("Recording Scene 3: Municipal Officer Dashboard...");
    const mun = await newRecordedContext(browser, "municipal");
    const mp = await mun.ctx.newPage();
    await signInUI(mp, "officer@fixtrack.demo", DEMO_PASSWORD);
    await pause(2200);
    await shot(mp, "13-municipal-overview");
    await smoothScroll(mp, 2);

    await mp.goto(`${BASE}/municipal/complaints`, { waitUntil: "networkidle" });
    await pause(1800);
    await shot(mp, "14-municipal-complaints");

    const munDetail = mp.locator('a[href^="/municipal/complaints/"]').first();
    if (await munDetail.count()) {
      await munDetail.click();
      await mp.waitForLoadState("networkidle");
      await pause(2200);
      await smoothScroll(mp, 2);
      await shot(mp, "15-municipal-detail");
    }

    await mp.goto(`${BASE}/municipal/priority`, { waitUntil: "networkidle" });
    await pause(1800);
    await shot(mp, "16-municipal-priority");

    await mp.goto(`${BASE}/municipal/teams`, { waitUntil: "networkidle" });
    await pause(1600);
    await shot(mp, "17-municipal-teams");

    await mp.goto(`${BASE}/municipal/assignments`, { waitUntil: "networkidle" });
    await pause(1600);
    await shot(mp, "18-municipal-assignments");

    await mp.goto(`${BASE}/municipal/map`, { waitUntil: "networkidle" });
    await pause(2400);
    await shot(mp, "19-municipal-map");

    await mp.goto(`${BASE}/municipal/analytics`, { waitUntil: "networkidle" });
    await pause(2200);
    await smoothScroll(mp, 2);
    await shot(mp, "20-municipal-analytics");

    await mp.goto(`${BASE}/municipal/settings`, { waitUntil: "networkidle" });
    await pause(1400);
    await shot(mp, "21-municipal-settings");

    await mun.ctx.close();
    outputs.municipal = getLatestWebm(mun.videoDir);

    // ===== SCENE 4: MAINTENANCE WORKER DASHBOARD =====
    console.log("Recording Scene 4: Maintenance Worker Dashboard...");
    const mnt = await newRecordedContext(browser, "maintenance");
    const wp = await mnt.ctx.newPage();
    await signInUI(wp, "worker@fixtrack.demo", DEMO_PASSWORD);
    await pause(2000);
    await shot(wp, "22-maintenance-overview");

    await wp.goto(`${BASE}/maintenance/tasks`, { waitUntil: "networkidle" });
    await pause(1800);
    await shot(wp, "23-maintenance-tasks");

    const taskDetail = wp.locator('a[href^="/maintenance/tasks/"]').first();
    if (await taskDetail.count()) {
      await taskDetail.click();
      await wp.waitForLoadState("networkidle");
      await pause(2200);
      await smoothScroll(wp, 2);
      await shot(wp, "24-maintenance-task-detail");
    }

    await wp.goto(`${BASE}/maintenance/map`, { waitUntil: "networkidle" });
    await pause(2400);
    await shot(wp, "25-maintenance-map");

    await wp.goto(`${BASE}/maintenance/history`, { waitUntil: "networkidle" });
    await pause(1600);
    await shot(wp, "26-maintenance-history");

    await wp.goto(`${BASE}/maintenance/profile`, { waitUntil: "networkidle" });
    await pause(1400);
    await shot(wp, "27-maintenance-profile");

    await mnt.ctx.close();
    outputs.maintenance = getLatestWebm(mnt.videoDir);

    console.log("RECORDED WEBM FILES:", JSON.stringify(outputs, null, 2));
    fs.writeFileSync(path.join(RAW_DIR, "manifest.json"), JSON.stringify(outputs, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
