import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ShotCue } from '../types/timeline';
import { MoodProfile } from '../utils/moods';
import { GeometricPattern } from './GeometricPattern';

interface AssetInfo {
  path: string;
  durationFrames?: number;
}

interface SceneMotionProps {
  shot: ShotCue;
  durationFrames: number;
  mood: MoodProfile;
  assetManifest: Record<string, AssetInfo>;
  isFirstInScene: boolean;
  isLastInScene: boolean;
}

function resolveMotionRange(motionRaw: string | undefined): {
  scaleFrom: number;
  scaleTo: number;
  xFrom: number;
  xTo: number;
  yFrom: number;
  yTo: number;
} {
  const m = (motionRaw ?? 'push_in').toLowerCase();
  switch (m) {
    case 'pull_out':
      return { scaleFrom: 1.14, scaleTo: 1.03, xFrom: 0, xTo: 0, yFrom: -8, yTo: 6 };
    case 'pan_left':
      return { scaleFrom: 1.12, scaleTo: 1.12, xFrom: 42, xTo: -42, yFrom: 0, yTo: -4 };
    case 'pan_right':
      return { scaleFrom: 1.12, scaleTo: 1.12, xFrom: -42, xTo: 42, yFrom: 0, yTo: 4 };
    case 'drift_up':
      return { scaleFrom: 1.1, scaleTo: 1.14, xFrom: -10, xTo: 10, yFrom: 28, yTo: -28 };
    case 'drift_down':
      return { scaleFrom: 1.1, scaleTo: 1.13, xFrom: 10, xTo: -10, yFrom: -28, yTo: 28 };
    case 'dramatic_zoom':
      return { scaleFrom: 1.03, scaleTo: 1.2, xFrom: 0, xTo: 0, yFrom: 10, yTo: -12 };
    case 'ken_burns':
      return { scaleFrom: 1.04, scaleTo: 1.15, xFrom: -24, xTo: 24, yFrom: 14, yTo: -14 };
    case 'steady':
      return { scaleFrom: 1.03, scaleTo: 1.05, xFrom: 0, xTo: 0, yFrom: 0, yTo: 0 };
    case 'push_in':
    default:
      return { scaleFrom: 1.03, scaleTo: 1.14, xFrom: -10, xTo: 8, yFrom: 6, yTo: -8 };
  }
}

export const SceneMotion: React.FC<SceneMotionProps> = ({
  shot,
  durationFrames,
  mood,
  assetManifest,
  isFirstInScene,
  isLastInScene,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const safeDuration = Math.max(2, durationFrames);
  const progress = Math.min(1, Math.max(0, frame / safeDuration));
  const transitionType = shot.transitionIn ?? 'crossfade';

  // Transition opacity (crossfade / dip_black / whip / cut)
  const fadeInFrames =
    transitionType === 'cut'
      ? 0
      : transitionType === 'whip'
        ? 8
        : transitionType === 'dip_black'
          ? Math.min(18, Math.floor(safeDuration / 3))
          : Math.min(isFirstInScene ? 16 : 12, Math.floor(safeDuration / 3));

  const fadeOutFrames = Math.min(isLastInScene ? 16 : 10, Math.floor(safeDuration / 3));

  const fadeIn =
    fadeInFrames <= 0
      ? 1
      : interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });

  const fadeOut =
    fadeOutFrames <= 0
      ? 1
      : interpolate(
          frame,
          [safeDuration - fadeOutFrames, safeDuration],
          [1, 0],
          {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.in(Easing.cubic),
          },
        );

  const opacity = Math.min(fadeIn, fadeOut);

  const whipOffsetX =
    transitionType === 'whip'
      ? interpolate(frame, [0, 9], [110, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.exp),
        })
      : 0;

  // Smooth 2.5D Ken Burns + organic camera breathing
  const motion = resolveMotionRange(shot.cameraMotion);
  const eased = Easing.bezier(0.25, 0.1, 0.25, 1)(progress);
  const baseScale = interpolate(eased, [0, 1], [motion.scaleFrom, motion.scaleTo]);
  const baseX = interpolate(eased, [0, 1], [motion.xFrom, motion.xTo]);
  const baseY = interpolate(eased, [0, 1], [motion.yFrom, motion.yTo]);

  // Subtle multi-frequency handheld breathing so no still feels frozen
  const t = frame / fps;
  const breathX = Math.sin(t * 0.9) * 3.2 + Math.cos(t * 0.43) * 1.8;
  const breathY = Math.cos(t * 0.72) * 2.6 + Math.sin(t * 0.37) * 1.5;
  const breathRotate =
    shot.assetType === 'ai_scene' ? Math.sin(t * 0.55) * 0.14 : 0;

  // Resolve asset path from manifest or conventional path
  const normalizedKey = shot.assetKey.replace(/^\/+/, '');
  const manifestEntry = assetManifest[normalizedKey];

  const defaultRelPath =
    shot.assetType === 'ai_scene'
      ? `assets/scenes/${normalizedKey.endsWith('.png') ? normalizedKey : `${normalizedKey}.png`}`
      : `assets/yt_clips/${normalizedKey.endsWith('.mp4') ? normalizedKey : `${normalizedKey}.mp4`}`;

  const relPath = manifestEntry?.path ?? defaultRelPath;
  const hasAsset = Boolean(manifestEntry);

  // Light sweep for subtle cinema depth on AI stills
  const sweepX = interpolate(progress, [0, 1], [-40, 120]);

  // Safe video start offset & loop calculation so clips never freeze or overshoot EOF
  const clipTotalFrames = manifestEntry?.durationFrames ?? safeDuration;
  const requestedStart = Math.max(0, Math.round((shot.clipStartSec ?? 0) * fps));
  const usableStart =
    clipTotalFrames - requestedStart >= 60 ? requestedStart : 0;
  const loopCycleFrames = Math.max(30, clipTotalFrames - usableStart);

  return (
    <AbsoluteFill
      style={{
        opacity,
        backgroundColor: '#050608',
        transform: whipOffsetX !== 0 ? `translate3d(${whipOffsetX}px, 0, 0)` : undefined,
      }}
    >
      {shot.assetType === 'geometric_pattern' ? (
        <GeometricPattern
          variant={shot.assetKey}
          durationFrames={safeDuration}
          mood={mood}
        />
      ) : !hasAsset ? (
        <AbsoluteFill
          style={{
            background: 'radial-gradient(circle at 50% 45%, #192231 0%, #090c12 100%)',
            justifyContent: 'center',
            alignItems: 'center',
            color: 'rgba(255,255,255,0.45)',
            fontFamily: 'sans-serif',
            fontSize: 24,
            letterSpacing: 2,
          }}
        >
          <span>{`[${shot.assetType}: ${shot.assetKey}]`}</span>
        </AbsoluteFill>
      ) : shot.assetType === 'ai_scene' ? (
        <AbsoluteFill
          style={{
            transform: `translate3d(${baseX + breathX}px, ${baseY + breathY}px, 0) scale(${baseScale}) rotate(${breathRotate}deg)`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
        >
          <Img
            src={staticFile(relPath)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
          {/* Subtle moving anamorphic light sweep */}
          <AbsoluteFill
            style={{
              background: `linear-gradient(112deg, transparent ${sweepX - 25}%, ${mood.accentColor}14 ${sweepX}%, transparent ${sweepX + 25}%)`,
              mixBlendMode: 'screen',
              pointerEvents: 'none',
            }}
          />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            transform: `scale(${shot.cameraMotion === 'push_in' ? interpolate(eased, [0, 1], [1.0, 1.05]) : 1.01})`,
          }}
        >
          {loopCycleFrames < safeDuration ? (
            <Loop durationInFrames={loopCycleFrames}>
              <OffthreadVideo
                src={staticFile(relPath)}
                muted
                startFrom={usableStart}
                style={{
                  width: 1920,
                  height: 1080,
                  objectFit: 'cover',
                }}
              />
            </Loop>
          ) : (
            <OffthreadVideo
              src={staticFile(relPath)}
              muted
              startFrom={usableStart}
              style={{
                width: 1920,
                height: 1080,
                objectFit: 'cover',
              }}
            />
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
