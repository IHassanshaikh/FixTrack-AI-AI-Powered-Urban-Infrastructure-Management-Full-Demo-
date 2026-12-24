import { chromium } from "./tools/node_modules/playwright-core/index.mjs";
import fs from "fs";
import path from "path";

const CARDS_DIR = path.resolve("artifacts/demo-video/assets/cards");
fs.mkdirSync(CARDS_DIR, { recursive: true });

const logoPath = path.resolve("public/images/fixtrack-logo.jpg");
const logoDataUri = `data:image/jpeg;base64,${fs.readFileSync(logoPath).toString("base64")}`;

const CARDS = [
  {
    id: "card-intro",
    eyebrow: "AI-POWERED URBAN INFRASTRUCTURE MANAGEMENT",
    title: "FixTrack AI",
    subtitle: "Report. Detect. Prioritize. Repair.",
    showLogo: true,
    accent: "#DC2626",
  },
  {
    id: "card-public",
    eyebrow: "PUBLIC PORTAL",
    title: "Transparent Civic Reporting",
    subtitle: "Community feed, live tracking, radius clusters & field evidence gallery",
    showLogo: false,
    accent: "#DC2626",
  },
  {
    id: "card-citizen",
    eyebrow: "01 — CITIZEN EXPERIENCE",
    title: "Every improvement starts with a report.",
    subtitle: "Dedicated dashboard, 5-step AI reporting wizard, map & complaint timeline",
    showLogo: false,
    accent: "#DC2626",
  },
  {
    id: "card-municipal",
    eyebrow: "02 — MUNICIPAL OFFICER",
    title: "From reports to intelligent decisions.",
    subtitle: "100-point explainable priority engine, duplicate clustering & team dispatch",
    showLogo: false,
    accent: "#DC2626",
  },
  {
    id: "card-maintenance",
    eyebrow: "03 — MAINTENANCE OPERATIONS",
    title: "Turning approved reports into real repairs.",
    subtitle: "Field task queue, site navigation, progress updates & photographic evidence",
    showLogo: false,
    accent: "#DC2626",
  },
  {
    id: "card-closing",
    eyebrow: "ONE PLATFORM • THREE ROLES • BETTER INFRASTRUCTURE",
    title: "FixTrack AI",
    subtitle: "Making cities more responsive.",
    showLogo: true,
    accent: "#DC2626",
  },
];

function buildHtml(card) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px;
    background: #101827;
    color: #F8FAFC;
    font-family: 'Segoe UI', Inter, system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden; position: relative;
  }
  .grid {
    position: absolute; inset: 0;
    background-image:
      radial-gradient(circle at 50% 42%, rgba(220,38,38,0.16), transparent 45%),
      linear-gradient(to right, rgba(248,250,252,0.04) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(248,250,252,0.04) 1px, transparent 1px);
    background-size: auto, 64px 64px, 64px 64px;
  }
  .accent-line {
    position: absolute; top: 0; left: 0; right: 0; height: 6px;
    background: linear-gradient(90deg, transparent, ${card.accent}, transparent);
  }
  .wrap {
    position: relative; z-index: 2;
    max-width: 1280px; text-align: center; padding: 48px;
  }
  .logo-box {
    display: inline-flex; align-items: center; justify-content: center;
    background: #FFFFFF; border-radius: 20px; padding: 18px 34px;
    margin-bottom: 42px; box-shadow: 0 24px 64px rgba(0,0,0,0.45);
  }
  .logo-box img { height: 78px; width: auto; display: block; }
  .eyebrow {
    font-size: 20px; font-weight: 700; letter-spacing: 0.22em;
    color: #F87171; text-transform: uppercase; margin-bottom: 22px;
  }
  h1 {
    font-size: ${card.showLogo ? "84px" : "68px"};
    font-weight: 800; letter-spacing: -0.03em; line-height: 1.08;
    color: #FFFFFF; margin-bottom: 24px;
  }
  .bar {
    width: 96px; height: 5px; background: ${card.accent};
    border-radius: 99px; margin: 0 auto 28px;
  }
  p {
    font-size: 30px; font-weight: 400; color: #CBD5E1; line-height: 1.4;
  }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="accent-line"></div>
  <div class="wrap">
    ${card.showLogo ? `<div class="logo-box"><img src="${logoDataUri}" alt="FixTrack AI" /></div>` : ""}
    <div class="eyebrow">${card.eyebrow}</div>
    <h1>${card.title}</h1>
    <div class="bar"></div>
    <p>${card.subtitle}</p>
  </div>
</body>
</html>`;
}

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(chromePath) ? chromePath : edgePath,
  });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();

  for (const card of CARDS) {
    await page.setContent(buildHtml(card), { waitUntil: "load" });
    await page.screenshot({ path: path.join(CARDS_DIR, `${card.id}.png`) });
    console.log(`Rendered ${card.id}.png`);
  }

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
