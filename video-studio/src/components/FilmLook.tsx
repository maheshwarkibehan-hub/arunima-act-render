import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame } from 'remotion';
import { MoodProfile } from '../utils/moods';
import { AtmosphericParticles } from './AtmosphericParticles';

interface FilmLookProps {
  mood: MoodProfile;
  children: React.ReactNode;
}

export const FilmLook: React.FC<FilmLookProps> = ({ mood, children }) => {
  const frame = useCurrentFrame();
  // Cycle 4 pre-baked 35mm silver-halide grain tiles with pseudo-random offsets
  const cadence = Math.floor(frame / 2);
  const grainIdx = cadence % 4;
  const grainOffsetX = (cadence * 73) % 256;
  const grainOffsetY = (cadence * 139) % 256;

  return (
    <AbsoluteFill style={{ backgroundColor: '#050608', overflow: 'hidden' }}>
      {/* Base visual layer with unified cinema color grading */}
      <AbsoluteFill
        style={{
          filter: mood.gradeFilter,
        }}
      >
        {children}
      </AbsoluteFill>

      {/* Atmospheric depth particles */}
      <AtmosphericParticles
        preset={mood.particlePreset}
        density={mood.particleDensity}
      />

      {/* Unified mood tint cohesion */}
      <AbsoluteFill
        style={{
          background: mood.tintGradient,
          mixBlendMode: mood.tintBlendMode,
          opacity: mood.tintOpacity,
          pointerEvents: 'none',
        }}
      />

      {/* Soft cinematic edge vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 48%, rgba(4,6,10,${mood.vignetteStrength * 0.55}) 78%, rgba(2,3,6,${mood.vignetteStrength}) 100%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Subtle 35mm organic film grain */}
      <AbsoluteFill
        style={{
          opacity: 0.08,
          mixBlendMode: 'overlay',
          backgroundImage: `url("${staticFile(`grain/grain_${grainIdx}.png`)}")`,
          backgroundRepeat: 'repeat',
          backgroundPosition: `${grainOffsetX}px ${grainOffsetY}px`,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
