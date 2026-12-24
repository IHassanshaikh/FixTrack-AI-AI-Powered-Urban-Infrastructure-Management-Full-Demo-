import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import ffmpegPath from "./tools/node_modules/ffmpeg-static/index.js";

const ASSETS_DIR = path.resolve("artifacts/demo-video/assets");
fs.mkdirSync(ASSETS_DIR, { recursive: true });

// Subtle warm cinematic ambient tech pad (no vocals, gentle pulsing harmonic chord)
const musicPath = path.join(ASSETS_DIR, "ambient-tech-bg.wav");
console.log("Synthesizing subtle cinematic ambient background music...");
execFileSync(
  ffmpegPath,
  [
    "-y",
    "-f",
    "lavfi",
    "-i",
    "aevalsrc=0.045*sin(2*PI*110*t)*(0.7+0.3*sin(2*PI*0.18*t))+0.032*sin(2*PI*164.81*t)*(0.7+0.3*cos(2*PI*0.12*t))+0.025*sin(2*PI*220*t)*(0.6+0.4*sin(2*PI*0.09*t))+0.018*sin(2*PI*261.63*t)*(0.5+0.5*sin(2*PI*0.07*t))+0.015*sin(2*PI*329.63*t)*(0.5+0.5*cos(2*PI*0.05*t)):s=44100:d=120",
    "-af",
    "lowpass=f=1200,aecho=0.8:0.85:60|120:0.25|0.18,afade=t=in:st=0:d=3,afade=t=out:st=116:d=4",
    musicPath,
  ],
  { stdio: "inherit" }
);

// Subtle soft transition chime SFX
const chimePath = path.join(ASSETS_DIR, "transition-chime.wav");
console.log("Synthesizing subtle transition chime...");
execFileSync(
  ffmpegPath,
  [
    "-y",
    "-f",
    "lavfi",
    "-i",
    "aevalsrc=0.08*sin(2*PI*523.25*t)*exp(-3.5*t)+0.05*sin(2*PI*783.99*t)*exp(-4.2*t):s=44100:d=1.2",
    chimePath,
  ],
  { stdio: "inherit" }
);

console.log("Audio assets ready!");
