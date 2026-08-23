export const AUDIO_CHANNELS = ['music', 'ambience', 'effects'] as const;

export type AudioChannel = (typeof AUDIO_CHANNELS)[number];

export type AudioLifecycle =
  'locked' | 'starting' | 'running' | 'suspended' | 'unavailable' | 'error' | 'disposed';

export type AudioCueKind = 'place' | 'remove' | 'save' | 'warning' | 'mode-enter';

export interface AudioChannelState {
  readonly volume: number;
  readonly muted: boolean;
  readonly audible: boolean;
}

export interface VisualAudioCue {
  readonly sequence: number;
  readonly kind: AudioCueKind;
  readonly label: string;
  readonly occurredAt: number;
}

export interface AudioSnapshot {
  readonly status: AudioLifecycle;
  readonly channels: Readonly<Record<AudioChannel, AudioChannelState>>;
  readonly lastCue?: VisualAudioCue;
  readonly error?: string;
}

export type AudioStateListener = (snapshot: AudioSnapshot) => void;

export interface InitialChannelSettings {
  readonly volume?: number;
  readonly muted?: boolean;
}

export interface ParkAudioEngineOptions {
  /** Injected by tests; production defaults to the browser AudioContext constructor. */
  readonly contextFactory?: () => AudioContext | undefined;
  readonly initialMix?: Partial<Record<AudioChannel, InitialChannelSettings>>;
  readonly now?: () => number;
  readonly random?: () => number;
}

export const DEFAULT_AUDIO_MIX: Readonly<Record<AudioChannel, AudioChannelState>> = {
  music: { volume: 0.3, muted: false, audible: false },
  ambience: { volume: 0.42, muted: false, audible: false },
  effects: { volume: 0.65, muted: false, audible: false },
};
