import React from 'react';
import { Composition } from 'remotion';
import {
  ArunimaComposition,
  ArunimaCompositionProps,
} from './components/ArunimaComposition';
import { TimelineCues } from './types/timeline';
import cuesJson from './generated/cues.json';
import assetManifestJson from './generated/asset_manifest.json';

const cues = cuesJson as TimelineCues;
const totalFrames =
  cues.totalFrames && cues.totalFrames > 0
    ? cues.totalFrames
    : Math.round((cues.durationSec || 602.79) * (cues.fps || 30));

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ArunimaAct"
      component={ArunimaComposition as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={totalFrames}
      fps={cues.fps || 30}
      width={1920}
      height={1080}
      defaultProps={
        {
          cues,
          assetManifest: assetManifestJson,
        } satisfies ArunimaCompositionProps
      }
    />
  );
};
