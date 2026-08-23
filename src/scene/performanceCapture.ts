import { summarizePerformanceWindow, type PerformanceSample } from './performanceMetrics';

export const PERFORMANCE_CAPTURE_RUN_DURATION_MS = 120_000;
export const PERFORMANCE_CAPTURE_RUN_COUNT = 3;

export interface PerformanceCaptureMetadata {
  readonly fixture: string;
  readonly quality: string;
  readonly entityCount: number;
  readonly startedAt: string;
  readonly build: string;
}

export interface PerformanceRawFrameInput {
  readonly durationMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly textureMemoryBytes: number | null;
  readonly heapBytes: number | null;
}

export interface PerformanceRawFrame extends PerformanceRawFrameInput {
  /** End time relative to the beginning of this run. */
  readonly atMs: number;
}

export interface PerformanceCaptureRun {
  readonly run: number;
  readonly targetDurationMs: number;
  readonly elapsedMs: number;
  readonly frames: readonly PerformanceRawFrame[];
  /** Resource readings are the maximum available value observed in the run. */
  readonly summary: PerformanceSample;
}

export interface PerformanceCaptureReport {
  readonly schemaVersion: 1;
  readonly metadata: PerformanceCaptureMetadata;
  readonly runDurationMs: number;
  readonly runCount: number;
  readonly complete: boolean;
  readonly runs: readonly PerformanceCaptureRun[];
  readonly activeRun?: PerformanceCaptureRun;
}

export interface PerformanceCaptureProgress {
  readonly complete: boolean;
  readonly run: number;
  readonly runElapsedMs: number;
  readonly totalElapsedMs: number;
  readonly fraction: number;
}

export interface PerformanceCaptureOptions {
  readonly runDurationMs?: number;
  readonly runCount?: number;
}

const finiteNonNegative = (value: number, name: string): number => {
  if (!Number.isFinite(value) || value < 0)
    throw new RangeError(`${name} must be finite and >= 0.`);
  return value;
};

const resourceValue = (value: number | null, name: string): number | null =>
  value === null ? null : finiteNonNegative(value, name);

const maximumAvailable = (values: readonly (number | null)[]): number | null => {
  let maximum: number | null = null;
  for (const value of values) {
    if (value !== null) maximum = maximum === null ? value : Math.max(maximum, value);
  }
  return maximum;
};

function summarizeRun(
  run: number,
  targetDurationMs: number,
  frames: readonly PerformanceRawFrame[],
  elapsedMs: number,
): PerformanceCaptureRun {
  return {
    run,
    targetDurationMs,
    elapsedMs,
    frames: frames.map((frame) => ({ ...frame })),
    summary: summarizePerformanceWindow(
      frames.map((frame) => frame.durationMs),
      elapsedMs,
      Math.max(0, ...frames.map((frame) => frame.drawCalls)),
      Math.max(0, ...frames.map((frame) => frame.triangles)),
      {
        textureMemoryBytes: maximumAvailable(frames.map((frame) => frame.textureMemoryBytes)),
        heapBytes: maximumAvailable(frames.map((frame) => frame.heapBytes)),
      },
    ),
  };
}

/**
 * Renderer-neutral raw recorder. A browser runner calls `recordFrame` from its
 * existing animation-frame boundary and exports `snapshot()` after three runs.
 * The class itself owns no timer, React state, DOM or WebGL resource.
 */
export class PerformanceCaptureSession {
  public readonly runDurationMs: number;
  public readonly runCount: number;

  private readonly completedRuns: PerformanceCaptureRun[] = [];
  private activeFrames: PerformanceRawFrame[] = [];
  private activeElapsedMs = 0;

  public constructor(
    public readonly metadata: PerformanceCaptureMetadata,
    options: PerformanceCaptureOptions = {},
  ) {
    this.runDurationMs = options.runDurationMs ?? PERFORMANCE_CAPTURE_RUN_DURATION_MS;
    this.runCount = options.runCount ?? PERFORMANCE_CAPTURE_RUN_COUNT;
    if (!Number.isFinite(this.runDurationMs) || this.runDurationMs <= 0) {
      throw new RangeError('runDurationMs must be finite and > 0.');
    }
    if (!Number.isInteger(this.runCount) || this.runCount <= 0) {
      throw new RangeError('runCount must be a positive integer.');
    }
  }

  public recordFrame(input: Readonly<PerformanceRawFrameInput>): PerformanceCaptureProgress {
    if (this.isComplete()) return this.progress();
    const durationMs = finiteNonNegative(input.durationMs, 'durationMs');
    if (durationMs === 0) throw new RangeError('durationMs must be > 0.');
    const frame: PerformanceRawFrame = {
      atMs: this.activeElapsedMs + durationMs,
      durationMs,
      drawCalls: finiteNonNegative(input.drawCalls, 'drawCalls'),
      triangles: finiteNonNegative(input.triangles, 'triangles'),
      textureMemoryBytes: resourceValue(input.textureMemoryBytes, 'textureMemoryBytes'),
      heapBytes: resourceValue(input.heapBytes, 'heapBytes'),
    };
    this.activeFrames.push(frame);
    this.activeElapsedMs = frame.atMs;

    if (this.activeElapsedMs >= this.runDurationMs) {
      this.completedRuns.push(
        summarizeRun(
          this.completedRuns.length + 1,
          this.runDurationMs,
          this.activeFrames,
          this.activeElapsedMs,
        ),
      );
      this.activeFrames = [];
      this.activeElapsedMs = 0;
    }
    return this.progress();
  }

  public isComplete(): boolean {
    return this.completedRuns.length >= this.runCount;
  }

  public progress(): PerformanceCaptureProgress {
    const completedElapsedMs = this.completedRuns.reduce((total, run) => total + run.elapsedMs, 0);
    const totalElapsedMs = completedElapsedMs + this.activeElapsedMs;
    const targetTotalMs = this.runDurationMs * this.runCount;
    return {
      complete: this.isComplete(),
      run: this.isComplete() ? this.runCount : this.completedRuns.length + 1,
      runElapsedMs: this.isComplete() ? this.runDurationMs : this.activeElapsedMs,
      totalElapsedMs,
      fraction: Math.min(1, totalElapsedMs / targetTotalMs),
    };
  }

  public snapshot(): PerformanceCaptureReport {
    const runs = this.completedRuns.map((run) =>
      summarizeRun(run.run, run.targetDurationMs, run.frames, run.elapsedMs),
    );
    const activeRun = this.activeFrames.length
      ? summarizeRun(
          this.completedRuns.length + 1,
          this.runDurationMs,
          this.activeFrames,
          this.activeElapsedMs,
        )
      : undefined;
    return {
      schemaVersion: 1,
      metadata: { ...this.metadata },
      runDurationMs: this.runDurationMs,
      runCount: this.runCount,
      complete: this.isComplete(),
      runs,
      ...(activeRun ? { activeRun } : {}),
    };
  }
}

export function serializePerformanceCapture(report: Readonly<PerformanceCaptureReport>): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}
