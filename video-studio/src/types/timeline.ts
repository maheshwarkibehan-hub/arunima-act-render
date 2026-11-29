export type SceneMode = 'ai_convo' | 'yt_video' | 'kinetic_poetry' | 'hybrid';

export type AssetType = 'ai_scene' | 'yt_clip' | 'geometric_pattern';

export type CameraMotion =
  | 'push_in'
  | 'pull_out'
  | 'pan_left'
  | 'pan_right'
  | 'drift_up'
  | 'drift_down'
  | 'ken_burns'
  | 'dramatic_zoom'
  | 'steady';

export type KineticStyle =
  | 'dialogue_punch'
  | 'poetry_hero'
  | 'title_slam'
  | 'subtitle_clean';

export interface ShotCue {
  startSec: number;
  endSec: number;
  assetType: AssetType;
  assetKey: string;
  cameraMotion?: CameraMotion | string;
  clipStartSec?: number;
  transitionIn?: 'crossfade' | 'dip_black' | 'whip' | 'cut';
}

export interface KineticTextCue {
  startSec: number;
  endSec: number;
  primaryText: string;
  secondaryText?: string;
  style: KineticStyle;
  speaker?: string;
}

export interface SceneCue {
  id: string;
  startSec: number;
  endSec: number;
  mode: SceneMode | string;
  mood: string;
  shots: ShotCue[];
  kineticTexts?: KineticTextCue[];
}

export interface TimelineCues {
  fps: number;
  durationSec: number;
  totalFrames: number;
  scenes: SceneCue[];
}
