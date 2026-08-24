export interface Track {
  id: string;
  title: string;
  artist: string;
  genre: string;
  bpm: number;
  key: string;
  duration: number; // in seconds
  audioUrl?: string; // or synthesized
  videoUrl?: string; // or canvas procedural visual
  visualPreset: 'cyberpunk' | 'dubstep_tunnel' | 'sunset_groove' | 'acid_techno' | 'hiphop_retro' | 'nebula_rave' | 'custom';
  coverGradient: string;
  waveformData?: number[];
  color: string;
}

export type VideoTransitionMode = 
  | 'crossfade'
  | 'wipe_left'
  | 'wipe_right'
  | 'iris_circle'
  | 'glitch_rgb'
  | 'luma_add'
  | 'kaleidoscope'
  | 'strobe_blend'
  | 'pip_deck_a'
  | 'pip_deck_b'
  | 'split_vertical'
  | 'split_horizontal';

export interface VideoFXState {
  strobe: boolean;
  invert: boolean;
  glitch: boolean;
  kaleidoscope: boolean;
  scanlines: boolean;
  rgbSplit: number; // 0 to 1
  mirror: boolean;
  solarize: boolean;
  audioReactive: boolean;
}

export interface DeckState {
  id: 'A' | 'B';
  track: Track | null;
  isPlaying: boolean;
  isPaused: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number; // 1.0 = normal
  pitchOffset: number; // in % (-16% to +16%)
  pitchRange: 8 | 16 | 50;
  keyLock: boolean;
  bpm: number;
  syncActive: boolean;
  isScratching: boolean;
  slipMode: boolean;
  slipPosition: number;
  
  // EQ (-26dB to +6dB) - normalized 0 to 1 (0.5 = 0dB)
  eqHigh: number;
  eqMid: number;
  eqLow: number;
  
  // Filter (-1 to +1, 0 is neutral)
  filter: number;
  gain: number; // 0 to 1.5
  volume: number; // 0 to 1
  
  // FX
  echoActive: boolean;
  echoFeedback: number;
  flangerActive: boolean;
  reverbActive: boolean;
  bitcrushActive: boolean;
  rollActive: number | null; // loop division e.g. 0.25, 0.5
  
  // Loops & Cues
  cues: Array<{ id: number; time: number; label: string; color: string }>;
  activeCue: number | null;
  loopActive: boolean;
  loopStart: number;
  loopEnd: number;
  loopLengthBeats: number; // 1/4, 1/2, 1, 2, 4, 8, 16
  
  // Audio VU Level
  vuLevel: number;
}

export type PadMode = 'cues' | 'loops' | 'sampler' | 'fx';

export interface SamplerSound {
  id: string;
  name: string;
  type: 'synth' | 'vocal' | 'drum' | 'fx';
  color: string;
  key: string;
}

export type MobileTab = 'dual' | 'deckA' | 'deckB' | 'mixer' | 'video' | 'pads';
