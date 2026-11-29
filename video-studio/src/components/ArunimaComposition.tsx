import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from 'remotion';
import { TimelineCues } from '../types/timeline';
import { resolveMoodProfile } from '../utils/moods';
import { useStudioFonts } from '../utils/fonts';
import { FilmLook } from './FilmLook';
import { SceneMotion } from './SceneMotion';
import { KineticDialogue } from './KineticDialogue';

export interface AssetManifestEntry {
  path: string;
  durationFrames?: number;
}

export interface ArunimaCompositionProps {
  cues: TimelineCues;
  assetManifest: Record<string, AssetManifestEntry>;
}

const secToFrame = (sec: number, fps: number) => Math.round(sec * fps);

export const ArunimaComposition: React.FC<ArunimaCompositionProps> = ({
  cues,
  assetManifest,
}) => {
  const frame = useCurrentFrame();
  const fonts = useStudioFonts();
  const fps = cues.fps || 30;
  const totalFrames = cues.totalFrames || Math.round(cues.durationSec * fps);

  // Opening breath & closing theatrical fade-to-black
  const masterFadeIn = interpolate(frame, [0, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const masterFadeOut = interpolate(
    frame,
    [Math.max(0, totalFrames - 36), totalFrames],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    },
  );
  const masterOpacity = Math.min(masterFadeIn, masterFadeOut);

  return (
    <AbsoluteFill style={{ backgroundColor: '#040507' }}>
      <AbsoluteFill style={{ opacity: masterOpacity }}>
        {cues.scenes.map((scene) => {
          const sceneFrom = secToFrame(scene.startSec, fps);
          const sceneTo = Math.max(sceneFrom + 1, secToFrame(scene.endSec, fps));
          const sceneDuration = sceneTo - sceneFrom;
          const mood = resolveMoodProfile(scene.mood, scene.id);

          return (
            <Sequence
              key={scene.id}
              from={sceneFrom}
              durationInFrames={sceneDuration}
              name={scene.id}
            >
              {/* Visual layers + unified film grading & atmospheric particles */}
              <FilmLook mood={mood}>
                {scene.shots.map((shot, sIdx) => {
                  const shotStartAbs = secToFrame(shot.startSec, fps);
                  const shotEndAbs = Math.max(
                    shotStartAbs + 1,
                    secToFrame(shot.endSec, fps),
                  );
                  // Overlap adjacent shots slightly (6 frames) inside scene for seamless crossfades
                  const overlap = sIdx > 0 ? 6 : 0;
                  const relFrom = Math.max(0, shotStartAbs - sceneFrom - overlap);
                  const relEnd = Math.min(
                    sceneDuration,
                    shotEndAbs - sceneFrom + (sIdx < scene.shots.length - 1 ? 6 : 0),
                  );
                  const shotDuration = Math.max(2, relEnd - relFrom);

                  return (
                    <Sequence
                      key={`${scene.id}-shot-${sIdx}-${shot.assetKey}`}
                      from={relFrom}
                      durationInFrames={shotDuration}
                      name={`${shot.assetType}:${shot.assetKey}`}
                    >
                      <SceneMotion
                        shot={shot}
                        durationFrames={shotDuration}
                        mood={mood}
                        assetManifest={assetManifest}
                        isFirstInScene={sIdx === 0}
                        isLastInScene={sIdx === scene.shots.length - 1}
                      />
                    </Sequence>
                  );
                })}
              </FilmLook>

              {/* Broadcast kinetic typography rendered cleanly above grade/vignette */}
              {(scene.kineticTexts ?? []).map((kt, kIdx) => {
                const ktStartAbs = secToFrame(kt.startSec, fps);
                const ktEndAbs = Math.max(
                  ktStartAbs + 10,
                  secToFrame(kt.endSec, fps),
                );
                const relFrom = Math.max(0, ktStartAbs - sceneFrom);
                const relEnd = Math.min(sceneDuration, ktEndAbs - sceneFrom);
                const ktDuration = Math.max(10, relEnd - relFrom);

                return (
                  <Sequence
                    key={`${scene.id}-kt-${kIdx}`}
                    from={relFrom}
                    durationInFrames={ktDuration}
                    name={`kinetic:${kt.style}`}
                  >
                    <KineticDialogue
                      cue={kt}
                      durationFrames={ktDuration}
                      mood={mood}
                      fonts={fonts}
                    />
                  </Sequence>
                );
              })}
            </Sequence>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
