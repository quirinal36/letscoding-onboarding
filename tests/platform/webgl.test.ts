import { describe, expect, it, vi } from 'vitest';

import { detectWebGL2Support, subscribeToWebGLContextLifecycle } from '../../src/platform';

function fakeContext(): WebGL2RenderingContext {
  const parameters = new Map<number, unknown>([
    [0x0d33, 16_384],
    [0x84e8, 16_384],
    [0x1f00, 'masked vendor'],
    [0x1f01, 'masked renderer'],
    [0x9245, 'test vendor'],
    [0x9246, 'test renderer'],
  ]);
  return {
    MAX_TEXTURE_SIZE: 0x0d33,
    MAX_RENDERBUFFER_SIZE: 0x84e8,
    VENDOR: 0x1f00,
    RENDERER: 0x1f01,
    getParameter: (parameter: number) => parameters.get(parameter),
    getExtension: (name: string) =>
      name === 'WEBGL_debug_renderer_info'
        ? { UNMASKED_VENDOR_WEBGL: 0x9245, UNMASKED_RENDERER_WEBGL: 0x9246 }
        : null,
  } as unknown as WebGL2RenderingContext;
}

describe('WebGL2 support detection', () => {
  it('reports support and non-benchmark diagnostics', () => {
    const context = fakeContext();
    const canvas = {
      getContext: vi.fn(() => context),
    } as unknown as HTMLCanvasElement;
    const result = detectWebGL2Support({ createCanvas: () => canvas });

    expect(result).toEqual({
      supported: true,
      version: 'webgl2',
      diagnostics: {
        capacityTier: 'enhanced',
        maxTextureSize: 16_384,
        maxRenderbufferSize: 16_384,
        vendor: 'test vendor',
        renderer: 'test renderer',
      },
    });
    expect(canvas.getContext).toHaveBeenCalledWith('webgl2', undefined);
  });

  it('distinguishes a missing context from a failed probe', () => {
    const unavailable = detectWebGL2Support({
      createCanvas: () => ({ getContext: () => null }) as unknown as HTMLCanvasElement,
    });
    expect(unavailable).toMatchObject({
      supported: false,
      reason: 'context-unavailable',
    });

    const failed = detectWebGL2Support({
      createCanvas: () => {
        throw new Error('canvas blocked');
      },
    });
    expect(failed).toEqual({
      supported: false,
      reason: 'probe-failed',
      message: 'canvas blocked',
    });
  });
});

describe('WebGL context lifecycle', () => {
  it('opts into restoration and cleans up both event listeners', () => {
    const canvas = document.createElement('canvas');
    const onLost = vi.fn();
    const onRestored = vi.fn();
    const unsubscribe = subscribeToWebGLContextLifecycle(canvas, { onLost, onRestored });
    const lost = new Event('webglcontextlost', { cancelable: true });

    canvas.dispatchEvent(lost);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(lost.defaultPrevented).toBe(true);
    expect(onLost).toHaveBeenCalledOnce();
    expect(onRestored).toHaveBeenCalledOnce();

    unsubscribe();
    unsubscribe();
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(onLost).toHaveBeenCalledOnce();
    expect(onRestored).toHaveBeenCalledOnce();
  });
});
