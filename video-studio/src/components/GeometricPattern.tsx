import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { MoodProfile } from '../utils/moods';

interface GeometricPatternProps {
  variant: string;
  durationFrames: number;
  mood: MoodProfile;
}

export const GeometricPattern: React.FC<GeometricPatternProps> = ({
  variant,
  durationFrames,
  mood,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationFrames)));

  const accent = mood.accentColor || '#FFCA63';
  const secondary = mood.secondaryAccent || '#FFF1D0';

  const rings = useMemo(() => [120, 210, 310, 420, 540, 680], []);
  const latticeCols = useMemo(() => Array.from({ length: 14 }, (_, i) => i), []);
  const latticeRows = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);

  const breath = 1 + Math.sin(t * 0.7) * 0.035;
  const globalDriftX = Math.sin(t * 0.25) * 28;
  const globalDriftY = Math.cos(t * 0.21) * 18;

  if (variant === 'geo_lattice') {
    const panShift = (t * 48) % 180;
    return (
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, #19243b 0%, #0b1020 55%, #05070e 100%)',
          overflow: 'hidden',
        }}
      >
        <AbsoluteFill
          style={{
            transform: `perspective(1200px) rotateX(20deg) translate3d(${globalDriftX}px, ${globalDriftY}px, 0) scale(${1.12 * breath})`,
            transformOrigin: 'center center',
          }}
        >
          <svg width={1920} height={1080} viewBox="0 0 1920 1080">
            <defs>
              <linearGradient id="geo-gold-line" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={accent} stopOpacity="0.15" />
                <stop offset="50%" stopColor={secondary} stopOpacity="0.82" />
                <stop offset="100%" stopColor={accent} stopOpacity="0.15" />
              </linearGradient>
            </defs>
            {latticeRows.map((r) =>
              latticeCols.map((c) => {
                const cx = c * 180 - 180 + panShift;
                const cy = r * 150 - 90 + (c % 2 === 0 ? 0 : 75);
                const wave = Math.sin(t * 1.4 - (c + r) * 0.45);
                const size = 46 + wave * 12;
                const rot = t * 18 + (c - r) * 15;
                const opacity = 0.22 + (wave + 1) * 0.26;
                return (
                  <g
                    key={`${r}-${c}`}
                    transform={`translate(${cx}, ${cy}) rotate(${rot})`}
                    opacity={opacity}
                  >
                    <polygon
                      points={`0,${-size} ${size},0 0,${size} ${-size},0`}
                      fill="none"
                      stroke="url(#geo-gold-line)"
                      strokeWidth={1.8}
                    />
                    <polygon
                      points={`0,${-size * 0.55} ${size * 0.55},0 0,${size * 0.55} ${-size * 0.55},0`}
                      fill={`${accent}14`}
                      stroke={secondary}
                      strokeWidth={1}
                    />
                    <circle cx={0} cy={0} r={3.2} fill={secondary} />
                  </g>
                );
              }),
            )}
          </svg>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  if (variant === 'geo_prism') {
    const wavePaths = useMemo(() => [0, 1, 2, 3, 4, 5], []);
    return (
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #241935 0%, #111528 52%, #060810 100%)',
          overflow: 'hidden',
        }}
      >
        <svg width={1920} height={1080} viewBox="0 0 1920 1080">
          <defs>
            <radialGradient id="prism-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
              <stop offset="55%" stopColor="#4c6ef5" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#060810" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={960} cy={540} r={540 * breath} fill="url(#prism-core)" />
          {wavePaths.map((idx) => {
            const pts: string[] = [];
            for (let x = 0; x <= 1920; x += 60) {
              const y =
                540 +
                Math.sin(x * 0.0045 + t * (0.9 + idx * 0.14) + idx * 0.9) *
                  (95 + idx * 24) +
                Math.cos(x * 0.002 - t * 0.6) * 35;
              pts.push(`${x},${y.toFixed(1)}`);
            }
            return (
              <polyline
                key={idx}
                points={pts.join(' ')}
                fill="none"
                stroke={idx % 2 === 0 ? accent : secondary}
                strokeWidth={idx % 2 === 0 ? 2.2 : 1.3}
                opacity={0.28 + (idx / 6) * 0.35}
              />
            );
          })}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const sides = 6;
            const radius = 130 + i * 58 + Math.sin(t * 0.9 + i) * 14;
            const rotDeg = t * (i % 2 === 0 ? 11 : -8) + i * 18;
            const polyPts = Array.from({ length: sides }, (_, s) => {
              const a = (s / sides) * Math.PI * 2;
              return `${(Math.cos(a) * radius).toFixed(1)},${(Math.sin(a) * radius).toFixed(1)}`;
            }).join(' ');
            return (
              <g key={i} transform={`translate(${960 + globalDriftX * 0.5}, ${540 + globalDriftY * 0.5}) rotate(${rotDeg})`}>
                <polygon
                  points={polyPts}
                  fill="none"
                  stroke={i % 2 === 0 ? accent : secondary}
                  strokeWidth={i < 3 ? 2 : 1.2}
                  opacity={0.55 - i * 0.045}
                />
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>
    );
  }

  // Default: 'geo_mandala' — Golden-ratio rotating sacred geometry
  const scaleGrow = interpolate(progress, [0, 1], [0.96, 1.08]);
  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 50% 48%, #261b12 0%, #101729 52%, #05070d 100%)',
        overflow: 'hidden',
      }}
    >
      <AbsoluteFill
        style={{
          transform: `translate3d(${globalDriftX * 0.4}px, ${globalDriftY * 0.4}px, 0) scale(${scaleGrow * breath})`,
          transformOrigin: 'center center',
        }}
      >
        <svg width={1920} height={1080} viewBox="0 0 1920 1080">
          <defs>
            <radialGradient id="mandala-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
              <stop offset="50%" stopColor={accent} stopOpacity="0.12" />
              <stop offset="100%" stopColor="#05070d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={960} cy={540} r={520} fill="url(#mandala-glow)" />

          {/* Concentric dashed orbital rings */}
          {rings.map((r, idx) => (
            <circle
              key={r}
              cx={960}
              cy={540}
              r={r}
              fill="none"
              stroke={idx % 2 === 0 ? accent : secondary}
              strokeWidth={idx % 2 === 0 ? 1.8 : 1.1}
              strokeDasharray={idx % 2 === 0 ? '14 10' : '4 12'}
              opacity={0.45 - idx * 0.05}
              transform={`rotate(${(t * (idx % 2 === 0 ? 9 : -7)).toFixed(2)} 960 540)`}
            />
          ))}

          {/* Nested 8-fold & 12-fold sacred star polygons */}
          {[0, 1, 2, 3].map((layer) => {
            const count = layer % 2 === 0 ? 8 : 12;
            const rOuter = 175 + layer * 105;
            const rot = t * (layer % 2 === 0 ? 10 : -8) + layer * 15;
            return (
              <g key={layer} transform={`translate(960, 540) rotate(${rot})`}>
                {Array.from({ length: count }, (_, k) => {
                  const angle = (k / count) * 360;
                  const nodeX = Math.cos((angle * Math.PI) / 180) * rOuter;
                  const nodeY = Math.sin((angle * Math.PI) / 180) * rOuter;
                  return (
                    <g key={k}>
                      <g transform={`rotate(${angle})`}>
                        <polygon
                          points={`0,${-rOuter} ${rOuter * 0.22},${-rOuter * 0.55} 0,${-rOuter * 0.2} ${-rOuter * 0.22},${-rOuter * 0.55}`}
                          fill={`${accent}12`}
                          stroke={layer % 2 === 0 ? accent : secondary}
                          strokeWidth={1.4}
                          opacity={0.62 - layer * 0.1}
                        />
                      </g>
                      <circle
                        cx={nodeX}
                        cy={nodeY}
                        r={3.5}
                        fill={secondary}
                        opacity={0.65}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
