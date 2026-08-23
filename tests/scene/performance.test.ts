import { describe, expect, it } from 'vitest';

import {
  formatPerformanceBytes,
  readBrowserHeapBytes,
  summarizePerformanceWindow,
} from '../../src/scene/performanceMetrics';

describe('performance overlay sampling', () => {
  it('reports deterministic FPS, percentiles, long frames, and renderer counters', () => {
    const sample = summarizePerformanceWindow([10, 12, 14, 16, 18, 120], 1200, 42, 125_000, {
      textureMemoryBytes: null,
      heapBytes: 64 * 1024 ** 2,
    });

    expect(sample.fps).toBe(5);
    expect(sample.averageFrameMs).toBeCloseTo(31.666_666, 5);
    expect(sample.medianFrameMs).toBe(15);
    expect(sample.p95FrameMs).toBe(120);
    expect(sample.longFrames).toBe(1);
    expect(sample.drawCalls).toBe(42);
    expect(sample.triangles).toBe(125_000);
    expect(sample.textureMemoryBytes).toBeNull();
    expect(sample.heapBytes).toBe(64 * 1024 ** 2);
  });

  it('returns a safe empty sample before the first complete frame window', () => {
    expect(summarizePerformanceWindow([], 0, 0, 0)).toEqual({
      fps: 0,
      averageFrameMs: 0,
      medianFrameMs: 0,
      p95FrameMs: 0,
      longFrames: 0,
      drawCalls: 0,
      triangles: 0,
      textureMemoryBytes: null,
      heapBytes: null,
    });
  });

  it('distinguishes unavailable resource readings from a measured zero', () => {
    expect(readBrowserHeapBytes({})).toBeNull();
    expect(readBrowserHeapBytes({ memory: { usedJSHeapSize: 0 } })).toBe(0);
    expect(readBrowserHeapBytes({ memory: { usedJSHeapSize: Number.NaN } })).toBeNull();
    expect(formatPerformanceBytes(null)).toBe('측정 불가');
    expect(formatPerformanceBytes(0)).toBe('0 B');
    expect(formatPerformanceBytes(2.5 * 1024 ** 2)).toBe('2.5 MiB');
  });
});
