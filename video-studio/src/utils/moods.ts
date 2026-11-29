export type ParticlePreset =
  | 'dust_warm'
  | 'rain_streak'
  | 'embers'
  | 'snow_blizzard'
  | 'hospital_calm';

export interface MoodProfile {
  name: string;
  /** CSS filter applied gently over the visual layer */
  gradeFilter: string;
  /** Subtle tint overlay using soft-light/screen/multiply */
  tintGradient: string;
  tintBlendMode: 'soft-light' | 'multiply' | 'screen' | 'overlay';
  tintOpacity: number;
  /** Edge vignette darkness 0..1 */
  vignetteStrength: number;
  /** Accent color for kinetic typography & glow */
  accentColor: string;
  secondaryAccent: string;
  particlePreset: ParticlePreset;
  particleDensity: number;
}

const MOOD_PRESETS: Record<string, MoodProfile> = {
  warm_home: {
    name: 'warm_home',
    gradeFilter: 'contrast(1.06) saturate(1.08) sepia(0.08)',
    tintGradient:
      'radial-gradient(circle at 30% 25%, rgba(255, 196, 118, 0.28), rgba(45, 22, 10, 0.35))',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.65,
    vignetteStrength: 0.42,
    accentColor: '#F5B041',
    secondaryAccent: '#FFE2B0',
    particlePreset: 'dust_warm',
    particleDensity: 26,
  },
  journey_golden: {
    name: 'journey_golden',
    gradeFilter: 'contrast(1.08) saturate(1.12) sepia(0.05)',
    tintGradient:
      'linear-gradient(135deg, rgba(255, 185, 95, 0.25) 0%, rgba(20, 45, 70, 0.22) 100%)',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.55,
    vignetteStrength: 0.38,
    accentColor: '#FFCA63',
    secondaryAccent: '#FFF1D0',
    particlePreset: 'dust_warm',
    particleDensity: 20,
  },
  night_storm: {
    name: 'night_storm',
    gradeFilter: 'contrast(1.15) saturate(0.84) brightness(0.92)',
    tintGradient:
      'linear-gradient(180deg, rgba(12, 34, 58, 0.45) 0%, rgba(8, 12, 24, 0.55) 100%)',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.78,
    vignetteStrength: 0.62,
    accentColor: '#E74C3C',
    secondaryAccent: '#7FB3D5',
    particlePreset: 'rain_streak',
    particleDensity: 44,
  },
  hospital_teal: {
    name: 'hospital_teal',
    gradeFilter: 'contrast(1.09) saturate(0.88) brightness(0.96)',
    tintGradient:
      'radial-gradient(circle at 50% 40%, rgba(65, 145, 165, 0.22), rgba(10, 26, 38, 0.42))',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.7,
    vignetteStrength: 0.52,
    accentColor: '#5DADE2',
    secondaryAccent: '#D6EAF8',
    particlePreset: 'hospital_calm',
    particleDensity: 18,
  },
  poetry_ember: {
    name: 'poetry_ember',
    gradeFilter: 'contrast(1.18) saturate(1.05) brightness(0.88)',
    tintGradient:
      'radial-gradient(circle at 50% 60%, rgba(235, 115, 35, 0.26), rgba(12, 8, 14, 0.6))',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.75,
    vignetteStrength: 0.64,
    accentColor: '#FF9F43',
    secondaryAccent: '#FFE8C2',
    particlePreset: 'embers',
    particleDensity: 42,
  },
  training_grit: {
    name: 'training_grit',
    gradeFilter: 'contrast(1.14) saturate(0.96)',
    tintGradient:
      'linear-gradient(160deg, rgba(240, 150, 75, 0.18) 0%, rgba(22, 42, 62, 0.35) 100%)',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.6,
    vignetteStrength: 0.46,
    accentColor: '#F39C12',
    secondaryAccent: '#FDEBD0',
    particlePreset: 'dust_warm',
    particleDensity: 24,
  },
  everest_icy: {
    name: 'everest_icy',
    gradeFilter: 'contrast(1.14) saturate(0.92) brightness(0.98)',
    tintGradient:
      'linear-gradient(180deg, rgba(135, 200, 245, 0.2) 0%, rgba(16, 36, 62, 0.38) 100%)',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.62,
    vignetteStrength: 0.48,
    accentColor: '#76D7EA',
    secondaryAccent: '#EAF7FF',
    particlePreset: 'snow_blizzard',
    particleDensity: 56,
  },
  summit_sunrise: {
    name: 'summit_sunrise',
    gradeFilter: 'contrast(1.1) saturate(1.14) brightness(1.02)',
    tintGradient:
      'radial-gradient(circle at 50% 25%, rgba(255, 210, 110, 0.32), rgba(28, 38, 65, 0.25))',
    tintBlendMode: 'soft-light',
    tintOpacity: 0.65,
    vignetteStrength: 0.36,
    accentColor: '#FFD166',
    secondaryAccent: '#FFFFFF',
    particlePreset: 'snow_blizzard',
    particleDensity: 28,
  },
};

export function resolveMoodProfile(rawMood: string | undefined, sceneId?: string): MoodProfile {
  const key = `${rawMood ?? ''} ${sceneId ?? ''}`.toLowerCase();

  if (key.includes('summit') || key.includes('triumph') || key.includes('flag') || key.includes('sunrise')) {
    return MOOD_PRESETS.summit_sunrise;
  }
  if (key.includes('everest_icy') || key.includes('everest_climb') || key.includes('blizzard') || key.includes('icy') || key.includes('snow')) {
    return MOOD_PRESETS.everest_icy;
  }
  if (key.includes('poetry') || key.includes('ember') || key.includes('fierce') || key.includes('crutches') || key.includes('dont_give_up')) {
    return MOOD_PRESETS.poetry_ember;
  }
  if (key.includes('hospital') || key.includes('doctor') || key.includes('teal')) {
    return MOOD_PRESETS.hospital_teal;
  }
  if (key.includes('night') || key.includes('robber') || key.includes('accident') || key.includes('storm') || key.includes('tragedy') || key.includes('sad')) {
    return MOOD_PRESETS.night_storm;
  }
  if (key.includes('train') || key.includes('journey') || key.includes('geometric') || key.includes('scenery') || key.includes('sapna')) {
    return MOOD_PRESETS.journey_golden;
  }
  if (key.includes('training') || key.includes('grit') || key.includes('arunima_pictures')) {
    return MOOD_PRESETS.training_grit;
  }
  if (key.includes('home') || key.includes('warm') || key.includes('amber')) {
    return MOOD_PRESETS.warm_home;
  }

  return MOOD_PRESETS.warm_home;
}
