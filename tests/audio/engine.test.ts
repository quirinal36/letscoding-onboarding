import { describe, expect, it, vi } from 'vitest';

import { ParkAudioEngine } from '../../src/audio';

class FakeAudioParam {
  public value = 1;
  public readonly values: Array<{ method: string; value?: number; time: number }> = [];

  public setValueAtTime(value: number, time: number): this {
    this.value = value;
    this.values.push({ method: 'set', value, time });
    return this;
  }

  public linearRampToValueAtTime(value: number, time: number): this {
    this.value = value;
    this.values.push({ method: 'linear', value, time });
    return this;
  }

  public setTargetAtTime(value: number, time: number): this {
    this.value = value;
    this.values.push({ method: 'target', value, time });
    return this;
  }

  public cancelScheduledValues(time: number): this {
    this.values.push({ method: 'cancel', time });
    return this;
  }
}

class FakeAudioNode {
  public readonly connections: unknown[] = [];
  public disconnected = false;

  public connect(destination: unknown): unknown {
    this.connections.push(destination);
    return destination;
  }

  public disconnect(): void {
    this.disconnected = true;
  }
}

class FakeGainNode extends FakeAudioNode {
  public readonly gain = new FakeAudioParam();
}

class FakeAudioBuffer {
  private readonly channels: Float32Array[];

  public constructor(channelCount: number, frameCount: number) {
    this.channels = Array.from({ length: channelCount }, () => new Float32Array(frameCount));
  }

  public getChannelData(channel: number): Float32Array {
    const data = this.channels[channel];
    if (!data) throw new RangeError('Unknown fake audio channel');
    return data;
  }
}

class FakeBufferSourceNode extends FakeAudioNode {
  public buffer: FakeAudioBuffer | null = null;
  public loop = false;
  public started = false;
  public stopped = false;
  public onended: (() => void) | null = null;

  public start(): void {
    this.started = true;
  }

  public stop(): void {
    this.stopped = true;
  }
}

class FakeOscillatorNode extends FakeAudioNode {
  public readonly frequency = new FakeAudioParam();
  public type: OscillatorType = 'sine';
  public startedAt: number | undefined;
  public stoppedAt: number | undefined;
  public onended: (() => void) | null = null;

  public start(time?: number): void {
    this.startedAt = time ?? 0;
  }

  public stop(time?: number): void {
    this.stoppedAt = time ?? 0;
  }
}

class FakeAudioContext {
  public state: AudioContextState;
  public readonly currentTime = 4;
  public readonly sampleRate = 120;
  public readonly destination = new FakeAudioNode();
  public readonly gains: FakeGainNode[] = [];
  public readonly buffers: FakeAudioBuffer[] = [];
  public readonly bufferSources: FakeBufferSourceNode[] = [];
  public readonly oscillators: FakeOscillatorNode[] = [];
  public resumeCalls = 0;
  public closeCalls = 0;
  public rejectResume = false;
  public resumeBarrier: Promise<void> | undefined;
  private readonly stateListeners = new Set<() => void>();

  public constructor(state: AudioContextState = 'running') {
    this.state = state;
  }

  public createGain(): FakeGainNode {
    const gain = new FakeGainNode();
    this.gains.push(gain);
    return gain;
  }

  public createBuffer(channelCount: number, frameCount: number): FakeAudioBuffer {
    const buffer = new FakeAudioBuffer(channelCount, frameCount);
    this.buffers.push(buffer);
    return buffer;
  }

  public createBufferSource(): FakeBufferSourceNode {
    const source = new FakeBufferSourceNode();
    this.bufferSources.push(source);
    return source;
  }

  public createOscillator(): FakeOscillatorNode {
    const oscillator = new FakeOscillatorNode();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  public async resume(): Promise<void> {
    this.resumeCalls += 1;
    if (this.rejectResume) throw new Error('gesture denied');
    await this.resumeBarrier;
    this.state = 'running';
    this.emitStateChange();
  }

  public async close(): Promise<void> {
    this.closeCalls += 1;
    this.state = 'closed';
    this.emitStateChange();
  }

  public addEventListener(type: string, listener: () => void): void {
    if (type === 'statechange') this.stateListeners.add(listener);
  }

  public removeEventListener(type: string, listener: () => void): void {
    if (type === 'statechange') this.stateListeners.delete(listener);
  }

  public changeState(state: AudioContextState): void {
    this.state = state;
    this.emitStateChange();
  }

  private emitStateChange(): void {
    for (const listener of this.stateListeners) listener();
  }
}

function engineWith(context: FakeAudioContext, options: { now?: () => number } = {}) {
  return new ParkAudioEngine({
    contextFactory: () => context as unknown as AudioContext,
    random: () => 0.64,
    ...options,
  });
}

describe('ParkAudioEngine', () => {
  it('does not create Web Audio until started from a user gesture', async () => {
    const context = new FakeAudioContext('suspended');
    const factory = vi.fn(() => context as unknown as AudioContext);
    const engine = new ParkAudioEngine({ contextFactory: factory, random: () => 0.5 });

    expect(engine.getSnapshot().status).toBe('locked');
    expect(factory).not.toHaveBeenCalled();

    await expect(engine.startFromUserGesture()).resolves.toBe(true);
    expect(factory).toHaveBeenCalledOnce();
    expect(context.resumeCalls).toBe(1);
    expect(engine.getSnapshot().status).toBe('running');
    expect(context.bufferSources).toHaveLength(2);
    expect(context.bufferSources.every((source) => source.started && source.loop)).toBe(true);
  });

  it('generates non-empty music and ambience buffers without asset requests', async () => {
    const context = new FakeAudioContext();
    const engine = engineWith(context);

    await engine.startFromUserGesture();

    expect(context.buffers).toHaveLength(2);
    for (const buffer of context.buffers) {
      const samples = buffer.getChannelData(0);
      expect(samples.some((sample) => sample !== 0)).toBe(true);
      expect(samples.every(Number.isFinite)).toBe(true);
    }
  });

  it('controls every channel independently and reports audible state', async () => {
    const context = new FakeAudioContext();
    const engine = engineWith(context);
    await engine.startFromUserGesture();

    engine.setVolume('music', 0.18);
    engine.setMuted('ambience', true);
    engine.setVolume('effects', -2);

    const snapshot = engine.getSnapshot();
    expect(snapshot.channels.music).toEqual({ volume: 0.18, muted: false, audible: true });
    expect(snapshot.channels.ambience).toEqual({ volume: 0.42, muted: true, audible: false });
    expect(snapshot.channels.effects).toEqual({ volume: 0, muted: false, audible: false });
    expect(() => engine.setVolume('music', Number.NaN)).toThrow(RangeError);
    expect(engine.toggleMuted('music')).toBe(true);
  });

  it('publishes visual feedback even when an effect cannot be heard', () => {
    const context = new FakeAudioContext();
    const engine = engineWith(context, { now: () => 1234 });
    const snapshots = vi.fn();
    const unsubscribe = engine.subscribe(snapshots);

    expect(engine.playEffect('warning')).toBe(false);
    expect(engine.getSnapshot().lastCue).toEqual({
      sequence: 1,
      kind: 'warning',
      label: '확인이 필요합니다',
      occurredAt: 1234,
    });
    expect(snapshots).toHaveBeenCalledOnce();

    unsubscribe();
    engine.playEffect('place', '벤치 배치 완료');
    expect(snapshots).toHaveBeenCalledOnce();
    expect(engine.getSnapshot().lastCue?.label).toBe('벤치 배치 완료');
  });

  it('schedules procedural effects only while the effects channel is audible', async () => {
    const context = new FakeAudioContext();
    const engine = engineWith(context);
    await engine.startFromUserGesture();

    expect(engine.playEffect('save')).toBe(true);
    expect(context.oscillators).toHaveLength(3);
    expect(context.oscillators.every((oscillator) => oscillator.startedAt !== undefined)).toBe(
      true,
    );

    engine.setMuted('effects', true);
    expect(engine.playEffect('remove')).toBe(false);
    expect(context.oscillators).toHaveLength(3);
  });

  it('mirrors browser suspension and recovery in its visual state', async () => {
    const context = new FakeAudioContext();
    const engine = engineWith(context);
    await engine.startFromUserGesture();

    context.changeState('suspended');
    expect(engine.getSnapshot().status).toBe('suspended');
    expect(engine.getSnapshot().channels.music.audible).toBe(false);

    await expect(engine.startFromUserGesture()).resolves.toBe(true);
    expect(context.resumeCalls).toBe(1);
    expect(engine.getSnapshot().channels.music.audible).toBe(true);
  });

  it('reports unavailable and startup error states without throwing', async () => {
    const unavailable = new ParkAudioEngine({ contextFactory: () => undefined });
    await expect(unavailable.startFromUserGesture()).resolves.toBe(false);
    expect(unavailable.getSnapshot()).toMatchObject({
      status: 'unavailable',
      error: 'Web Audio API is not available in this browser',
    });

    const context = new FakeAudioContext('suspended');
    context.rejectResume = true;
    const denied = engineWith(context);
    await expect(denied.startFromUserGesture()).resolves.toBe(false);
    expect(denied.getSnapshot()).toMatchObject({ status: 'error', error: 'gesture denied' });
  });

  it('disposes all sources and the context exactly once', async () => {
    const context = new FakeAudioContext();
    const engine = engineWith(context);
    await engine.startFromUserGesture();
    engine.playEffect('place');

    await engine.dispose();
    await engine.dispose();

    expect(engine.getSnapshot().status).toBe('disposed');
    expect(context.closeCalls).toBe(1);
    expect(context.bufferSources.every((source) => source.stopped && source.disconnected)).toBe(
      true,
    );
    expect(context.oscillators.every((oscillator) => oscillator.stoppedAt !== undefined)).toBe(
      true,
    );
    await expect(engine.startFromUserGesture()).resolves.toBe(false);
  });

  it('keeps disposal final when a pending resume settles later', async () => {
    const context = new FakeAudioContext('suspended');
    let releaseResume = (): void => {};
    context.resumeBarrier = new Promise<void>((resolve) => {
      releaseResume = resolve;
    });
    const engine = engineWith(context);

    const starting = engine.startFromUserGesture();
    await engine.dispose();
    releaseResume();

    await expect(starting).resolves.toBe(false);
    expect(engine.getSnapshot().status).toBe('disposed');
  });
});
