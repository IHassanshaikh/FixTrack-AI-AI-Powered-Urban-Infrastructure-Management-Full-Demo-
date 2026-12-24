import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import ffmpegPath from "./tools/node_modules/ffmpeg-static/index.js";

const OUT_DIR = path.resolve("artifacts/demo-video");
const RAW_DIR = path.join(OUT_DIR, "raw");
const manifest = JSON.parse(fs.readFileSync(path.join(RAW_DIR, "manifest.json"), "utf8"));

function encodeClip(inputWebm, outputMp4, titleText) {
  console.log(`Encoding ${path.basename(outputMp4)}...`);
  const safeTitle = titleText.replace(/:/g, "\\:").replace(/'/g, "");
  execFileSync(
    ffmpegPath,
    [
      "-y",
      "-i",
      inputWebm,
      "-vf",
      `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,drawbox=x=0:y=ih-72:w=iw:h=72:color=black@0.72:t=fill,drawtext=text='${safeTitle}':fontcolor=white:fontsize=28:x=36:y=h-49`,
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outputMp4,
    ],
    { stdio: "inherit" }
  );
}

const introMp4 = path.join(RAW_DIR, "scene-intro.mp4");
const citizenMp4 = path.join(OUT_DIR, "citizen-dashboard.mp4");
const municipalMp4 = path.join(OUT_DIR, "municipal-dashboard.mp4");
const maintenanceMp4 = path.join(OUT_DIR, "maintenance-dashboard.mp4");
const fullMp4 = path.join(OUT_DIR, "fixtrack-ai-full-demo.mp4");

encodeClip(
  manifest.intro,
  introMp4,
  "FixTrack AI — Report. Detect. Prioritize. Repair. | Public Portal & Community Feed"
);
encodeClip(
  manifest.citizen,
  citizenMp4,
  "Scene 2 — Citizen Dashboard (Ahmed Khan | Karachi Demo Data)"
);
encodeClip(
  manifest.municipal,
  municipalMp4,
  "Scene 3 — Municipal Officer Dashboard (Sarah Ahmed | Review, Priority, Teams & Analytics)"
);
encodeClip(
  manifest.maintenance,
  maintenanceMp4,
  "Scene 4 — Maintenance Worker Dashboard (Usman Ali | Field Tasks & Repair Evidence)"
);

// Concatenate all clips into full demo video
const concatListPath = path.join(RAW_DIR, "concat.txt");
fs.writeFileSync(
  concatListPath,
  [introMp4, citizenMp4, municipalMp4, maintenanceMp4]
    .map((p) => `file '${p.replace(/\\/g, "/")}'`)
    .join("\n")
);

console.log("Stitching fixtrack-ai-full-demo.mp4...");
execFileSync(
  ffmpegPath,
  [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatListPath,
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    fullMp4,
  ],
  { stdio: "inherit" }
);

console.log("ALL MP4 VIDEOS CREATED SUCCESSFULLY!");
