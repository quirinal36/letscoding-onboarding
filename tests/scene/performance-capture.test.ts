import { describe, expect, it } from 'vitest';

import {
  PERFORMANCE_CAPTURE_RUN_COUNT,
  PERFORMANCE_CAPTURE_RUN_DURATION_MS,
  PerformanceCaptureSession,
  serializePerformanceCapture,
} from '../../src/scene/performanceCapture';

const metadata = {
  fixture: 'park-500',
  quality: 'medium',
  entityCount: 500,
  startedAt: '2026-08-23T00:00:00.000Z',
  build: 'local-test',
};

describe('three-run raw performance capture', () => {
  it('defaults to the release contract of 120 seconds times three runs', () => {
    const capture = new PerformanceCaptureSession(metadata);
    expect(capture.runDurationMs).toBe(PERFORMANCE_CAPTURE_RUN_DURATION_MS);
    expect(capture.runCount).toBe(PERFORMANCE_CAPTURE_RUN_COUNT);
    expect(capture.progress()).toEqual({
      complete: false,
      run: 1,
      runElapsedMs: 0,
      totalElapsedMs: 0,
      fraction: 0,
    });
  });

  it('retains every raw frame and summarizes three deterministic runs', () => {
    const capture = new PerformanceCaptureSession(metadata, { runDurationMs: 50, runCount: 3 });
    for (let frame = 0; frame < 15; frame += 1) {
      capture.recordFrame({
        durationMs: 10,
        drawCalls: 20 + frame,
        triangles: 10_000 + frame * 100,
        textureMemoryBytes: null,
        heapBytes: frame % 2 === 0 ? 32 * 1024 ** 2 + frame : null,
      });
    }

    expect(capture.isComplete()).toBe(true);
    expect(capture.progress()).toMatchObject({ complete: true, run: 3, fraction: 1 });
    const report = capture.snapshot();
    expect(report.complete).toBe(true);
    expect(report.activeRun).toBeUndefined();
    expect(report.runs).toHaveLength(3);
    expect(report.runs.every((run) => run.frames.length === 5)).toBe(true);
    expect(report.runs.every((run) => run.elapsedMs === 50)).toBe(true);
    expect(report.runs.every((run) => run.summary.fps === 100)).toBe(true);
    expect(report.runs.every((run) => run.summary.averageFrameMs === 10)).toBe(true);
    expect(report.runs.every((run) => run.summary.medianFrameMs === 10)).toBe(true);
    expect(report.runs.every((run) => run.summary.p95FrameMs === 10)).toBe(true);
    expect(report.runs.every((run) => run.summary.textureMemoryBytes === null)).toBe(true);
    expect(report.runs[0]!.summary.heapBytes).toBe(32 * 1024 ** 2 + 4);

    const parsed = JSON.parse(serializePerformanceCapture(report)) as typeof report;
    expect(parsed).toEqual(report);
  });

  it('exports an in-progress run and preserves unavailable versus measured-zero resources', () => {
    const capture = new PerformanceCaptureSession(metadata, { runDurationMs: 30, runCount: 3 });
    capture.recordFrame({
      durationMs: 10,
      drawCalls: 0,
      triangles: 0,
      textureMemoryBytes: 0,
      heapBytes: null,
    });
    const report = capture.snapshot();
    expect(report.complete).toBe(false);
    expect(report.runs).toEqual([]);
    expect(report.activeRun?.frames).toHaveLength(1);
    expect(report.activeRun?.summary.textureMemoryBytes).toBe(0);
    expect(report.activeRun?.summary.heapBytes).toBeNull();
  });

  it('rejects invalid capture configuration and frame readings', () => {
    expect(() => new PerformanceCaptureSession(metadata, { runDurationMs: 0 })).toThrow(RangeError);
    expect(() => new PerformanceCaptureSession(metadata, { runCount: 1.5 })).toThrow(RangeError);
    const capture = new PerformanceCaptureSession(metadata, { runDurationMs: 10 });
    expect(() =>
      capture.recordFrame({
        durationMs: Number.NaN,
        drawCalls: 0,
        triangles: 0,
        textureMemoryBytes: null,
        heapBytes: null,
      }),
    ).toThrow(RangeError);
  });
});
