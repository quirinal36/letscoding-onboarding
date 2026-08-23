import {
  AUDIO_CHANNELS,
  DEFAULT_AUDIO_MIX,
  type AudioChannel,
  type AudioCueKind,
  type AudioLifecycle,
  type AudioSnapshot,
  type AudioStateListener,
  type ParkAudioEngineOptions,
  type VisualAudioCue,
} from './types';

interface MutableChannelSettings {
  volume: number;
  muted: boolean;
}

interface EffectTone {
  readonly frequency: number;
  readonly offset: number;
  readonly duration: number;
  readonly wave: OscillatorType;
}

const CUE_LABELS: Readonly<Record<AudioCueKind, string>> = {
  place: '모듈 배치 완료',
  remove: '모듈 삭제 완료',
  save: '저장 완료',
  warning: '확인이 필요합니다',
  'mode-enter': '체험 모드 시작',
};

const EFFECT_TONES: Readonly<Record<AudioCueKind, readonly EffectTone[]>> = {
  place: [
    { frequency: 330, offset: 0, duration: 0.1, wave: 'triangle' },
    { frequency: 440, offset: 0.055, duration: 0.11, wave: 'sine' },
  ],
  remove: [
    { frequency: 294, offset: 0, duration: 0.1, wave: 'triangle' },
    { frequency: 220, offset: 0.05, duration: 0.12, wave: 'sine' },
  ],
  save: [
    { frequency: 392, offset: 0, duration: 0.11, wave: 'sine' },
    { frequency: 523, offset: 0.075, duration: 0.12, wave: 'sine' },
    { frequency: 659, offset: 0.15, duration: 0.15, wave: 'triangle' },
  ],
  warning: [
    { frequency: 196, offset: 0, duration: 0.16, wave: 'triangle' },
    { frequency: 185, offset: 0.12, duration: 0.18, wave: 'triangle' },
  ],
  'mode-enter': [
    { frequency: 262, offset: 0, duration: 0.16, wave: 'sine' },
    { frequency: 392, offset: 0.1, duration: 0.22, wave: 'triangle' },
  ],
};

function browserAudioContext(): AudioContext | undefined {
  const audioGlobal = globalThis as typeof globalThis & {
    readonly webkitAudioContext?: typeof AudioContext;
  };
  const Constructor = audioGlobal.AudioContext ?? audioGlobal.webkitAudioContext;
  return Constructor ? new Constructor() : undefined;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Audio could not be started';
}

function normaliseVolume(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError('Audio volume must be a finite number');
  return Math.min(1, Math.max(0, value));
}

/**
 * Asset-free Web Audio engine for the park editor.
 *
 * Constructing the engine has no browser side effects. Call `startFromUserGesture`
 * synchronously from a click or keyboard handler so browser autoplay policy can be met.
 */
export class ParkAudioEngine {
  private readonly contextFactory: () => AudioContext | undefined;
  private readonly now: () => number;
  private readonly random: () => number;
  private readonly listeners = new Set<AudioStateListener>();
  private readonly sources = new Set<AudioScheduledSourceNode>();
  private readonly channelGains: Partial<Record<AudioChannel, GainNode>> = {};
  private readonly mix: Record<AudioChannel, MutableChannelSettings>;
  private context: AudioContext | undefined;
  private masterGain: GainNode | undefined;
  private status: AudioLifecycle = 'locked';
  private lastCue: VisualAudioCue | undefined;
  private currentError: string | undefined;
  private cueSequence = 0;
  private graphReady = false;
  private startPromise: Promise<boolean> | undefined;

  public constructor(options: ParkAudioEngineOptions = {}) {
    this.contextFactory = options.contextFactory ?? browserAudioContext;
    this.now = options.now ?? (() => Date.now());
    this.random = options.random ?? Math.random;
    this.mix = {
      music: this.initialChannel('music', options),
      ambience: this.initialChannel('ambience', options),
      effects: this.initialChannel('effects', options),
    };
  }

  private initialChannel(
    channel: AudioChannel,
    options: ParkAudioEngineOptions,
  ): MutableChannelSettings {
    const supplied = options.initialMix?.[channel];
    return {
      volume: normaliseVolume(supplied?.volume ?? DEFAULT_AUDIO_MIX[channel].volume),
      muted: supplied?.muted ?? DEFAULT_AUDIO_MIX[channel].muted,
    };
  }

  public getSnapshot(): AudioSnapshot {
    const running = this.status === 'running';
    const channels = {
      music: this.channelSnapshot('music', running),
      ambience: this.channelSnapshot('ambience', running),
      effects: this.channelSnapshot('effects', running),
    };
    return {
      status: this.status,
      channels,
      ...(this.lastCue ? { lastCue: this.lastCue } : {}),
      ...(this.currentError ? { error: this.currentError } : {}),
    };
  }

  private channelSnapshot(channel: AudioChannel, running: boolean) {
    const settings = this.mix[channel];
    return {
      volume: settings.volume,
      muted: settings.muted,
      audible: running && !settings.muted && settings.volume > 0,
    };
  }

  /** Returns an unsubscribe function. Observer failures are isolated from audio. */
  public subscribe(listener: AudioStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private publish(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch {
        // Visual feedback observers must not interrupt audio or other observers.
      }
    }
  }

  private transition(status: AudioLifecycle, error?: string): void {
    if (this.status === status && this.currentError === error) return;
    this.status = status;
    this.currentError = error;
    this.publish();
  }

  /**
   * Creates/resumes Web Audio. The caller must invoke this directly from a user gesture.
   * Returns false when Web Audio is unavailable, remains suspended, or fails to start.
   */
  public startFromUserGesture(): Promise<boolean> {
    if (this.status === 'disposed') return Promise.resolve(false);
    if (this.status === 'running') return Promise.resolve(true);
    if (this.startPromise) return this.startPromise;

    const pending = this.startInternal();
    this.startPromise = pending;
    void pending.finally(() => {
      if (this.startPromise === pending) this.startPromise = undefined;
    });
    return pending;
  }

  private async startInternal(): Promise<boolean> {
    this.transition('starting');
    try {
      if (!this.context) {
        this.context = this.contextFactory();
        if (!this.context) {
          this.transition('unavailable', 'Web Audio API is not available in this browser');
          return false;
        }
        this.context.addEventListener('statechange', this.handleContextState);
      }

      if (!this.graphReady) this.setupGraph(this.context);

      // Calling resume before the first await keeps it inside the browser gesture task.
      const resume = this.context.state === 'suspended' ? this.context.resume() : Promise.resolve();
      await resume;
      if (this.status === 'disposed') return false;
      this.syncContextState();
      return this.status === 'running';
    } catch (error) {
      if (this.status === 'disposed') return false;
      this.transition('error', errorMessage(error));
      return false;
    }
  }

  private readonly handleContextState = (): void => {
    if (this.status !== 'disposed') this.syncContextState();
  };

  private syncContextState(): void {
    const state = this.context?.state as string | undefined;
    if (state === 'running') {
      this.transition('running');
    } else if (state === 'suspended' || state === 'interrupted') {
      this.transition('suspended');
    } else if (state === 'closed') {
      this.transition('unavailable', 'The audio context was closed');
    }
  }

  private setupGraph(context: AudioContext): void {
    const master = context.createGain();
    master.gain.setValueAtTime(0.82, context.currentTime);
    master.connect(context.destination);
    this.masterGain = master;

    for (const channel of AUDIO_CHANNELS) {
      const gain = context.createGain();
      gain.gain.setValueAtTime(this.outputVolume(channel), context.currentTime);
      gain.connect(master);
      this.channelGains[channel] = gain;
    }

    this.createMusicLoop(context, this.channelGains.music);
    this.createAmbienceLoop(context, this.channelGains.ambience);
    this.graphReady = true;
  }

  private createMusicLoop(context: AudioContext, destination: GainNode | undefined): void {
    if (!destination) return;
    const seconds = 8;
    const frameCount = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const data = buffer.getChannelData(0);
    const notes = [261.63, 329.63, 392, 523.25, 440, 329.63, 293.66, 392];

    for (let index = 0; index < data.length; index += 1) {
      const time = index / context.sampleRate;
      const noteIndex = Math.floor(time) % notes.length;
      const localTime = time - Math.floor(time);
      const frequency = notes[noteIndex] ?? 261.63;
      const attack = Math.min(1, localTime / 0.035);
      const release = Math.min(1, (1 - localTime) / 0.22);
      const envelope = Math.max(0, attack * release * (0.72 + 0.28 * Math.exp(-2.4 * localTime)));
      const fundamental = Math.sin(2 * Math.PI * frequency * localTime);
      const overtone = Math.sin(4 * Math.PI * frequency * localTime) * 0.16;
      data[index] = (fundamental + overtone) * envelope * 0.075;
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(destination);
    source.start();
    this.sources.add(source);
  }

  private createAmbienceLoop(context: AudioContext, destination: GainNode | undefined): void {
    if (!destination) return;
    const seconds = 4;
    const frameCount = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const data = buffer.getChannelData(0);
    let smoothNoise = 0;

    for (let index = 0; index < data.length; index += 1) {
      const time = index / context.sampleRate;
      const whiteNoise = this.random() * 2 - 1;
      smoothNoise += (whiteNoise - smoothNoise) * 0.012;
      const breeze = 0.62 + Math.sin((2 * Math.PI * time) / seconds) * 0.18;
      data[index] = smoothNoise * breeze * 0.11;
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(destination);
    source.start();
    this.sources.add(source);
  }

  public setVolume(channel: AudioChannel, volume: number): void {
    this.mix[channel].volume = normaliseVolume(volume);
    this.applyChannelGain(channel);
    this.publish();
  }

  public setMuted(channel: AudioChannel, muted: boolean): void {
    this.mix[channel].muted = muted;
    this.applyChannelGain(channel);
    this.publish();
  }

  public toggleMuted(channel: AudioChannel): boolean {
    const muted = !this.mix[channel].muted;
    this.setMuted(channel, muted);
    return muted;
  }

  private outputVolume(channel: AudioChannel): number {
    const settings = this.mix[channel];
    return settings.muted ? 0 : settings.volume;
  }

  private applyChannelGain(channel: AudioChannel): void {
    const context = this.context;
    const parameter = this.channelGains[channel]?.gain;
    if (!context || !parameter) return;
    parameter.cancelScheduledValues(context.currentTime);
    parameter.setTargetAtTime(this.outputVolume(channel), context.currentTime, 0.012);
  }

  /**
   * Emits a visual cue every time, including while locked, unavailable, or muted.
   * The return value only reports whether an audible effect was scheduled.
   */
  public playEffect(kind: AudioCueKind, label = CUE_LABELS[kind]): boolean {
    this.lastCue = {
      sequence: (this.cueSequence += 1),
      kind,
      label,
      occurredAt: this.now(),
    };
    this.publish();

    const context = this.context;
    const destination = this.channelGains.effects;
    if (
      this.status !== 'running' ||
      !context ||
      !destination ||
      this.mix.effects.muted ||
      this.mix.effects.volume === 0
    ) {
      return false;
    }

    const startAt = context.currentTime + 0.006;
    for (const tone of EFFECT_TONES[kind]) this.scheduleTone(context, destination, tone, startAt);
    return true;
  }

  private scheduleTone(
    context: AudioContext,
    destination: GainNode,
    tone: EffectTone,
    baseTime: number,
  ): void {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const startsAt = baseTime + tone.offset;
    const endsAt = startsAt + tone.duration;
    oscillator.type = tone.wave;
    oscillator.frequency.setValueAtTime(tone.frequency, startsAt);
    envelope.gain.setValueAtTime(0.0001, startsAt);
    envelope.gain.linearRampToValueAtTime(0.11, startsAt + 0.014);
    envelope.gain.linearRampToValueAtTime(0.0001, endsAt);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.onended = () => {
      this.sources.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    this.sources.add(oscillator);
    oscillator.start(startsAt);
    oscillator.stop(endsAt + 0.01);
  }

  /** Stops every source, disconnects the graph, and closes the context. Idempotent. */
  public async dispose(): Promise<void> {
    if (this.status === 'disposed') return;
    this.status = 'disposed';
    this.currentError = undefined;
    const context = this.context;
    context?.removeEventListener('statechange', this.handleContextState);

    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // One-shot sources may already have ended.
      }
      source.disconnect();
    }
    this.sources.clear();

    for (const channel of AUDIO_CHANNELS) this.channelGains[channel]?.disconnect();
    this.masterGain?.disconnect();
    this.graphReady = false;
    this.publish();
    this.listeners.clear();

    if (context && context.state !== 'closed') {
      try {
        await context.close();
      } catch {
        // Disposal remains final even if a browser rejects close().
      }
    }
    this.context = undefined;
  }
}
