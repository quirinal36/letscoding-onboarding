import { describe, expect, it } from 'vitest';

import { captureBrowserCapabilitySnapshot, type CapabilityNavigator } from '../../src/platform';

function webglCanvas(): HTMLCanvasElement {
  const parameters = new Map<number, unknown>([
    [0x0d33, 8_192],
    [0x84e8, 8_192],
    [0x1f00, 'vendor'],
    [0x1f01, 'renderer'],
  ]);
  return {
    getContext: () =>
      ({
        MAX_TEXTURE_SIZE: 0x0d33,
        MAX_RENDERBUFFER_SIZE: 0x84e8,
        VENDOR: 0x1f00,
        RENDERER: 0x1f01,
        getParameter: (parameter: number) => parameters.get(parameter),
        getExtension: () => null,
      }) as unknown as WebGL2RenderingContext,
  } as unknown as HTMLCanvasElement;
}

describe('browser capability snapshots', () => {
  it('captures graphics, storage, input, hardware, and motion support', async () => {
    const navigatorLike: CapabilityNavigator = {
      userAgent: 'TestBrowser/1',
      platform: 'TestOS',
      language: 'ko-KR',
      languages: ['ko-KR', 'en-US'],
      hardwareConcurrency: 8,
      deviceMemory: 16,
      maxTouchPoints: 2,
      cookieEnabled: true,
      onLine: true,
      storage: {
        estimate: async () => ({ usage: 1_024, quota: 8_192 }),
        persisted: async () => true,
      },
    };
    const matches: Record<string, boolean> = {
      '(pointer: fine)': true,
      '(hover: hover)': true,
      '(prefers-reduced-motion: reduce)': true,
    };
    const snapshot = await captureBrowserCapabilitySnapshot({
      now: () => '2026-08-23T13:00:00.000Z',
      navigator: navigatorLike,
      indexedDB: {} as IDBFactory,
      matchMedia: (query) => ({ matches: matches[query] ?? false }),
      createCanvas: webglCanvas,
    });

    expect(snapshot.capturedAt).toBe('2026-08-23T13:00:00.000Z');
    expect(snapshot.browser).toMatchObject({ userAgent: 'TestBrowser/1', platform: 'TestOS' });
    expect(snapshot.hardware).toEqual({ logicalProcessors: 8, deviceMemoryGiB: 16 });
    expect(snapshot.input).toEqual({
      maxTouchPoints: 2,
      touchAvailable: true,
      primaryPointer: 'fine',
      hoverAvailable: true,
    });
    expect(snapshot.preferences.reducedMotion).toBe(true);
    expect(snapshot.graphics).toMatchObject({
      supported: true,
      diagnostics: { capacityTier: 'standard' },
    });
    expect(snapshot.storage).toEqual({
      indexedDb: 'available',
      estimate: { status: 'available', usageBytes: 1_024, quotaBytes: 8_192 },
      persistence: { status: 'available', persisted: true },
    });
  });

  it('contains storage probe errors instead of rejecting the snapshot', async () => {
    const snapshot = await captureBrowserCapabilitySnapshot({
      navigator: {
        storage: {
          estimate: async () => {
            throw new DOMException('full', 'QuotaExceededError');
          },
        },
      },
      indexedDB: null,
      matchMedia: null,
      createCanvas: () => undefined,
    });

    expect(snapshot.storage.indexedDb).toBe('unavailable');
    expect(snapshot.storage.estimate).toMatchObject({
      status: 'error',
      error: { kind: 'quota-exceeded', action: 'free-space' },
    });
    expect(snapshot.storage.persistence).toEqual({ status: 'unsupported' });
    expect(snapshot.graphics).toMatchObject({
      supported: false,
      reason: 'environment-unavailable',
    });
    expect(snapshot.input.primaryPointer).toBe('unknown');
  });
});
