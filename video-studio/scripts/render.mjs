import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const STUDIO_DIR = path.resolve(import.meta.dirname, '..');
const ROOT_DIR = path.resolve(STUDIO_DIR, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'output');
const AUDIO_PATH = path.join(ROOT_DIR, 'Class 6 normalised .WAV');
const VIDEO_ONLY_PATH = path.join(OUTPUT_DIR, '_video_only.mp4');
const FINAL_MP4_PATH = path.join(OUTPUT_DIR, 'Class6_Arunima_Act_1080p.mp4');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// 1. Prepare and strictly validate all assets & timeline
console.log('[render] Step 1/4: Preparing and verifying assets...');
execFileSync('node', [path.join(STUDIO_DIR, 'scripts', 'prepare_assets.mjs'), '--strict'], {
  cwd: STUDIO_DIR,
  stdio: 'inherit',
});

// 2. Verify audio file & frame count alignment
if (!fs.existsSync(AUDIO_PATH)) {
  throw new Error(`Missing audio file: ${AUDIO_PATH}`);
}

const audioDurStr = execFileSync(
  'ffprobe',
  [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    AUDIO_PATH,
  ],
  { encoding: 'utf8' },
).trim();
const audioDurSec = Number.parseFloat(audioDurStr);
const cues = JSON.parse(
  fs.readFileSync(path.join(STUDIO_DIR, 'src', 'generated', 'cues.json'), 'utf8'),
);
const fps = cues.fps || 30;
const totalFrames = cues.totalFrames || Math.round((cues.durationSec || audioDurSec) * fps);
const videoDurSec = totalFrames / fps;
const diffSec = Math.abs(videoDurSec - audioDurSec);

console.log(
  `[render] Audio duration: ${audioDurSec.toFixed(3)}s | Video frames: ${totalFrames} @ ${fps}fps (${videoDurSec.toFixed(3)}s) | Diff: ${diffSec.toFixed(3)}s`,
);
if (diffSec > 0.3) {
  throw new Error(`Duration mismatch exceeds 0.3s (${diffSec.toFixed(3)}s)`);
}

// 3. Find browser executable
const browserCandidates = [
  process.env.REMOTION_BROWSER_EXECUTABLE,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);
const browserExe = browserCandidates.find((p) => fs.existsSync(p));
if (!browserExe) {
  throw new Error('Neither Chrome nor Edge found on standard Windows paths.');
}
console.log(`[render] Using browser executable: ${browserExe}`);

// 4. Render silent 1080p video via Remotion CLI
console.log('[render] Step 2/4: Rendering Remotion composition ArunimaAct...');
const remotionCliJs = path.join(STUDIO_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const renderArgs = [
  remotionCliJs,
  'render',
  'src/index.ts',
  'ArunimaAct',
  VIDEO_ONLY_PATH,
  `--browser-executable=${browserExe}`,
  '--codec=h264',
  '--pixel-format=yuv420p',
  '--crf=17',
  '--concurrency=8',
  '--gl=angle',
  '--log=info',
];

const remotionRes = spawnSync(process.execPath, renderArgs, {
  cwd: STUDIO_DIR,
  stdio: 'inherit',
});
if (remotionRes.status !== 0) {
  throw new Error(`Remotion render failed with exit code ${remotionRes.status}`);
}

// 5. Mux with Class 6 normalised .WAV (AAC 320kbps stereo 44.1kHz)
console.log('[render] Step 3/4: Muxing video with Class 6 normalised .WAV (AAC 320kbps)...');
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-i',
    VIDEO_ONLY_PATH,
    '-i',
    AUDIO_PATH,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '320k',
    '-ar',
    '44100',
    '-ac',
    '2',
    '-shortest',
    '-movflags',
    '+faststart',
    FINAL_MP4_PATH,
  ],
  { stdio: 'inherit' },
);

if (fs.existsSync(VIDEO_ONLY_PATH)) {
  fs.unlinkSync(VIDEO_ONLY_PATH);
}

// 6. Final ffprobe verification
console.log('[render] Step 4/4: Verifying final output MP4...');
const probe = execFileSync(
  'ffprobe',
  [
    '-v',
    'error',
    '-show_entries',
    'format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels,nb_frames',
    '-of',
    'json',
    FINAL_MP4_PATH,
  ],
  { encoding: 'utf8' },
);
console.log(probe);
