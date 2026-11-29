import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const STUDIO_DIR = path.resolve(import.meta.dirname, '..');
const ROOT_DIR = path.resolve(STUDIO_DIR, '..');
const TIMELINE_PATH = path.join(ROOT_DIR, 'timeline', 'cues.json');
const SCENES_DIR = path.join(ROOT_DIR, 'assets', 'scenes');
const YT_DIR = path.join(ROOT_DIR, 'assets', 'yt_clips');

const PUBLIC_SCENES_DIR = path.join(STUDIO_DIR, 'public', 'assets', 'scenes');
const PUBLIC_YT_DIR = path.join(STUDIO_DIR, 'public', 'assets', 'yt_clips');
const GEN_DIR = path.join(STUDIO_DIR, 'src', 'generated');

fs.mkdirSync(PUBLIC_SCENES_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_YT_DIR, { recursive: true });
fs.mkdirSync(GEN_DIR, { recursive: true });

function syncFileIfNeeded(src, dest) {
  if (!fs.existsSync(src)) return;
  const srcStat = fs.statSync(src);
  if (fs.existsSync(dest)) {
    const destStat = fs.statSync(dest);
    if (destStat.size === srcStat.size && Math.abs(destStat.mtimeMs - srcStat.mtimeMs) < 1000) {
      return;
    }
  }
  fs.copyFileSync(src, dest);
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8' },
  ).trim();
  const val = Number.parseFloat(out);
  return Number.isFinite(val) ? val : 0;
}

const manifest = {};
let fps = 30;

if (fs.existsSync(TIMELINE_PATH)) {
  const rawCues = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
  fps = rawCues.fps || 30;
  fs.writeFileSync(
    path.join(GEN_DIR, 'cues.json'),
    JSON.stringify(rawCues, null, 2),
    'utf8',
  );
  console.log(`[prepare_assets] Synced timeline/cues.json (${rawCues.scenes?.length ?? 0} scenes, ${rawCues.totalFrames} frames @ ${fps}fps)`);
} else {
  console.log('[prepare_assets] timeline/cues.json not found yet; keeping existing src/generated/cues.json');
}

if (fs.existsSync(SCENES_DIR)) {
  const files = fs.readdirSync(SCENES_DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  for (const file of files) {
    const src = path.join(SCENES_DIR, file);
    const dest = path.join(PUBLIC_SCENES_DIR, file);
    syncFileIfNeeded(src, dest);
    const rel = `assets/scenes/${file}`;
    const stem = path.parse(file).name;
    manifest[stem] = { path: rel };
    manifest[file] = { path: rel };
    manifest[rel] = { path: rel };
  }
  console.log(`[prepare_assets] Indexed ${files.length} AI scene images.`);
}

if (fs.existsSync(YT_DIR)) {
  const files = fs.readdirSync(YT_DIR).filter((f) => /\.mp4$/i.test(f));
  for (const file of files) {
    const src = path.join(YT_DIR, file);
    const dest = path.join(PUBLIC_YT_DIR, file);
    syncFileIfNeeded(src, dest);
    const rel = `assets/yt_clips/${file}`;
    const stem = path.parse(file).name;
    const durSec = probeDurationSec(src);
    const durationFrames = Math.max(1, Math.floor(durSec * fps));
    const entry = { path: rel, durationFrames };
    manifest[stem] = entry;
    manifest[file] = entry;
    manifest[rel] = entry;
  }
  console.log(`[prepare_assets] Indexed ${files.length} YT video clips.`);
}

fs.writeFileSync(
  path.join(GEN_DIR, 'asset_manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf8',
);

// Validate cues references if timeline exists
if (fs.existsSync(TIMELINE_PATH)) {
  const cues = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
  const missing = [];
  for (const scene of cues.scenes ?? []) {
    for (const shot of scene.shots ?? []) {
      if (shot.assetType === 'geometric_pattern') {
        continue;
      }
      const key = (shot.assetKey || '').replace(/^\/+/, '');
      if (!manifest[key]) {
        missing.push(`${scene.id}: ${shot.assetType}:${key}`);
      }
    }
  }
  if (missing.length > 0) {
    console.warn(`[prepare_assets] WARNING - ${missing.length} referenced assets missing:\n  - ${missing.join('\n  - ')}`);
    if (process.argv.includes('--strict')) {
      process.exit(1);
    }
  } else {
    console.log('[prepare_assets] All referenced assets in cues.json verified present!');
  }
}
