# Universal Cinematic Video Editing & Production Playbook (`videoedit.md`)

A **universal, genre-agnostic, model-agnostic** production manual capturing the exact **editing philosophy, visual grammar, toolchain, motion math, typography system, color presets, and QA gates** to produce broadcast-grade videos (documentaries, explainers, stage/annual-function acts, motivational films, podcasts, product launches, music videos, or short-form reels) from any audio/narration/script.

---

## 1. Core Editing Principles ("Zero AI-Slop" Standard)

1. **Audio & Rhythm Drive Every Cut**: Never place clips on arbitrary fixed timers. Map every cut, transition, camera push, mood shift, and text pop to exact millisecond timestamps (`10ms` RMS energy + silence/beat detection + Whisper alignment).
2. **Real Footage (`yt-dlp`) Over Stock Slideshows**: For real-world environments, action, travel, sports, crowds, nature, or cityscapes, fetch **real Full HD (`>=1080p`) YouTube B-roll** via `yt-dlp`. Strip source audio (`-an`) and visually verify every clip for zero channel watermarks, logos, or baked-in subtitles.
3. **Reference-Locked Film Stills for Characters & Stories**: Whenever characters, hosts, or narrative scenes appear, generate **grounded 35mm live-action film stills** (ARRI Alexa / Kodak film texture, natural skin pores, motivated lighting, zero CGI plastic glow) anchored to **Character/Style Reference Sheets** so faces, wardrobes, props, and anatomy stay 100% consistent across all scenes.
4. **Never Freeze a Frame**: Every still image gets **2.5D camera motion** (slow push-in, pull-out, lateral pan, or dramatic zoom) + **subtle handheld breathing** + **atmospheric depth particles** + **35mm grain** so nothing ever feels like a PowerPoint slideshow.
5. **One Unified Camera Look**: Real B-roll clips and AI-generated stills come from different sources. Route **every visual layer** through the same `FilmLook` pipeline (mood CSS color grade + soft-light gradient tint + radial vignette + pre-baked 35mm grain) so the entire video looks shot on one lens and film stock.
6. **Kinetic Typography With Purpose**: Reserve high-energy kinetic text for **impact dialogues, key stats, hooks, poetry/lyrics, and chapter titles**, using spring physics, adaptive word-by-word stagger, accent-color power-word highlights, and dark contrast scrims readable at both phone and auditorium distances.
7. **Granular Visual Pacing**: Never hold one static frame for 15–20 seconds. Cut between wide establishing shots, medium two-shots, over-the-shoulder angles, tight emotional close-ups, and detail inserts every `3s–10s` (or on every beat/dialogue turn); keep single B-roll shots concise (`4s–24s` max).

---

## 2. Format & Genre Adaptation Matrix

Pick target dimensions and pacing before building `timeline/cues.json`:

| Format / Use Case | Resolution & FPS | Typical Cut Pace | Primary Visual Mix |
|---|---|---|---|
| **YouTube / Stage / Cinema** | `1920×1080` (16:9), `30fps` (or `24fps`) | `4s–12s` narrative, `2s–6s` montage | `yt-dlp` 1080p B-roll + Ref-locked 35mm stills + Kinetic text |
| **Reels / Shorts / TikTok** | `1080×1920` (9:16), `30fps` or `60fps` | `1.5s–4s` fast rhythm | Vertical-cropped 1080p B-roll + Close-up stills + Word-pop captions |
| **Documentary / Explainer** | `1920×1080` / `3840×2160`, `30fps` | `4s–10s` | `yt-dlp` B-roll + Data/Title slams + Clean lower-thirds |
| **Music / Poetry / Tribute** | `1920×1080`, `30fps` | Beat-locked (`2s–8s`) | Atmospheric B-roll + Lyric/Poetry hero typography + Embers/Snow |

---

## 3. Universal Toolchain & Stack

| Layer | Tool / Package | Role |
|---|---|---|
| **Audio & Beat Analysis** | `ffmpeg`, `ffprobe`, Python (`whisper`, `numpy`, `soundfile`) | Exact master duration, `10ms` RMS/peak envelope, silence gaps, speech/lyric alignment |
| **B-Roll Extraction** | `yt-dlp`, `ffmpeg` (`libx264`) | Search & download `>=1080p` YouTube clips, trim clean sections, normalize resolution/FPS, strip audio |
| **AI Image Generation** | Built-in `image-generator` / OpenAI `codex.exe` (`image_gen` skill) / Gemini Image API | Phase 1 Character & Style Reference Sheets → Phase 2 reference-locked `16:9` or `9:16` scene stills |
| **Image Prep & QA** | Python `Pillow` (`PIL`) | Exact target-resolution RGB PNG resize (`Lanczos`), contact-sheet generation |
| **Programmatic Compositor** | **Remotion `^4.0+`** (`remotion`, `@remotion/cli`, `@remotion/google-fonts`, `@remotion/transitions`, React, TypeScript) | Frame-accurate timeline, 2.5D motion, spring kinetic typography, particles, unified film LUT |
| **Final Render & Mux** | Chrome / Edge headless + `ffmpeg` | Video-only H.264 render (`CRF 17`) + high-bitrate AAC (`320kbps`) mux with untouched master audio |
| **Automated QA** | Python `verify_video.py` + `ffprobe` | Stream/FPS/duration drift checks + multi-scene extracted keyframe inspection |

---

## 4. End-to-End 5-Stage Production Pipeline

```text
[1. Master Audio / Script] ──► analyze_audio.py (10ms RMS + Whisper) ──► timeline/cues.json
                                                                                │
       ┌────────────────────────────────────────────────────────────────────────┤
       ▼                                                                        ▼
[2. yt-dlp Full HD B-Roll]                                         [3. Reference-Locked Stills]
 • bv*[height>=1080]                                                • Phase 1: Character/Style Refs
 • ffprobe resolution check                                         • Phase 2: Shot-by-shot stills
 • trim, -an, uniform FPS/codec                                       passing Phase 1 refs as input
       │                                                                        │
       └───────────────────────────────────┬────────────────────────────────────┘
                                           ▼
                       [4. Remotion Motion & Typography Studio]
                        • SceneMotion (Ken Burns + breathing + transitions)
                        • FilmLook (mood LUT + particles + 4-tile 35mm grain)
                        • KineticDialogue (multilingual spring typography)
                        • Render video-only (CRF 17) → FFmpeg mux Master Audio
                                           │
                                           ▼
                       [5. Automated & Visual QA Gate]
                        • ffprobe duration drift <= 0.2s
                        • Inspect extracted keyframes across every act/scene
```

---

## 5. Audio-First Cueing & Timeline Schema (`timeline/cues.json`)

1. **Measure Master Audio**:
   - Probe exact duration via `ffprobe`; set `totalFrames = round(durationSec * fps)`.
   - Compute a `10ms` RMS dB envelope (`numpy` + `soundfile`) and quiet pauses (`< -42 dBFS` for `>= 0.20s`) to detect natural scene changes, dialogue turns, music drops, and SFX impacts.
   - Run Whisper on full audio or scene chunks to align every spoken line/lyric to `0.1s` accuracy.
2. **Enforce Timeline Integrity**:
   - **Zero gaps, zero overlaps**: Across `[0, durationSec]`, every `shot.endSec === nextShot.startSec`.
   - Map every `assetKey` to an explicit verified file in `assets/yt_clips/` or `assets/scenes/`.
3. **Universal Schema**:
   ```json
   {
     "fps": 30,
     "durationSec": 180.0,
     "totalFrames": 5400,
     "scenes": [
       {
         "id": "scene_01_intro",
         "startSec": 0.0,
         "endSec": 24.5,
         "mode": "ai_convo | yt_video | kinetic_poetry | hybrid",
         "mood": "warm_amber | golden_journey | night_storm | clinical_teal | ember_drama | grit_training | icy_peak | sunrise_triumph | clean_modern",
         "shots": [
           {
             "startSec": 0.0,
             "endSec": 6.2,
             "assetType": "ai_scene | yt_clip",
             "assetKey": "s01_establishing",
             "clipStartSec": 0.0,
             "cameraMotion": "push_in | pull_out | pan_left | pan_right | drift_up | drift_down | dramatic_zoom | ken_burns | steady",
             "transitionIn": "crossfade | dip_black | whip | cut"
           }
         ],
         "kineticTexts": [
           {
             "startSec": 1.0,
             "endSec": 5.5,
             "speaker": "NARRATOR",
             "primaryText": "Headline or key spoken line",
             "secondaryText": "Optional translation / context tag",
             "style": "subtitle_clean | dialogue_punch | poetry_hero | title_slam"
           }
         ]
       }
     ]
   }
   ```

---

## 6. Full HD B-Roll Standard (`yt-dlp` + `ffmpeg`)

1. **Strict `yt-dlp` Format Selector** (never accept `<1080p` unless physically unavailable, and verify):
   ```bash
   yt-dlp -f "bv*[height>=1080][ext=mp4]/bv*[height>=1080]" \
     --download-sections "*START-END" \
     -o "raw/%(id)s.%(ext)s" "https://www.youtube.com/watch?v=VIDEO_ID"
   ```
2. **Normalize Every Subclip** (strip YT audio, lock exact dimensions, FPS, pixel format, faststart):
   ```bash
   ffmpeg -y -ss <trim_start> -i <raw_mp4> -t <duration> -an \
     -vf "scale=<W>:<H>:force_original_aspect_ratio=increase,crop=<W>:<H>,fps=<FPS>,format=yuv420p" \
     -c:v libx264 -preset medium -crf 18 -movflags +faststart <out_clip.mp4>
   ```
   *(Replace `<W>:<H>` with `1920:1080` for landscape or `1080:1920` for vertical reels.)*
3. **B-Roll Quality Rules**:
   - Inspect start, middle, and end frames via image viewer: **reject clips with channel watermarks, lower-third banners, baked-in captions, talking heads, or blurry upscales**.
   - In Remotion, verify `clipTotalFrames - requestedStart >= 60` before using `startFrom`, and wrap `<OffthreadVideo>` in `<Loop durationInFrames={loopCycleFrames}>` so clips never freeze at EOF.

---

## 7. Face- & Style-Consistent AI Image Protocol

### Step 1: Lock the Photographic Style (Avoid "AI Look")
Use grounded cinema photography language instead of generic AI buzzwords:
- **Positive style tokens**: `35mm live-action cinema film still, <16:9 or 9:16>, ARRI Alexa anamorphic [28mm/35mm/50mm/85mm] lens, shallow depth of field, natural skin texture with realistic pores and zero retouching, authentic real-world sets and fabrics, subtle organic 35mm film grain, motivated natural lighting`.
- **Negative guardrails**: `no plastic CGI, no glossy AI skin, no airbrushed face, no 3D render, no oversaturated HDR, no baked-in text/labels/watermarks`.

### Step 2: Two-Phase Reference Locking
1. **Phase 1 — Reference Sheets (`assets/characters/`)**:
   - Generate side-by-side reference sheets (medium waist-up front view + 3/4 facial close-up against neutral studio lighting) for every recurring subject/character (or style/product anchor).
2. **Phase 2 — Shot-by-Shot Stills (`assets/scenes/`)**:
   - Generate a full shot list (establishing wide, two-shots, over-the-shoulder, reaction close-ups, prop inserts) and **always attach the Phase 1 reference image(s)** as image inputs.
   - Repeat explicit continuity anchors in prompts: exact clothing colors/patterns, hairstyle, lighting direction, and **left/right anatomical or prop placement**.
   - Normalize all stills to target dimensions (`1920×1080` or `1080×1920`) RGB PNG and audit via contact sheets.

### Step 3: Batch CLI Automation Note (`codex.exe` Fallback)
When using local Codex CLI (`image_generation` enabled), pipe prompts via stdin (`-`) so non-TTY shells never block, and run sequentially or at low concurrency (`1–2` workers) before copying/resizing from `$CODEX_HOME/generated_images/...` into `assets/scenes/`:
```powershell
$prompt | & "<path-to-codex.exe>" exec --json --skip-git-repo-check --dangerously-bypass-approvals-and-sandbox -C "<project_root>" -i "<ref1.png>" -
```

---

## 8. Motion Grammar (`SceneMotion.tsx`)

1. **9 Eased Camera Motions** (`Easing.bezier(0.25, 0.1, 0.25, 1)`):
   - `push_in`: scale `1.03 → 1.14`, gentle diagonal settle
   - `pull_out`: scale `1.14 → 1.03`, reveal framing
   - `pan_left` / `pan_right`: scale `1.12`, horizontal glide `±42px`
   - `drift_up` / `drift_down`: scale `1.10 → 1.14`, vertical glide `±28px`
   - `dramatic_zoom`: scale `1.03 → 1.20` (for shock/climax peaks)
   - `ken_burns`: diagonal `1.04 → 1.15`, `x: ±24px, y: ±14px`
   - `steady`: subtle `1.03 → 1.05` (behind dense hero typography)
2. **Organic Handheld Breathing** (applied continuously so stills never look frozen):
   ```ts
   const t = frame / fps;
   const breathX = Math.sin(t * 0.9) * 3.2 + Math.cos(t * 0.43) * 1.8;
   const breathY = Math.cos(t * 0.72) * 2.6 + Math.sin(t * 0.37) * 1.5;
   const breathRotate = assetType === 'ai_scene' ? Math.sin(t * 0.55) * 0.14 : 0;
   ```
3. **Scene & Shot Transitions**:
   - `crossfade`: 10–16 frames cubic ease
   - `dip_black`: up to 18 frames (mood/time shifts)
   - `whip`: 8-frame exponential slide (`110px → 0`) for high-tempo cuts
   - `cut`: 0 frames (hard audio impacts, beat drops)

---

## 9. Unified Color Grading, Particles & 35mm Grain (`FilmLook.tsx`)

Map each scene's `mood` to a cohesive visual profile (`gradeFilter` + `soft-light` gradient tint + edge `vignetteStrength` + `accentColor` + particle preset):

| Mood Archetype | CSS Filter Grade | Tint Direction (`soft-light`) | Particles |
|---|---|---|---|
| **Warm / Nostalgic** | `contrast(1.06) saturate(1.08) sepia(0.08)` | Warm golden radial | Subtle floating dust (`dust_warm`) |
| **Golden Journey / Travel** | `contrast(1.08) saturate(1.12) sepia(0.05)` | Amber-to-slate diagonal | Light dust (`dust_warm`) |
| **Dark Thriller / Storm** | `contrast(1.15) saturate(0.84) brightness(0.92)` | Deep navy-charcoal linear | Angled rain streaks (`rain_streak`) |
| **Clinical / Tension / Tech** | `contrast(1.09) saturate(0.88) brightness(0.96)` | Cool seafoam-teal radial | Calm ambient motes (`hospital_calm`) |
| **Heroic / Poetry / Fire** | `contrast(1.18) saturate(1.05) brightness(0.88)` | Amber-ember over dark charcoal | Rising glowing embers (`embers`) |
| **Grit / Sports / Workout** | `contrast(1.14) saturate(0.96)` | Sunset orange-to-navy | Dust motes (`dust_warm`) |
| **Alpine / Cold / Epic** | `contrast(1.14) saturate(0.92) brightness(0.98)` | Glacier cyan-blue linear | Wind-driven snow (`snow_blizzard`) |
| **Sunrise / Victory / Finale** | `contrast(1.10) saturate(1.14) brightness(1.02)` | Luminous gold-over-blue | Light shimmer (`snow_blizzard` / `dust_warm`) |

**Fast 35mm Film Grain Optimization**:
- Avoid per-frame SVG `<feTurbulence>` filters (they bottleneck headless Chrome rendering).
- Pre-generate **4 seamless 256×256 tileable noise PNGs** (`grain_0..3.png`) once, then cycle `Math.floor(frame / 2) % 4` at `opacity: 0.08`, `mixBlendMode: 'overlay'`, shifting `backgroundPosition` deterministically every 2 frames.

---

## 10. Broadcast Kinetic Typography (`KineticDialogue.tsx`)

### Font Stack (`@remotion/google-fonts`)
- **Multilingual / Indic / Devanagari**: `Noto Sans Devanagari` (or target script equivalent, weights `400, 600, 700, 800`)
- **Cinematic Display**: `Cinzel` (`600, 700, 800`)
- **Clean Modern Sans**: `Montserrat` (`400, 500, 600, 700, 800`)
- **Bold Impact Condensed**: `Bebas Neue` (`400`)

### Four Core Text Styles
1. **`poetry_hero` (Anthems, Hooks, Narration Peaks)**:
   - Dark radial readability scrim (`rgba(5,7,12,0.78) → 0`), expanding accent hairline (`0 → 340px`), `54px–68px` bold typography.
   - **Adaptive Stagger**: Complete word-by-word spring reveal (`{ damping: 16, stiffness: 120, mass: 0.7 }`) within the **first 42%** of cue duration (`staggerFrames = clamp(2..5)`) so the full message sits legible before exit.
   - **Power Words**: Highlight domain-specific keywords in `mood.accentColor` with subtle glow.
2. **`dialogue_punch` (Hard-Hitting Dialogue / Callouts)**:
   - Bottom-third dark gradient scrim (`360px`), spring-up speaker tag + bold statement.
3. **`title_slam` (Chapter Titles / Stats / Milestones)**:
   - Condensed/display scale pop + horizontal light-flare sweep across the frame.
4. **`subtitle_clean` (Conversational Clarity)**:
   - Translucent dark pill (`rgba(10,12,18,0.78)`), speaker label in `mood.accentColor`, crisp primary text + optional secondary translation/context line.

---

## 11. Render, Audio Mux & Automated QA Gate

1. **Render Video + Mux Untouched Audio**:
   - Render silent master via Remotion (`--codec=h264 --pixel-format=yuv420p --crf=17`, using local Chrome/Edge).
   - Mux with untouched master audio:
     ```bash
     ffmpeg -y -i _video_only.mp4 -i "<MASTER_AUDIO>" \
       -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -ar 44100 -ac 2 \
       -shortest -movflags +faststart output/<FINAL_VIDEO>.mp4
     ```
2. **Mandatory Verification Checklist (`verify_video.py`)**:
   - `ffprobe` confirms target resolution, exact FPS (`30/1`), `yuv420p` H.264, stereo audio (`44.1 kHz` or `48 kHz`), and duration within `±0.2s` of master audio.
   - Extract `15–25` keyframes across all scenes and peak text moments; inspect every frame visually for face/prop continuity, readable typography, zero YouTube watermarks, and zero frozen/black frames.

---

## 12. Universal Copy-Paste Prompt for Any Model & Any Video

> Read `videoedit.md` in full and use it as the strict production spec.
> Project goal: `<DESCRIBE_VIDEO_TOPIC_AND_GENRE>`
> Master audio / script: `<AUDIO_OR_SCRIPT_PATH>`
> Target format: `<1920x1080 16:9 @ 30fps | 1080x1920 9:16 @ 30fps>`
>
> Execute the 5-stage pipeline:
> 1. Analyze audio (`10ms` RMS + Whisper) and build `timeline/cues.json` with zero gaps/overlaps and tight pacing (`3s–10s` narrative cuts).
> 2. Fetch all real-world B-roll using `yt-dlp` (`bv*[height>=1080]`), strip audio (`-an`), normalize to target resolution/FPS, and visually verify zero watermarks/logos/baked-in text. Never use generic stock-image slideshows.
> 3. For any character, host, or story scenes, generate Phase 1 Character/Style Reference Sheets (`assets/characters/`) in grounded 35mm live-action cinema style (natural skin, zero plastic AI look), then generate shot-by-shot stills (`assets/scenes/`) passing those reference sheets to lock faces, outfits, and continuity.
> 4. Composite in **Remotion** (`SceneMotion` with eased 2.5D motion + handheld breathing, `FilmLook` unified mood LUT + particles + pre-baked 4-tile 35mm grain, and `KineticDialogue` spring typography with power-word highlights and contrast scrims).
> 5. Render at `CRF 17`, mux with untouched master audio (`AAC 320k`), and pass `ffprobe` + multi-scene keyframe visual QA before finishing.
