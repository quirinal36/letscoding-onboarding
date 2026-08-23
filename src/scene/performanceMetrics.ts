export interface PerformanceSample {
  readonly fps: number;
  readonly averageFrameMs: number;
  readonly medianFrameMs: number;
  readonly p95FrameMs: number;
  readonly longFrames: number;
  readonly drawCalls: number;
  readonly triangles: number;
  /** Estimated GPU texture bytes, or null when no defensible estimator is available. */
  readonly textureMemoryBytes: number | null;
  /** Non-standard Chromium usedJSHeapSize, or null in unsupported browsers. */
  readonly heapBytes: number | null;
}

export interface PerformanceResourceReadings {
  readonly textureMemoryBytes: number | null;
  readonly heapBytes: number | null;
}

export const UNAVAILABLE_PERFORMANCE_READING = '측정 불가';

const safeResourceReading = (value: number | null | undefined): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;

export function readBrowserHeapBytes(source: unknown = globalThis.performance): number | null {
  if (typeof source !== 'object' || source === null || !('memory' in source)) return null;
  const memory = (source as { readonly memory?: unknown }).memory;
  if (typeof memory !== 'object' || memory === null || !('usedJSHeapSize' in memory)) return null;
  return safeResourceReading((memory as { readonly usedJSHeapSize?: number }).usedJSHeapSize);
}

export function formatPerformanceBytes(value: number | null): string {
  if (value === null) return UNAVAILABLE_PERFORMANCE_READING;
  if (value < 1024) return `${value.toFixed(0)} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KiB`;
  return `${(value / 1024 ** 2).toFixed(1)} MiB`;
}

export function summarizePerformanceWindow(
  frameDurationsMs: readonly number[],
  elapsedMs: number,
  drawCalls: number,
  triangles: number,
  resources: Readonly<PerformanceResourceReadings> = {
    textureMemoryBytes: null,
    heapBytes: null,
  },
): PerformanceSample {
  const textureMemoryBytes = safeResourceReading(resources.textureMemoryBytes);
  const heapBytes = safeResourceReading(resources.heapBytes);
  if (!frameDurationsMs.length || !Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return {
      fps: 0,
      averageFrameMs: 0,
      medianFrameMs: 0,
      p95FrameMs: 0,
      longFrames: 0,
      drawCalls,
      triangles,
      textureMemoryBytes,
      heapBytes,
    };
  }
  const sorted = [...frameDurationsMs].sort((a, b) => a - b);
  const percentile = (ratio: number) =>
    sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * ratio) - 1))] ?? 0;
  const middle = Math.floor(sorted.length / 2);
  const medianFrameMs =
    sorted.length % 2 === 0
      ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
      : (sorted[middle] ?? 0);
  return {
    fps: (frameDurationsMs.length * 1000) / elapsedMs,
    averageFrameMs:
      frameDurationsMs.reduce((total, duration) => total + duration, 0) / frameDurationsMs.length,
    medianFrameMs,
    p95FrameMs: percentile(0.95),
    longFrames: frameDurationsMs.filter((duration) => duration > 100).length,
    drawCalls,
    triangles,
    textureMemoryBytes,
    heapBytes,
  };
}
