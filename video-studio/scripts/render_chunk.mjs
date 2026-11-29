import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [chunkArg, totalArg, bundleDirArg, outPathArg] = process.argv.slice(2);
const chunkIdx = Number.parseInt(chunkArg, 10);
const totalChunks = Number.parseInt(totalArg, 10);

if (!Number.isInteger(chunkIdx) || !Number.isInteger(totalChunks) || chunkIdx < 0 || chunkIdx >= totalChunks) {
  throw new Error(`Invalid chunk args: chunk=${chunkArg}, total=${totalArg}`);
}

const STUDIO_DIR = path.resolve(import.meta.dirname, '..');
const cues = JSON.parse(
  fs.readFileSync(path.join(STUDIO_DIR, 'src', 'generated', 'cues.json'), 'utf8'),
);
const totalFrames = cues.totalFrames || 18084;
const chunkSize = Math.ceil(totalFrames / totalChunks);
const startFrame = chunkIdx * chunkSize;
const endFrame = Math.min(totalFrames - 1, (chunkIdx + 1) * chunkSize - 1);

if (startFrame > endFrame) {
  console.log(`[render_chunk] Chunk ${chunkIdx} empty (start=${startFrame} > end=${endFrame}), skipping.`);
  process.exit(0);
}

const remotionCliJs = path.join(STUDIO_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const args = [
  remotionCliJs,
  'render',
  bundleDirArg,
  'ArunimaAct',
  outPathArg,
  `--frames=${startFrame}-${endFrame}`,
  '--codec=h264',
  '--pixel-format=yuv420p',
  '--crf=17',
  '--log=info',
];

console.log(`[render_chunk] Rendering chunk ${chunkIdx}/${totalChunks} (frames ${startFrame}-${endFrame} of ${totalFrames}) -> ${outPathArg}`);
const res = spawnSync(process.execPath, args, {
  cwd: STUDIO_DIR,
  stdio: 'inherit',
});
if (res.status !== 0) {
  process.exit(res.status ?? 1);
}
