import { TOTAL_FRAMES } from './shotlist';

export type SoundCue = {
  asset: string;
  description: string;
  frame: number;
  volume: number;
};

// No audio ships with this template (see README) — drop a bed into
// public/audio/music/ and point MUSIC_ASSET at it. SOUND_DESIGN_CUES is where
// you'd add frame-accurate SFX cues (typing keys, clicks, whooshes); it's kept
// empty here since there's no bundled SFX library.
export const MUSIC_ASSET = 'bed.wav';
export const MUSIC_VOLUME = 0.4;
export const AUDIO_SAMPLE_RATE = 48000;
export const MUSIC_FADE_FRAMES = 30;

export const SOUND_DESIGN_CUES: SoundCue[] = [];

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export const musicVolumeAtFrame = (frame = 0) => {
  const fadeStart = TOTAL_FRAMES - MUSIC_FADE_FRAMES;
  if (frame < fadeStart) return MUSIC_VOLUME;

  const progress = clamp((frame - fadeStart) / MUSIC_FADE_FRAMES);
  return MUSIC_VOLUME * (1 - progress);
};

export const sfxPath = (asset: string) => `/audio/sfx/${asset}`;
export const musicPath = () => `/audio/music/${MUSIC_ASSET}`;
