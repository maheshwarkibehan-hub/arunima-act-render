"""
Audio analysis script for Class 6 Arunima Sinha Annual Function track.
Computes exact duration, 10ms RMS energy / transient spikes / silence gaps,
and runs OpenAI Whisper with word-level timestamps for millisecond-accurate cueing.
"""

import json
import os
import sys
import numpy as np
import soundfile as sf

WAV_PATH = r"c:\Users\mahes\Desktop\Personal\clss 6\Class 6 normalised .WAV"
SCRATCH_DIR = r"C:\Users\mahes\.gemini\antigravity\brain\f248aebd-d1a4-413e-9993-2c7d1d6495a9\scratch"


def analyze_waveform(wav_path: str, out_dir: str) -> dict:
    data, sr = sf.read(wav_path, dtype="float32")
    n_samples = data.shape[0]
    channels = data.shape[1] if data.ndim > 1 else 1
    duration = n_samples / sr
    mono = data.mean(axis=1) if data.ndim > 1 else data

    hop = int(sr * 0.01)  # 10 ms resolution
    n_frames = n_samples // hop
    trimmed = mono[: n_frames * hop].reshape(n_frames, hop)
    rms = np.sqrt(np.mean(trimmed ** 2, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(rms + 1e-12)
    peak = np.max(np.abs(trimmed), axis=1)
    peak_db = 20.0 * np.log10(peak + 1e-12)

    # Find quiet segments (< -42 dBFS for >= 0.25s)
    quiet_mask = rms_db < -42.0
    quiet_regions = []
    in_q = False
    q_start = 0
    for i, q in enumerate(quiet_mask):
        if q and not in_q:
            in_q = True
            q_start = i
        elif not q and in_q:
            in_q = False
            dur = (i - q_start) * 0.01
            if dur >= 0.20:
                quiet_regions.append({
                    "start": round(q_start * 0.01, 2),
                    "end": round(i * 0.01, 2),
                    "dur": round(dur, 2),
                })
    if in_q:
        dur = (n_frames - q_start) * 0.01
        if dur >= 0.20:
            quiet_regions.append({
                "start": round(q_start * 0.01, 2),
                "end": round(n_frames * 0.01, 2),
                "dur": round(dur, 2),
            })

    # Find speech/sound onset/offset at 10ms resolution around every quiet gap
    # Also compute 1-second bucket dB profile for overview
    sec_buckets = []
    for s in range(int(np.ceil(duration))):
        i0 = s * 100
        i1 = min((s + 1) * 100, n_frames)
        if i1 > i0:
            sec_buckets.append({
                "sec": s,
                "rms_db": round(float(np.mean(rms_db[i0:i1])), 1),
                "max_db": round(float(np.max(peak_db[i0:i1])), 1),
            })

    # Save numpy envelope for fast targeted queries
    np.savez(
        os.path.join(out_dir, "envelope.npz"),
        rms_db=rms_db,
        peak_db=peak_db,
        sr=sr,
        hop=hop,
        duration=duration,
    )

    summary = {
        "sample_rate": int(sr),
        "channels": int(channels),
        "n_samples": int(n_samples),
        "duration_sec": round(float(duration), 6),
        "quiet_regions_lt_42db": quiet_regions,
    }
    with open(os.path.join(out_dir, "waveform_summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    with open(os.path.join(out_dir, "sec_profile.json"), "w", encoding="utf-8") as f:
        json.dump(sec_buckets, f, indent=2)

    print(f"WAV: {sr}Hz, {channels}ch, {duration:.6f}s, {len(quiet_regions)} quiet regions (< -42dB)")
    return summary


def run_whisper(wav_path: str, out_dir: str, model_name: str = "medium") -> None:
    import torch
    import whisper

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Loading Whisper model '{model_name}' on {device}...")
    model = whisper.load_model(model_name, device=device)
    prompt = (
        "Arunima Sinha, aloo poori, national volleyball player, pyaari si jhappi, "
        "Baawra Mann Dekhne Chala Ek Sapna, sone ki chain, phenk de isse train ke neeche, "
        "7-time national level volleyball champion, wheelchair, Olympic medal, "
        "Tu khud ki khoj mein nikal, bediyaan shastra, charitra jab pavitra hai, "
        "Mount Everest, Sau Khwahishein, kata hua pair hathiyaar, choodiya pehenne wali, "
        "Maana ki mushkil hai safar, kadam kadam milaye ja, darna tu bandeya, "
        "Dekh maa aakhir teri beti is oonchai par pahunch hi gayi."
    )
    result = model.transcribe(
        wav_path,
        language="hi",
        word_timestamps=True,
        initial_prompt=prompt,
        verbose=False,
        condition_on_previous_text=True,
    )
    out_json = os.path.join(out_dir, "whisper_transcript.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)

    # Also write readable timestamped lines
    out_txt = os.path.join(out_dir, "whisper_lines.txt")
    with open(out_txt, "w", encoding="utf-8") as f:
        for seg in result.get("segments", []):
            f.write(f"[{seg['start']:7.2f} -> {seg['end']:7.2f}] {seg['text'].strip()}\n")
            for w in seg.get("words", []):
                f.write(f"    ({w['start']:7.2f}-{w['end']:7.2f}) {w['word']}\n")
    print(f"Saved Whisper transcript ({len(result.get('segments', []))} segments) to {out_json}")


def run_targeted_whisper(out_dir: str, model_name: str = "base") -> None:
    import torch
    import whisper

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Loading Whisper model '{model_name}' on {device}...")
    model = whisper.load_model(model_name, device=device)
    clips = [
        ("clip_01_home.mp3", 0.0, True),
        ("clip_03_robbery.mp3", 128.0, True),
        ("clip_04_hospital.mp3", 248.0, True),
        ("clip_05_poetry.mp3", 290.0, False),
        ("clip_06_maa_everest.mp3", 383.0, True),
        ("clip_08_taunts.mp3", 498.0, True),
        ("clip_10_summit.mp3", 576.0, True),
    ]
    out = []
    for fn, off, wt in clips:
        r = model.transcribe(
            os.path.join(out_dir, fn),
            language="hi",
            word_timestamps=wt,
            verbose=False,
        )
        for s in r["segments"]:
            item = {
                "start": round(s["start"] + off, 2),
                "end": round(s["end"] + off, 2),
                "text": s["text"].strip(),
            }
            if wt and "words" in s:
                item["words"] = [
                    {"w": w["word"], "s": round(w["start"] + off, 2), "e": round(w["end"] + off, 2)}
                    for w in s["words"]
                ]
            out.append(item)
            print(f"[{item['start']:6.2f} -> {item['end']:6.2f}] {item['text']}", flush=True)
    with open(os.path.join(out_dir, "targeted_whisper.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(out)} segments to targeted_whisper.json")


def run_fast_whisper(out_dir: str, model_name: str = "base") -> None:
    import torch
    import whisper

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Loading Whisper model '{model_name}' on {device}...")
    model = whisper.load_model(model_name, device=device)
    clips = [
        ("clip_05_poetry.mp3", 290.0),
        ("clip_06_maa_everest.mp3", 383.0),
        ("clip_07_sau.mp3", 426.0),
        ("clip_08_taunts.mp3", 498.0),
        ("clip_09_darna.mp3", 527.0),
        ("clip_10_summit.mp3", 576.0),
    ]
    out = []
    for fn, off in clips:
        p = os.path.join(out_dir, fn)
        if not os.path.exists(p):
            continue
        r = model.transcribe(
            p,
            language="hi",
            word_timestamps=False,
            condition_on_previous_text=False,
            beam_size=1,
            best_of=1,
            temperature=0.0,
            verbose=False,
        )
        for s in r["segments"]:
            item = {
                "clip": fn,
                "start": round(s["start"] + off, 2),
                "end": round(s["end"] + off, 2),
                "text": s["text"].strip(),
            }
            out.append(item)
            print(f"[{item['start']:6.2f} -> {item['end']:6.2f}] ({fn}) {item['text']}", flush=True)
    with open(os.path.join(out_dir, "fast_whisper.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(out)} segments to fast_whisper.json")


CUES_PATH = r"c:\Users\mahes\Desktop\Personal\clss 6\timeline\cues.json"
IMAGE_SPECS_PATH = r"c:\Users\mahes\Desktop\Personal\clss 6\assets\scenes\image_specs.json"
EXPECTED_YT_CLIPS = {
    "train_scenic_01",
    "train_scenic_02",
    "volleyball_action_01",
    "train_night_01",
    "tracks_fast_01",
    "poetry_dark_01",
    "everest_reveal_01",
    "training_run_01",
    "training_climb_01",
    "everest_blizzard_01",
    "everest_ridge_01",
    "everest_summit_01",
    "indian_flag_01",
}


def validate_cues(cues_path: str = CUES_PATH) -> None:
    with open(cues_path, "r", encoding="utf-8") as f:
        cues = json.load(f)

    assert cues["fps"] == 30, f"Unexpected fps: {cues['fps']}"
    assert abs(cues["durationSec"] - 602.79) < 1e-6, f"Unexpected durationSec: {cues['durationSec']}"
    assert cues["totalFrames"] == 18084, f"Unexpected totalFrames: {cues['totalFrames']}"

    with open(IMAGE_SPECS_PATH, "r", encoding="utf-8") as f:
        specs = json.load(f)
    expected_ai = {s["id"] for s in specs["phase2_sceneStills"]}

    valid_modes = {"ai_convo", "yt_video", "kinetic_poetry", "hybrid"}
    valid_motions = {
        "push_in", "pull_out", "pan_left", "pan_right",
        "drift_up", "drift_down", "ken_burns", "dramatic_zoom", "steady",
    }
    valid_styles = {"dialogue_punch", "poetry_hero", "title_slam", "subtitle_clean"}

    scenes = cues["scenes"]
    assert len(scenes) == 10, f"Expected 10 scenes, got {len(scenes)}"
    assert abs(scenes[0]["startSec"] - 0.0) < 1e-6
    assert abs(scenes[-1]["endSec"] - cues["durationSec"]) < 1e-6

    used_ai = set()
    used_yt = set()
    total_shots = 0
    total_kt = 0

    for idx, sc in enumerate(scenes):
        assert sc["mode"] in valid_modes, f"Invalid mode in {sc['id']}: {sc['mode']}"
        if idx > 0:
            gap = sc["startSec"] - scenes[idx - 1]["endSec"]
            assert abs(gap) < 1e-6, f"Scene gap/overlap before {sc['id']}: {gap}"
        assert sc["endSec"] > sc["startSec"], f"Empty scene {sc['id']}"

        shots = sc["shots"]
        assert len(shots) > 0, f"No shots in {sc['id']}"
        assert abs(shots[0]["startSec"] - sc["startSec"]) < 1e-6, f"First shot mismatch in {sc['id']}"
        assert abs(shots[-1]["endSec"] - sc["endSec"]) < 1e-6, f"Last shot mismatch in {sc['id']}"
        for s_idx, sh in enumerate(shots):
            total_shots += 1
            if s_idx > 0:
                sgap = sh["startSec"] - shots[s_idx - 1]["endSec"]
                assert abs(sgap) < 1e-6, f"Shot gap/overlap in {sc['id']} shot {s_idx}: {sgap}"
            assert sh["endSec"] > sh["startSec"], f"Non-positive shot in {sc['id']} shot {s_idx}"
            if sh.get("cameraMotion"):
                assert sh["cameraMotion"] in valid_motions, f"Bad motion {sh['cameraMotion']}"
            if sh["assetType"] == "ai_scene":
                assert sh["assetKey"] in expected_ai, f"Unknown ai_scene: {sh['assetKey']}"
                used_ai.add(sh["assetKey"])
            elif sh["assetType"] == "yt_clip":
                assert sh["assetKey"] in EXPECTED_YT_CLIPS, f"Unknown yt_clip: {sh['assetKey']}"
                used_yt.add(sh["assetKey"])
            else:
                raise AssertionError(f"Unknown assetType: {sh['assetType']}")

        kts = sc.get("kineticTexts", [])
        for k_idx, kt in enumerate(kts):
            total_kt += 1
            assert kt["style"] in valid_styles, f"Bad style {kt['style']}"
            assert kt["startSec"] >= sc["startSec"] - 1e-6 and kt["endSec"] <= sc["endSec"] + 1e-6, (
                f"KineticText out of scene bounds in {sc['id']}: {kt}"
            )
            assert kt["endSec"] > kt["startSec"], f"Empty kineticText in {sc['id']}"
            if k_idx > 0:
                assert kt["startSec"] >= kts[k_idx - 1]["endSec"] - 1e-6, (
                    f"Overlapping kineticText in {sc['id']} idx {k_idx}"
                )

    missing_ai = sorted(expected_ai - used_ai)
    missing_yt = sorted(EXPECTED_YT_CLIPS - used_yt)
    print(
        f"VALID cues.json: {len(scenes)} scenes, {total_shots} shots, {total_kt} kineticTexts, "
        f"duration={cues['durationSec']}s ({cues['totalFrames']} frames @ {cues['fps']}fps)"
    )
    print(f"Coverage: AI scenes {len(used_ai)}/{len(expected_ai)} (missing={missing_ai}), "
          f"YT clips {len(used_yt)}/{len(EXPECTED_YT_CLIPS)} (missing={missing_yt})")
    assert not missing_ai and not missing_yt, "Missing assets in cues.json!"


if __name__ == "__main__":
    os.makedirs(SCRATCH_DIR, exist_ok=True)
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    if mode == "validate":
        validate_cues()
    elif mode in ("all", "wave"):
        analyze_waveform(WAV_PATH, SCRATCH_DIR)
    if mode == "fast":
        model_arg = sys.argv[2] if len(sys.argv) > 2 else "base"
        run_fast_whisper(SCRATCH_DIR, model_arg)
    elif mode == "targeted":
        model_arg = sys.argv[2] if len(sys.argv) > 2 else "base"
        run_targeted_whisper(SCRATCH_DIR, model_arg)
    elif mode in ("all", "whisper"):
        model_arg = sys.argv[2] if len(sys.argv) > 2 else "small"
        run_whisper(WAV_PATH, SCRATCH_DIR, model_arg)
