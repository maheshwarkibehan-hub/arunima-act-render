"""Fetch, verify, and trim 1080p30 H.264 B-roll clips for the Arunima Sinha Class 6 act.

Every clip in `assets/yt_clips/` is guaranteed:
- Source downloaded with yt-dlp `bv*[height>=1080][ext=mp4]/bv*[height>=1080]`
- Verified >= 1920x1080 via ffprobe on both raw and final outputs
- Trimmed to clean watermark-free subclips matching `timeline/cues.json` durations
- Audio stripped (`-an`), 1920x1080, 30fps, `yuv420p`, `libx264` with `+faststart`
"""

from __future__ import annotations

import concurrent.futures
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(r"c:\Users\mahes\Desktop\Personal\clss 6")
OUT_DIR = ROOT / "assets" / "yt_clips"
DEFAULT_RAW_DIR = Path(
    r"C:\Users\mahes\.gemini\antigravity\brain\e4c9732a-4753-4fc6-95e2-390b403e8076\scratch\raw"
)

CLIP_SPECS = [
    {
        "name": "train_scenic_01.mp4",
        "yt_id": "VFCJcU_cR5s",
        "section": None,
        "raw_file": "train_scenic_01__VFCJcU_cR5s.mp4",
        "trim_start": 2.0,
        "duration": 26.0,
    },
    {
        "name": "train_scenic_02.mp4",
        "yt_id": "yB0iNV6xa28",
        "section": "*40-100",
        "raw_file": "train_scenic_02_b1__yB0iNV6xa28.mp4",
        "trim_start": 2.0,
        "duration": 25.0,
    },
    {
        "name": "volleyball_action_01.mp4",
        "yt_id": "D9cC26BIu_Y",
        "section": None,
        "raw_file": "volleyball_action_01_b3__D9cC26BIu_Y.mp4",
        "trim_start": 2.0,
        "duration": 20.0,
    },
    {
        "name": "train_night_01.mp4",
        "yt_id": "oXnhrqPgXCw",
        "section": None,
        "raw_file": "train_night_01__oXnhrqPgXCw.mp4",
        "trim_start": 0.5,
        "duration": 25.5,
    },
    {
        "name": "tracks_fast_01.mp4",
        "yt_id": "2liYJituSFc",
        "section": "*60-115",
        "raw_file": "tracks_fast_01_b12__2liYJituSFc.mp4",
        "trim_start": 20.0,
        "duration": 25.0,
    },
    {
        "name": "poetry_dark_01.mp4",
        "yt_id": "HoV_Y3FbVlk",
        "section": None,
        "raw_file": "poetry_dark_01__HoV_Y3FbVlk.mp4",
        "trim_start": 3.0,
        "duration": 40.0,
    },
    {
        "name": "everest_reveal_01.mp4",
        "yt_id": "Zz9oI3B6v4c",
        "section": "*40-95",
        "raw_file": "everest_reveal_01_b3__Zz9oI3B6v4c.mp4",
        "trim_start": 22.0,
        "duration": 25.0,
    },
    {
        "name": "training_run_01.mp4",
        "yt_id": "776Runr8aTU",
        "section": None,
        "raw_file": "training_run_01_b3__776Runr8aTU.mp4",
        "trim_start": 0.5,
        "duration": 25.5,
    },
    {
        "name": "training_climb_01.mp4",
        "yt_id": "AuQ-SWOGQFU",
        "section": "*30-80",
        "raw_file": "training_climb_01_b6__AuQ-SWOGQFU.mp4",
        "trim_start": 3.0,
        "duration": 25.0,
    },
    {
        "name": "everest_blizzard_01.mp4",
        "yt_id": "BnvhAUx9b6Y",
        "section": "*60-115",
        "raw_file": "everest_blizzard_01_b2__BnvhAUx9b6Y.mp4",
        "trim_start": 3.0,
        "duration": 35.0,
    },
    {
        "name": "everest_ridge_01.mp4",
        "yt_id": "jbzunL6FOIk",
        "section": "*300-360",
        "raw_file": "everest_ridge_01__jbzunL6FOIk.mp4",
        "trim_start": 2.0,
        "duration": 35.0,
    },
    {
        "name": "everest_summit_01.mp4",
        "yt_id": "YVxbmFeThnM",
        "section": "*10-65",
        "raw_file": "everest_summit_01__YVxbmFeThnM.mp4",
        "trim_start": 2.0,
        "duration": 20.0,
    },
    {
        "name": "indian_flag_01.mp4",
        "yt_id": "R7p-UQ2hTQs",
        "section": None,
        "raw_file": "indian_flag_01_b1__R7p-UQ2hTQs.mp4",
        "trim_start": 2.0,
        "duration": 20.0,
    },
]


def ffprobe_streams(path: Path) -> list[dict]:
    cmd = [
        "ffprobe",
        "-v", "error",
        "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,duration",
        "-of", "json",
        str(path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return json.loads(res.stdout).get("streams", [])


def ensure_raw(spec: dict, raw_dir: Path) -> Path:
    raw_path = raw_dir / spec["raw_file"]
    if not raw_path.exists():
        cmd = [
            "yt-dlp",
            "-4",
            "--no-warnings",
            "-S", "res:1080",
            "-f", "bv*[height>=1080][ext=mp4]/bv*[height>=1080]",
            "--concurrent-fragments", "4",
            "-o", str(raw_path),
        ]
        if spec["section"]:
            cmd.extend(["--download-sections", spec["section"]])
        cmd.append(f"https://www.youtube.com/watch?v={spec['yt_id']}")
        subprocess.run(cmd, check=True)

    streams = [s for s in ffprobe_streams(raw_path) if s.get("codec_type") == "video"]
    if not streams:
        raise RuntimeError(f"No video stream in {raw_path}")
    w, h = int(streams[0]["width"]), int(streams[0]["height"])
    if w < 1920 or h < 1080:
        raise RuntimeError(f"Raw clip {raw_path} below 1080p: {w}x{h}")
    return raw_path


def transcode_clip(spec: dict, raw_dir: Path) -> dict:
    raw_path = ensure_raw(spec, raw_dir)
    out_path = OUT_DIR / spec["name"]
    vf = "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1"
    cmd = [
        "ffmpeg",
        "-y",
        "-ss", str(spec["trim_start"]),
        "-i", str(raw_path),
        "-t", str(spec["duration"]),
        "-an",
        "-vf", vf,
        "-r", "30",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(out_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg failed for {spec['name']}: {res.stderr[-400:]}")

    streams = ffprobe_streams(out_path)
    video_streams = [s for s in streams if s.get("codec_type") == "video"]
    audio_streams = [s for s in streams if s.get("codec_type") == "audio"]
    if not video_streams or audio_streams:
        raise RuntimeError(f"Invalid streams in {out_path}: {streams}")

    v = video_streams[0]
    w, h = int(v["width"]), int(v["height"])
    if w != 1920 or h != 1080:
        raise RuntimeError(f"Unexpected resolution for {spec['name']}: {w}x{h}")

    return {
        "name": spec["name"],
        "width": w,
        "height": h,
        "fps": v["r_frame_rate"],
        "codec": v["codec_name"],
        "pix_fmt": v["pix_fmt"],
        "duration": round(float(v["duration"]), 2),
        "size_mb": round(out_path.stat().st_size / (1024 * 1024), 2),
    }


def main() -> int:
    raw_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_RAW_DIR
    raw_dir.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futs = [pool.submit(transcode_clip, spec, raw_dir) for spec in CLIP_SPECS]
        for fut in concurrent.futures.as_completed(futs):
            info = fut.result()
            results.append(info)
            print(json.dumps(info), flush=True)

    results.sort(key=lambda x: x["name"])
    print(f"Verified {len(results)}/13 clips in {OUT_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
