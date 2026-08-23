import { describe, expect, it } from 'vitest';

import { FrameBudgetMonitor, QUALITY_SETTINGS } from '../../src/scene/quality';

describe('quality presets', () => {
  it('reduces expensive rendering features on low', () => {
    expect(QUALITY_SETTINGS.low.shadows).toBe(false);
    expect(QUALITY_SETTINGS.low.vegetationDetail).toBeLessThan(
      QUALITY_SETTINGS.high.vegetationDetail,
    );
  });

  it('reports p95 frame duration', () => {
    const monitor = new FrameBudgetMonitor();
    [10, 11, 12, 13, 30].forEach((sample) => monitor.add(sample));
    const snapshot = monitor.snapshot();
    expect(snapshot.average).toBe(15.2);
    expect(snapshot.p95).toBe(30);
    expect(snapshot.samples).toBe(5);
  });
});
