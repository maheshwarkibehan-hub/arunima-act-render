#!/usr/bin/env python3
"""Verification gate for YT clips, AI scene images, and final rendered MP4."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

ROOT = Path(r"c:\Users\mahes\Desktop\Personal\clss 6")
BRAIN_DIR = Path(
    r"C:\Users\mahes\.gemini\antigravity\brain\17f992a1-6ae1-44ad-a37b-e09ec379e2ee"
)


def run_ffprobe(path: Path) -> dict:
    """Run ffprobe and return parsed JSON stream and format metadata."""
    cmd = [
        "ffprobe",
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        str(path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return json.loads(proc.stdout)


def parse_fps(rate_str: str | None) -> float:
    """Parse an ffprobe fractional frame rate string into a float."""
    if not rate_str or rate_str == "0/0":
        return 0.0
    return float(Fraction(rate_str))


def extract_frame(video_path: Path, timestamp_sec: float, out_path: Path) -> None:
    """Extract a single frame at timestamp_sec to out_path using ffmpeg."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-ss",
        f"{max(0.0, timestamp_sec):.3f}",
        "-i",
        str(video_path),
        "-frames:v",
        "1",
        "-q:v",
        "2",
        str(out_path),
    ]
    subprocess.run(cmd, capture_output=True, text=True, check=True)


def verify_yt_clips(extract: bool = True) -> int:
    """Verify every MP4 in assets/yt_clips/ meets HD, fps, and stream rules."""
    clips_dir = ROOT / "assets" / "yt_clips"
    if not clips_dir.exists():
        print(f"FAIL: missing directory {clips_dir}")
        return 1

    clips = sorted(clips_dir.glob("*.mp4"))
    if not clips:
        print(f"FAIL: no .mp4 files found in {clips_dir}")
        return 1

    failures = []
    frames_dir = BRAIN_DIR / "yt_frames"

    for clip in clips:
        try:
            meta = run_ffprobe(clip)
        except subprocess.CalledProcessError as exc:
            failures.append(f"{clip.name}: ffprobe failed ({exc})")
            continue

        streams = meta.get("streams", [])
        v_streams = [s for s in streams if s.get("codec_type") == "video"]
        a_streams = [s for s in streams if s.get("codec_type") == "audio"]
        duration = float(meta.get("format", {}).get("duration") or 0.0)

        if not v_streams:
            failures.append(f"{clip.name}: no video stream")
            continue

        vs = v_streams[0]
        width = int(vs.get("width") or 0)
        height = int(vs.get("height") or 0)
        fps = parse_fps(vs.get("avg_frame_rate") or vs.get("r_frame_rate"))
        pix_fmt = vs.get("pix_fmt", "")
        codec = vs.get("codec_name", "")

        issues = []
        if width < 1920:
            issues.append(f"width={width} < 1920")
        if height < 1080:
            issues.append(f"height={height} < 1080")
        if fps < 24.0:
            issues.append(f"fps={fps:.2f} < 24")
        if duration <= 0.5:
            issues.append(f"duration={duration:.2f}s too short")
        if a_streams:
            issues.append(f"unexpected audio stream count={len(a_streams)} (should be -an)")

        status = "PASS" if not issues else "FAIL"
        print(
            f"[{status}] {clip.name}: {width}x{height} @ {fps:.2f}fps "
            f"{codec}/{pix_fmt} dur={duration:.2f}s audio_streams={len(a_streams)}"
        )
        if issues:
            failures.append(f"{clip.name}: {', '.join(issues)}")

        if extract and duration > 0.5:
            for frac, tag in ((0.2, "20pct"), (0.5, "50pct"), (0.8, "80pct")):
                out_img = frames_dir / f"{clip.stem}_{tag}.jpg"
                extract_frame(clip, duration * frac, out_img)

    if failures:
        print("\nYT CLIPS FAILURES:")
        for item in failures:
            print(f"  - {item}")
        return 1
    print(f"\nALL {len(clips)} YT CLIPS PASSED ffprobe checks.")
    if extract:
        print(f"Sample frames written to: {frames_dir}")
    return 0


def verify_scenes() -> int:
    """List and probe generated character and scene images."""
    targets = [ROOT / "assets" / "characters", ROOT / "assets" / "scenes"]
    image_exts = {".png", ".jpg", ".jpeg", ".webp"}
    found = 0
    failures = []

    for folder in targets:
        if not folder.exists():
            failures.append(f"missing directory: {folder}")
            continue
        imgs = sorted(p for p in folder.rglob("*") if p.suffix.lower() in image_exts)
        print(f"Directory {folder}: {len(imgs)} images")
        for img in imgs:
            found += 1
            try:
                meta = run_ffprobe(img)
                vs = next(
                    (s for s in meta.get("streams", []) if s.get("codec_type") == "video"),
                    None,
                )
                if not vs:
                    failures.append(f"{img}: unreadable image stream")
                    continue
                w = int(vs.get("width") or 0)
                h = int(vs.get("height") or 0)
                print(f"  - {img.relative_to(ROOT)}: {w}x{h} ({img.stat().st_size} bytes)")
                if w < 512 or h < 512:
                    failures.append(f"{img.name}: low resolution {w}x{h}")
            except subprocess.CalledProcessError as exc:
                failures.append(f"{img.name}: ffprobe error ({exc})")

    if found == 0 or failures:
        for f in failures:
            print(f"FAIL: {f}")
        return 1
    print(f"\nALL {found} character/scene images probed cleanly.")
    return 0


def build_keyframe_plan(cues_path: Path, duration: float) -> list[tuple[float, str]]:
    """Build 12+ timestamps covering all 10 scenes and kinetic typography peaks."""
    plan: list[tuple[float, str]] = []
    if cues_path.exists():
        cues = json.loads(cues_path.read_text(encoding="utf-8"))
        scenes = cues.get("scenes", [])
        for idx, scene in enumerate(scenes, start=1):
            s_start = float(scene.get("startSec", 0.0))
            s_end = float(scene.get("endSec", s_start + 1.0))
            s_id = scene.get("id", f"scene_{idx:02d}")
            mid = min(duration - 0.5, (s_start + s_end) / 2.0)
            plan.append((max(0.2, mid), f"{s_id}_mid"))

            kinetics = scene.get("kineticTexts", [])
            for k_idx, k in enumerate(kinetics):
                style = k.get("style", "")
                if style in {"poetry_hero", "title_slam", "dialogue_punch"} or k_idx == 0:
                    ks = float(k.get("startSec", mid))
                    ke = float(k.get("endSec", ks + 1.0))
                    k_mid = min(duration - 0.5, ks + (ke - ks) * 0.45)
                    label = f"{s_id}_kinetic_{k_idx}"
                    plan.append((max(0.2, k_mid), label))
                    break

    if len(plan) < 12:
        step = duration / 13.0
        for i in range(1, 13):
            plan.append((round(step * i, 2), f"sample_{i:02d}"))

    # Deduplicate close timestamps while preserving at least 12 distinct frames
    deduped: list[tuple[float, str]] = []
    for ts, label in sorted(plan, key=lambda x: x[0]):
        if not deduped or abs(ts - deduped[-1][0]) >= 1.5 or len(deduped) < 12:
            deduped.append((ts, label))
    return deduped


def verify_final(extract: bool = True) -> int:
    """Verify output/Class6_Arunima_Act_1080p.mp4 specs and extract 12+ keyframes."""
    mp4 = ROOT / "output" / "Class6_Arunima_Act_1080p.mp4"
    if not mp4.exists():
        print(f"FAIL: missing output file {mp4}")
        return 1

    meta = run_ffprobe(mp4)
    fmt = meta.get("format", {})
    streams = meta.get("streams", [])
    v_streams = [s for s in streams if s.get("codec_type") == "video"]
    a_streams = [s for s in streams if s.get("codec_type") == "audio"]

    failures = []
    duration = float(fmt.get("duration") or 0.0)
    expected_dur = 602.79

    if not v_streams:
        failures.append("No video stream found")
    else:
        vs = v_streams[0]
        w = int(vs.get("width") or 0)
        h = int(vs.get("height") or 0)
        fps = parse_fps(vs.get("avg_frame_rate") or vs.get("r_frame_rate"))
        nb_frames = vs.get("nb_frames")
        codec = vs.get("codec_name")
        pix_fmt = vs.get("pix_fmt")
        print(
            f"VIDEO: {w}x{h} @ {fps:.3f}fps codec={codec} pix_fmt={pix_fmt} "
            f"frames={nb_frames} dur={duration:.3f}s"
        )
        if w != 1920 or h != 1080:
            failures.append(f"Expected 1920x1080, got {w}x{h}")
        if abs(fps - 30.0) > 0.05:
            failures.append(f"Expected 30fps, got {fps:.3f}fps")
        if abs(duration - expected_dur) > 0.2:
            failures.append(f"Expected duration {expected_dur}±0.2s, got {duration:.3f}s")

    if not a_streams:
        failures.append("No audio stream found")
    else:
        aus = a_streams[0]
        sr = int(aus.get("sample_rate") or 0)
        ch = int(aus.get("channels") or 0)
        acodec = aus.get("codec_name")
        abps = aus.get("bit_rate")
        adur = float(aus.get("duration") or duration)
        print(
            f"AUDIO: codec={acodec} sample_rate={sr}Hz channels={ch} "
            f"bitrate={abps} dur={adur:.3f}s"
        )
        if sr != 44100:
            failures.append(f"Expected 44100Hz audio, got {sr}Hz")
        if ch != 2:
            failures.append(f"Expected stereo (2ch) audio, got {ch}ch")

    if extract and duration > 1.0:
        frames_dir = BRAIN_DIR / "final_keyframes"
        plan = build_keyframe_plan(ROOT / "timeline" / "cues.json", duration)
        print(f"\nExtracting {len(plan)} keyframes to {frames_dir}:")
        for idx, (ts, label) in enumerate(plan, start=1):
            safe_label = "".join(c if c.isalnum() or c in "-_" else "_" for c in label)
            out_img = frames_dir / f"{idx:02d}_{ts:06.2f}s_{safe_label}.jpg"
            extract_frame(mp4, ts, out_img)
            print(f"  {out_img} | t={ts:.2f}s ({label})")

    if failures:
        print("\nFINAL VIDEO FAILURES:")
        for item in failures:
            print(f"  - {item}")
        return 1

    print("\nFINAL MP4 FFPROBE CHECKS PASSED.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify Arunima video assets & output")
    parser.add_argument(
        "target",
        choices=["yt", "scenes", "final", "all"],
        help="Which verification suite to run",
    )
    parser.add_argument(
        "--no-extract",
        action="store_true",
        help="Skip frame extraction",
    )
    args = parser.parse_args()

    extract = not args.no_extract
    rc = 0
    if args.target in {"yt", "all"}:
        rc |= verify_yt_clips(extract=extract)
    if args.target in {"scenes", "all"}:
        rc |= verify_scenes()
    if args.target in {"final", "all"}:
        rc |= verify_final(extract=extract)
    return rc


if __name__ == "__main__":
    sys.exit(main())
