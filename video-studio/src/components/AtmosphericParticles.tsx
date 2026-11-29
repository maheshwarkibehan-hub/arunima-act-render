import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { ParticlePreset } from '../utils/moods';

interface ParticleSeed {
  id: number;
  x0: number;
  y0: number;
  size: number;
  speedX: number;
  speedY: number;
  phase: number;
  opacity: number;
  soft: boolean;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface AtmosphericParticlesProps {
  preset: ParticlePreset;
  density: number;
}

export const AtmosphericParticles: React.FC<AtmosphericParticlesProps> = ({
  preset,
  density,
}) => {
  const frame = useCurrentFrame();

  const particles = useMemo<ParticleSeed[]>(() => {
    const list: ParticleSeed[] = [];
    for (let i = 0; i < density; i++) {
      const r1 = seededRandom(i * 7 + 1);
      const r2 = seededRandom(i * 11 + 2);
      const r3 = seededRandom(i * 13 + 3);
      const r4 = seededRandom(i * 17 + 4);
      const r5 = seededRandom(i * 19 + 5);

      if (preset === 'rain_streak') {
        list.push({
          id: i,
          x0: r1 * 1920,
          y0: r2 * 1080,
          size: 16 + r3 * 36,
          speedX: -6 - r4 * 4,
          speedY: 22 + r5 * 14,
          phase: r3 * 6.28,
          opacity: 0.16 + r4 * 0.25,
          soft: false,
        });
      } else if (preset === 'snow_blizzard') {
        list.push({
          id: i,
          x0: r1 * 1920,
          y0: r2 * 1080,
          size: 2.5 + r3 * 5.5,
          speedX: -3.2 - r4 * 4.5,
          speedY: 1.8 + r5 * 3.2,
          phase: r3 * 6.28,
          opacity: 0.22 + r4 * 0.45,
          soft: r3 > 0.65,
        });
      } else if (preset === 'embers') {
        list.push({
          id: i,
          x0: r1 * 1920,
          y0: r2 * 1080,
          size: 2 + r3 * 4.5,
          speedX: (r4 - 0.5) * 1.6,
          speedY: -(1.2 + r5 * 2.4),
          phase: r3 * 6.28,
          opacity: 0.3 + r4 * 0.5,
          soft: r5 > 0.6,
        });
      } else {
        list.push({
          id: i,
          x0: r1 * 1920,
          y0: r2 * 1080,
          size: 2.5 + r3 * 4.5,
          speedX: (r4 - 0.5) * 0.6,
          speedY: -(0.25 + r5 * 0.55),
          phase: r3 * 6.28,
          opacity: preset === 'hospital_calm' ? 0.12 + r4 * 0.14 : 0.18 + r4 * 0.28,
          soft: true,
        });
      }
    }
    return list;
  }, [preset, density]);

  const wrap = (val: number, max: number) => ((val % max) + max) % max;

  const baseColor =
    preset === 'embers'
      ? '#FF9E2C'
      : preset === 'snow_blizzard'
        ? '#F4FAFF'
        : preset === 'hospital_calm'
          ? '#BCE7F5'
          : '#FFE1A8';

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        <defs>
          <radialGradient id={`soft-${preset}-a`}>
            <stop offset="0%" stopColor={baseColor} stopOpacity="1" />
            <stop offset="55%" stopColor={baseColor} stopOpacity="0.45" />
            <stop offset="100%" stopColor={baseColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`soft-${preset}-b`}>
            <stop offset="0%" stopColor="#FFD166" stopOpacity="1" />
            <stop offset="55%" stopColor="#FFD166" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFD166" stopOpacity="0" />
          </radialGradient>
        </defs>
        {particles.map((p) => {
          const sway = Math.sin(frame * 0.03 + p.phase) * 14;
          const x = wrap(p.x0 + frame * p.speedX + sway, 1960) - 20;
          const y = wrap(p.y0 + frame * p.speedY, 1120) - 20;
          const twinkle = 0.65 + 0.35 * Math.sin(frame * 0.08 + p.phase * 2);

          if (preset === 'rain_streak') {
            return (
              <line
                key={p.id}
                x1={x}
                y1={y}
                x2={x - p.size * 0.25}
                y2={y + p.size}
                stroke="rgba(185, 215, 245, 0.7)"
                strokeWidth={1.3}
                opacity={p.opacity}
              />
            );
          }

          const fill = p.soft
            ? preset === 'embers' && p.id % 2 === 1
              ? `url(#soft-${preset}-b)`
              : `url(#soft-${preset}-a)`
            : preset === 'embers' && p.id % 2 === 1
              ? '#FFD166'
              : baseColor;

          return (
            <circle
              key={p.id}
              cx={x}
              cy={y}
              r={p.soft ? p.size * 1.6 : p.size}
              fill={fill}
              opacity={p.opacity * twinkle}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
