import { execFileSync, spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import ffmpegPath from "./tools/node_modules/ffmpeg-static/index.js";

const OUT_DIR = path.resolve("artifacts/demo-video");
const RAW_DIR = path.join(OUT_DIR, "raw");
const CARDS_DIR = path.join(OUT_DIR, "assets/cards");
const NARR_DIR = path.join(OUT_DIR, "narration");
const SUB_DIR = path.join(OUT_DIR, "subtitles");
const TMP_DIR = path.join(OUT_DIR, "raw-recordings");
fs.mkdirSync(TMP_DIR, { recursive: true });

const BG_MUSIC = path.join(OUT_DIR, "assets/ambient-tech-bg.wav");
const CHIME_SFX = path.join(OUT_DIR, "assets/transition-chime.wav");
const manifest = JSON.parse(fs.readFileSync(path.join(RAW_DIR, "manifest.json"), "utf8"));

function ff(args) {
  execFileSync(ffmpegPath, ["-y", ...args], { stdio: "pipe" });
}

function getDuration(filePath) {
  const res = spawnSync(ffmpegPath, ["-i", filePath, "-f", "null", "-"], {
    encoding: "utf8",
  });
  const out = `${res.stderr || ""}\n${res.stdout || ""}`;
  const m = out.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
  if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  return 30;
}

function makeCardClip(cardPng, outputMp4, durationSec = 4.0) {
  console.log(`Rendering title card ${path.basename(outputMp4)}...`);
  ff([
    "-loop", "1", "-t", String(durationSec), "-i", cardPng,
    "-i", CHIME_SFX,
    "-filter_complex",
    `[0:v]scale=1920:1080,fps=30,fade=t=in:st=0:d=0.5,fade=t=out:st=${(durationSec - 0.5).toFixed(2)}:d=0.5[v];` +
    `[1:a]volume=0.35,apad=whole_dur=${durationSec}[a]`,
    "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
    "-movflags", "+faststart",
    outputMp4,
  ]);
}

function findNarrationFile(sceneId) {
  const mp3 = path.join(NARR_DIR, `${sceneId}.mp3`);
  if (fs.existsSync(mp3)) return mp3;
  const wav = path.join(NARR_DIR, `${sceneId}.wav`);
  if (fs.existsSync(wav)) return wav;
  return null;
}

function makeSceneClip({ inputWebm, sceneId, label, outputMp4 }) {
  const narr = findNarrationFile(sceneId);
  const srt = path.join(SUB_DIR, `${sceneId}.srt`);
  const videoDur = getDuration(inputWebm);
  const narrDur = narr ? getDuration(narr) : 0;
  const targetDur = Math.max(videoDur, narrDur + 1.5);
  const safeLabel = label.replace(/:/g, "\\:").replace(/'/g, "");
  const srtFilterPath = srt.replace(/\\/g, "/").replace(/:/g, "\\:");

  console.log(`Composing ${path.basename(outputMp4)} (video=${videoDur.toFixed(1)}s, narr=${narrDur.toFixed(1)}s, out=${targetDur.toFixed(1)}s)...`);

  const vfParts = [
    "scale=1920:1080:force_original_aspect_ratio=decrease",
    "pad=1920:1080:(ow-iw)/2:(oh-ih)/2",
    "fps=30",
    `drawbox=x=28:y=24:w=420:h=44:color=0x101827@0.82:t=fill`,
    `drawbox=x=28:y=24:w=5:h=44:color=0xDC2626@1.0:t=fill`,
    `drawtext=text='${safeLabel}':fontcolor=white:fontsize=20:x=46:y=36`,
  ];
  if (fs.existsSync(srt)) {
    vfParts.push(
      `subtitles='${srtFilterPath}':force_style='FontName=Segoe UI,FontSize=16,PrimaryColour=&H00FFFFFF,BackColour=&H99101827,BorderStyle=3,Outline=1,MarginV=28'`
    );
  }
  const vf = vfParts.join(",");

  if (narr) {
    ff([
      "-i", inputWebm,
      "-i", narr,
      "-stream_loop", "-1", "-i", BG_MUSIC,
      "-t", String(targetDur.toFixed(2)),
      "-filter_complex",
      `[0:v]${vf}[v];` +
      `[1:a]aresample=48000,apad=whole_dur=${targetDur.toFixed(2)},volume=1.35[na];` +
      `[2:a]aresample=48000,volume=0.22,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0, targetDur - 1.5).toFixed(2)}:d=1.5[bg];` +
      `[na][bg]amix=inputs=2:duration=first:dropout_transition=2[a]`,
      "-map", "[v]", "-map", "[a]",
      "-c:v", "libx264", "-preset", "fast", "-crf", "21", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart",
      outputMp4,
    ]);
  } else {
    ff([
      "-i", inputWebm,
      "-stream_loop", "-1", "-i", BG_MUSIC,
      "-t", String(targetDur.toFixed(2)),
      "-filter_complex", `[0:v]${vf}[v];[1:a]aresample=48000,volume=0.28[a]`,
      "-map", "[v]", "-map", "[a]",
      "-c:v", "libx264", "-preset", "fast", "-crf", "21", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart",
      outputMp4,
    ]);
  }
}

function concatVideos(inputs, outputMp4) {
  const listFile = path.join(TMP_DIR, `concat-${path.basename(outputMp4)}.txt`);
  fs.writeFileSync(listFile, inputs.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"));
  console.log(`Stitching ${path.basename(outputMp4)}...`);
  ff([
    "-f", "concat", "-safe", "0", "-i", listFile,
    "-c", "copy", "-movflags", "+faststart",
    outputMp4,
  ]);
}

// 1. Render Title Cards
const cardIntro = path.join(TMP_DIR, "card-intro.mp4");
const cardCitizen = path.join(TMP_DIR, "card-citizen.mp4");
const cardMunicipal = path.join(TMP_DIR, "card-municipal.mp4");
const cardMaintenance = path.join(TMP_DIR, "card-maintenance.mp4");
const cardClosing = path.join(TMP_DIR, "card-closing.mp4");

makeCardClip(path.join(CARDS_DIR, "card-intro.png"), cardIntro, 4.5);
makeCardClip(path.join(CARDS_DIR, "card-citizen.png"), cardCitizen, 3.8);
makeCardClip(path.join(CARDS_DIR, "card-municipal.png"), cardMunicipal, 3.8);
makeCardClip(path.join(CARDS_DIR, "card-maintenance.png"), cardMaintenance, 3.8);
makeCardClip(path.join(CARDS_DIR, "card-closing.png"), cardClosing, 5.0);

// 2. Compose Scene Clips with Narration + Ducking + Subtitles
const publicClip = path.join(TMP_DIR, "scene-public.mp4");
const citizenDemo = path.join(OUT_DIR, "citizen-demo.mp4");
const municipalDemo = path.join(OUT_DIR, "municipal-demo.mp4");
const maintenanceDemo = path.join(OUT_DIR, "maintenance-demo.mp4");

makeSceneClip({
  inputWebm: manifest.intro,
  sceneId: "scene02-public",
  label: "PUBLIC PORTAL  |  FIXTRACK AI",
  outputMp4: publicClip,
});
makeSceneClip({
  inputWebm: manifest.citizen,
  sceneId: "scene03-citizen",
  label: "01 — CITIZEN DASHBOARD",
  outputMp4: citizenDemo,
});
makeSceneClip({
  inputWebm: manifest.municipal,
  sceneId: "scene04-municipal",
  label: "02 — MUNICIPAL OFFICER",
  outputMp4: municipalDemo,
});
makeSceneClip({
  inputWebm: manifest.maintenance,
  sceneId: "scene05-maintenance",
  label: "03 — MAINTENANCE WORKER",
  outputMp4: maintenanceDemo,
});

// 3. Stitch Main Complete Showcase
const mainDemo = path.join(OUT_DIR, "fixtrack-ai-main-demo.mp4");
concatVideos(
  [
    cardIntro,
    publicClip,
    cardCitizen,
    citizenDemo,
    cardMunicipal,
    municipalDemo,
    cardMaintenance,
    maintenanceDemo,
    cardClosing,
  ],
  mainDemo
);

console.log("DIRECTORS CUT EXPORT COMPLETE!");
