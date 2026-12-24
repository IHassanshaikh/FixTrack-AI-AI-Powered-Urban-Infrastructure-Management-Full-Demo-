import asyncio
import json
import os
import subprocess
from pathlib import Path

OUT_DIR = Path("d:/FixTrack AI/artifacts/demo-video/narration")
SUB_DIR = Path("d:/FixTrack AI/artifacts/demo-video/subtitles")
OUT_DIR.mkdir(parents=True, exist_ok=True)
SUB_DIR.mkdir(parents=True, exist_ok=True)

SCENES = [
    {
        "id": "scene01-intro",
        "title": "FIXTRACK AI — Introduction",
        "text": (
            "Cities face infrastructure problems every day. "
            "From damaged roads and blocked drainage systems to water leaks and unsafe public spaces, "
            "identifying and resolving these problems requires coordination between citizens, authorities, and maintenance teams. "
            "FixTrack AI brings that entire process into one intelligent platform."
        ),
    },
    {
        "id": "scene02-public",
        "title": "Public Portal & Community Feed",
        "text": (
            "FixTrack AI begins with a public portal that makes infrastructure reporting accessible. "
            "Citizens can explore community issues, understand how reports are prioritized, and follow the progress of infrastructure repairs. "
            "The public portal also provides transparency through community reporting, complaint tracking, location-based clusters, and a field evidence gallery."
        ),
    },
    {
        "id": "scene03-citizen",
        "title": "Citizen Experience & AI Reporting Wizard",
        "text": (
            "Citizens receive a dedicated dashboard where they can monitor their reports, view ongoing complaints, and follow the progress of issues they have submitted. "
            "One of FixTrack AI's key features is AI-powered image analysis. "
            "When citizens upload a photograph, the system analyzes the visible damage, suggests an issue category, estimates severity, and provides a recommended action. "
            "Citizens can review the result before submitting. "
            "After reviewing the details and location, citizens submit their complaint and receive a unique tracking reference."
        ),
    },
    {
        "id": "scene04-municipal",
        "title": "Municipal Officer Intelligence",
        "text": (
            "Municipal officers receive a centralized operational dashboard that transforms incoming complaints into actionable infrastructure intelligence. "
            "Not every infrastructure issue has the same impact. "
            "FixTrack AI uses an explainable priority engine that evaluates damage severity, public safety, location impact, reporting frequency, and waiting time. "
            "This helps authorities identify the problems that require attention first. "
            "Once a complaint is reviewed, municipal officers can assign it to an appropriate maintenance team and monitor the repair process."
        ),
    },
    {
        "id": "scene05-maintenance",
        "title": "Maintenance Operations & Field Evidence",
        "text": (
            "FixTrack AI connects municipal decisions directly to field operations. "
            "Maintenance workers receive assigned jobs through their dedicated workspace. "
            "Maintenance teams can update job progress and submit photographic evidence after completing repairs. "
            "This creates a documented record of the work performed and sends the task back to municipal authorities for verification."
        ),
    },
    {
        "id": "scene06-verification",
        "title": "Repair Verification",
        "text": (
            "FixTrack AI closes the loop through repair verification. "
            "Municipal officers review the submitted evidence and confirm whether the infrastructure issue has actually been resolved. "
            "This keeps accountability at the center of the process."
        ),
    },
    {
        "id": "scene07-confirmation",
        "title": "Citizen Confirmation",
        "text": (
            "The citizen can now see that their report has progressed from submission to verified resolution."
        ),
    },
    {
        "id": "scene08-closing",
        "title": "Closing",
        "text": (
            "From the first report to the final repair, FixTrack AI brings citizens, authorities, and maintenance teams together in one connected infrastructure management platform. "
            "FixTrack AI. Making cities more responsive."
        ),
    },
]

def split_sentences(text: str):
    parts = [p.strip() for p in text.replace(". ", ".|").split("|") if p.strip()]
    return parts

def fmt_srt(sec: float) -> str:
    ms = int(round((sec - int(sec)) * 1000))
    total = int(sec)
    s = total % 60
    m = (total // 60) % 60
    h = total // 3600
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

async def generate_with_edge_tts():
    import edge_tts
    voice = "en-US-AndrewMultilingualNeural"
    for sc in SCENES:
        mp3_path = OUT_DIR / f"{sc['id']}.mp3"
        srt_path = SUB_DIR / f"{sc['id']}.srt"
        communicate = edge_tts.Communicate(sc["text"], voice, rate="-4%")
        await communicate.save(str(mp3_path))
        print(f"Generated {mp3_path.name}")

        # Write sentence-level SRT using proportional word timing
        dur_out = subprocess.check_output([
            "d:/FixTrack AI/artifacts/demo-video/tools/node_modules/ffmpeg-static/ffmpeg.exe",
            "-i", str(mp3_path), "-f", "null", "-"
        ], stderr=subprocess.STDOUT, text=True, errors="ignore")
        import re
        m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", dur_out)
        total_sec = 10.0
        if m:
            total_sec = int(m.group(1))*3600 + int(m.group(2))*60 + float(m.group(3))

        sents = split_sentences(sc["text"])
        total_words = sum(len(s.split()) for s in sents)
        t = 0.0
        lines = []
        for idx, sent in enumerate(sents, 1):
            frac = len(sent.split()) / max(1, total_words)
            span = total_sec * frac
            lines.append(f"{idx}\n{fmt_srt(t)} --> {fmt_srt(t + span)}\n{sent}\n")
            t += span
        srt_path.write_text("\n".join(lines), encoding="utf-8")

def generate_with_windows_sapi():
    ps_script = []
    for sc in SCENES:
        wav_path = str(OUT_DIR / f"{sc['id']}.wav").replace("\\", "/")
        txt = sc["text"].replace("'", "''")
        ps_script.append(
            f"$s.SetOutputToWaveFile('{wav_path}'); $s.Speak('{txt}');"
        )
    full_ps = (
        "Add-Type -AssemblyName System.Speech; "
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        "$s.Rate = -1; "
        + " ".join(ps_script)
        + " $s.Dispose();"
    )
    subprocess.run(["powershell", "-Command", full_ps], check=True)
    for sc in SCENES:
        wav_path = OUT_DIR / f"{sc['id']}.wav"
        srt_path = SUB_DIR / f"{sc['id']}.srt"
        sents = split_sentences(sc["text"])
        total_sec = max(4.0, (wav_path.stat().st_size / 44100.0))
        total_words = sum(len(s.split()) for s in sents)
        t = 0.0
        lines = []
        for idx, sent in enumerate(sents, 1):
            frac = len(sent.split()) / max(1, total_words)
            span = total_sec * frac
            lines.append(f"{idx}\n{fmt_srt(t)} --> {fmt_srt(t + span)}\n{sent}\n")
            t += span
        srt_path.write_text("\n".join(lines), encoding="utf-8")

if __name__ == "__main__":
    try:
        asyncio.run(generate_with_edge_tts())
        print("NARRATION_ENGINE=edge-tts")
    except Exception as e:
        print(f"edge-tts failed ({e}), falling back to Windows SAPI...")
        generate_with_windows_sapi()
        print("NARRATION_ENGINE=windows-sapi")
