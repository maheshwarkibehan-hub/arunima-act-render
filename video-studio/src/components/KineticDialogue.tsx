import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { KineticTextCue } from '../types/timeline';
import { MoodProfile } from '../utils/moods';

interface KineticDialogueProps {
  cue: KineticTextCue;
  durationFrames: number;
  mood: MoodProfile;
  fonts: {
    devanagari: string;
    display: string;
    sans: string;
    condensed: string;
  };
}

const POWER_WORDS = new Set([
  'अरुणिमा',
  'बेटी',
  'मेडल',
  'सपना',
  'सोने',
  'थप्पड़',
  'खोज',
  'वजूद',
  'समय',
  'बेड़ियाँ',
  'शस्त्र',
  'पवित्र',
  'पापियों',
  'ज़िन्दगी',
  'ज़िन्दगी',
  'हथियार',
  'हथियार',
  'एवरेस्ट',
  'ऊँचे',
  'पहाड़',
  'ख्वाहिशें',
  'पैर',
  'मुश्किल',
  'सफ़र',
  'कदम',
  'डरना',
  'बंदेया',
  'ऊँचाई',
  'तिरंगा',
  'माँ',
  'वॉलीबॉल',
  'khoj',
  'shastra',
  'pavitra',
  'paapiyon',
  'zindagi',
  'hathiyaar',
  'hathiyar',
  'everest',
  'bandeya',
  'olympic',
  'national',
  'volleyball',
  'champion',
  'wheelchair',
  'maa',
  'oonchai',
  'sapna',
  'khwahishein',
  'baaki',
  'banaungi',
  'jaungi',
  'darna',
  'kadam',
  'medal',
  'india',
]);

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function isPowerWord(raw: string): boolean {
  const cleaned = raw
    .toLowerCase()
    .replace(/[.,!?;:"'“”‘’()—–\-…।]+/g, '')
    .trim();
  return POWER_WORDS.has(cleaned);
}

export const KineticDialogue: React.FC<KineticDialogueProps> = ({
  cue,
  durationFrames,
  mood,
  fonts,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const safeDur = Math.max(10, durationFrames);
  const fadeOutLen = Math.min(14, Math.floor(safeDur / 4));
  const exitOpacity = interpolate(
    frame,
    [safeDur - fadeOutLen, safeDur],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    },
  );

  const primaryIsHindi = hasDevanagari(cue.primaryText);
  const secondaryIsHindi = cue.secondaryText
    ? hasDevanagari(cue.secondaryText)
    : false;
  const words = cue.primaryText.split(/\s+/).filter(Boolean);

  // Adaptive stagger so long lines finish revealing within the first ~42% of cue duration
  const maxRevealFrames = Math.max(12, Math.floor(safeDur * 0.42));
  const staggerFrames = Math.max(
    2,
    Math.min(5, Math.floor(maxRevealFrames / Math.max(1, words.length))),
  );

  const lineAppear = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120, mass: 0.7 },
  });

  if (cue.style === 'poetry_hero') {
    const ruleWidth = interpolate(lineAppear, [0, 1], [0, 340]);
    const secondaryOpacity = interpolate(
      frame,
      [
        Math.min(16, Math.floor(safeDur * 0.26)),
        Math.min(28, Math.floor(safeDur * 0.45)),
      ],
      [0, 1],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    );

    const charLen = cue.primaryText.length;
    const fontSize = charLen > 54 ? 54 : charLen > 38 ? 60 : 68;

    return (
      <AbsoluteFill
        style={{
          opacity: exitOpacity,
          justifyContent: 'center',
          alignItems: 'center',
          padding: '290px 140px 0 140px',
          pointerEvents: 'none',
        }}
      >
        {/* Soft central dark radial scrim for auditorium readability */}
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(5, 7, 12, 0.78) 0%, rgba(5, 7, 12, 0.46) 48%, rgba(5, 7, 12, 0) 80%)',
          }}
        />

        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            maxWidth: 1500,
          }}
        >
          <div
            style={{
              width: ruleWidth,
              height: 3,
              background: `linear-gradient(90deg, transparent, ${mood.accentColor}, transparent)`,
              marginBottom: 28,
              borderRadius: 2,
              boxShadow: `0 0 18px ${mood.accentColor}88`,
            }}
          />

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '14px 20px',
              fontFamily: `${fonts.devanagari}, ${fonts.sans}, sans-serif`,
              fontSize,
              fontWeight: 800,
              lineHeight: 1.3,
              letterSpacing: primaryIsHindi ? 'normal' : '0.01em',
              textShadow:
                '0 6px 28px rgba(0,0,0,0.92), 0 2px 6px rgba(0,0,0,0.88)',
            }}
          >
            {words.map((word, idx) => {
              const s = spring({
                frame: Math.max(0, frame - idx * staggerFrames),
                fps,
                config: { damping: 14, stiffness: 150, mass: 0.75 },
              });
              const power = isPowerWord(word);
              const y = interpolate(s, [0, 1], [28, 0]);
              const scale = power
                ? interpolate(s, [0, 0.7, 1], [0.85, 1.09, 1.03])
                : interpolate(s, [0, 1], [0.92, 1.0]);

              return (
                <span
                  key={`${idx}-${word}`}
                  style={{
                    display: 'inline-block',
                    opacity: s,
                    transform: `translate3d(0, ${y}px, 0) scale(${scale})`,
                    color: power ? mood.accentColor : '#FFFFFF',
                    textShadow: power
                      ? `0 0 26px ${mood.accentColor}66, 0 6px 24px rgba(0,0,0,0.95)`
                      : '0 6px 24px rgba(0,0,0,0.95)',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>

          {cue.secondaryText ? (
            <div
              style={{
                marginTop: 26,
                opacity: secondaryOpacity,
                transform: `translateY(${interpolate(secondaryOpacity, [0, 1], [10, 0])}px)`,
                fontFamily: `${fonts.devanagari}, ${fonts.sans}, sans-serif`,
                fontSize: 28,
                fontWeight: 600,
                letterSpacing: secondaryIsHindi ? 'normal' : '0.07em',
                color: mood.secondaryAccent,
                textTransform: secondaryIsHindi ? 'none' : 'uppercase',
                textShadow: '0 3px 16px rgba(0,0,0,0.95)',
              }}
            >
              {cue.secondaryText}
            </div>
          ) : null}

          <div
            style={{
              width: ruleWidth * 0.65,
              height: 2,
              background: `linear-gradient(90deg, transparent, ${mood.accentColor}AA, transparent)`,
              marginTop: 28,
            }}
          />
        </div>
      </AbsoluteFill>
    );
  }

  if (cue.style === 'title_slam') {
    const slam = spring({
      frame,
      fps,
      config: { damping: 13, stiffness: 180, mass: 0.9 },
    });
    const scale = interpolate(slam, [0, 1], [1.22, 1.0]);
    const tracking = primaryIsHindi
      ? 0
      : interpolate(slam, [0, 1], [0.2, 0.08]);
    const flareX = interpolate(frame, [0, 26], [-600, 1920], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    const charLen = cue.primaryText.length;
    const titleSize = primaryIsHindi
      ? charLen > 40
        ? 58
        : charLen > 24
          ? 68
          : 78
      : charLen > 38
        ? 62
        : charLen > 24
          ? 74
          : 88;

    return (
      <AbsoluteFill
        style={{
          opacity: exitOpacity,
          justifyContent: 'center',
          alignItems: 'center',
          padding: '0 130px',
          pointerEvents: 'none',
        }}
      >
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(4, 6, 12, 0.74) 0%, rgba(4, 6, 12, 0.28) 62%, rgba(4, 6, 12, 0) 90%)',
          }}
        />
        <div
          style={{
            position: 'relative',
            textAlign: 'center',
            opacity: slam,
            transform: `scale(${scale})`,
            maxWidth: 1580,
          }}
        >
          <div
            style={{
              fontFamily: primaryIsHindi
                ? `${fonts.devanagari}, ${fonts.sans}, sans-serif`
                : `${fonts.display}, ${fonts.condensed}, ${fonts.devanagari}, sans-serif`,
              fontSize: titleSize,
              fontWeight: 800,
              letterSpacing: primaryIsHindi ? 'normal' : `${tracking}em`,
              color: '#FFFFFF',
              textTransform: primaryIsHindi ? 'none' : 'uppercase',
              lineHeight: primaryIsHindi ? 1.25 : 1.15,
              textShadow: `0 0 35px ${mood.accentColor}55, 0 8px 32px rgba(0,0,0,0.95)`,
            }}
          >
            {cue.primaryText}
          </div>

          {cue.secondaryText ? (
            <div
              style={{
                marginTop: 18,
                fontFamily: `${fonts.devanagari}, ${fonts.sans}, sans-serif`,
                fontSize: 30,
                fontWeight: 600,
                letterSpacing: secondaryIsHindi ? 'normal' : '0.14em',
                color: mood.accentColor,
                textTransform: secondaryIsHindi ? 'none' : 'uppercase',
                textShadow: '0 4px 18px rgba(0,0,0,0.95)',
              }}
            >
              {cue.secondaryText}
            </div>
          ) : null}

          <div
            style={{
              position: 'absolute',
              top: '48%',
              left: flareX,
              width: 380,
              height: 4,
              background: `linear-gradient(90deg, transparent, ${mood.accentColor}, #FFFFFF, transparent)`,
              filter: 'blur(3px)',
              opacity: 0.75,
            }}
          />
        </div>
      </AbsoluteFill>
    );
  }

  if (cue.style === 'dialogue_punch') {
    const barY = interpolate(lineAppear, [0, 1], [36, 0]);
    const charLen = cue.primaryText.length;
    const fontSize = charLen > 64 ? 38 : charLen > 45 ? 44 : 52;

    return (
      <AbsoluteFill
        style={{
          opacity: exitOpacity,
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingBottom: 88,
          paddingLeft: 80,
          paddingRight: 80,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 360,
            background:
              'linear-gradient(180deg, rgba(4,6,12,0) 0%, rgba(4,6,12,0.72) 48%, rgba(4,6,12,0.92) 100%)',
          }}
        />

        <div
          style={{
            position: 'relative',
            transform: `translate3d(0, ${barY}px, 0)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            maxWidth: 1680,
            padding: '22px 44px',
            borderRadius: 16,
            background: 'rgba(8, 11, 18, 0.68)',
            border: `1px solid ${mood.accentColor}4A`,
            boxShadow: `0 18px 50px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.08)`,
          }}
        >
          {cue.speaker ? (
            <div
              style={{
                fontFamily: `${fonts.sans}, sans-serif`,
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: '0.22em',
                color: mood.accentColor,
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              {cue.speaker}
            </div>
          ) : null}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '8px 14px',
              fontFamily: `${fonts.devanagari}, ${fonts.sans}, sans-serif`,
              fontSize,
              fontWeight: 800,
              lineHeight: 1.28,
            }}
          >
            {words.map((word, idx) => {
              const s = spring({
                frame: Math.max(0, frame - idx * staggerFrames),
                fps,
                config: { damping: 14, stiffness: 160, mass: 0.7 },
              });
              const power = isPowerWord(word);
              const y = interpolate(s, [0, 1], [18, 0]);
              const scale = power
                ? interpolate(s, [0, 0.75, 1], [0.88, 1.07, 1.02])
                : 1;
              return (
                <span
                  key={`${idx}-${word}`}
                  style={{
                    display: 'inline-block',
                    opacity: s,
                    transform: `translate3d(0, ${y}px, 0) scale(${scale})`,
                    color: power ? mood.accentColor : '#FFFFFF',
                    textShadow: '0 4px 16px rgba(0,0,0,0.9)',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>

          {cue.secondaryText ? (
            <div
              style={{
                marginTop: 10,
                fontFamily: `${fonts.devanagari}, ${fonts.sans}, sans-serif`,
                fontSize: 24,
                fontWeight: 500,
                color: 'rgba(240, 244, 250, 0.9)',
                letterSpacing: secondaryIsHindi ? 'normal' : '0.04em',
              }}
            >
              {cue.secondaryText}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  // subtitle_clean
  const fadeIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subY = interpolate(fadeIn, [0, 1], [10, 0]);

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(fadeIn, exitOpacity),
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 64,
        paddingLeft: 130,
        paddingRight: 130,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          transform: `translate3d(0, ${subY}px, 0)`,
          padding: '15px 34px',
          borderRadius: 12,
          background: 'rgba(6, 8, 14, 0.78)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.55)',
          textAlign: 'center',
          maxWidth: 1480,
        }}
      >
        {cue.speaker ? (
          <span
            style={{
              fontFamily: `${fonts.sans}, sans-serif`,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: mood.accentColor,
              textTransform: 'uppercase',
              marginRight: 14,
            }}
          >
            {cue.speaker}:
          </span>
        ) : null}
        <span
          style={{
            fontFamily: `${fonts.devanagari}, ${fonts.sans}, sans-serif`,
            fontSize: 36,
            fontWeight: 700,
            color: '#F8FAFC',
            lineHeight: 1.32,
            textShadow: '0 2px 10px rgba(0,0,0,0.9)',
          }}
        >
          {cue.primaryText}
        </span>
        {cue.secondaryText ? (
          <div
            style={{
              marginTop: 5,
              fontFamily: `${fonts.devanagari}, ${fonts.sans}, sans-serif`,
              fontSize: 22,
              fontWeight: 500,
              color: 'rgba(226, 232, 240, 0.88)',
            }}
          >
            {cue.secondaryText}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
