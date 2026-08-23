import { describe, expect, it, vi } from 'vitest';

import { createCanvasThumbnail } from '../../src/platform';

function sourceCanvas(width = 1_600, height = 900): HTMLCanvasElement {
  return { width, height } as HTMLCanvasElement;
}

describe('safe canvas thumbnails', () => {
  it('downsamples to the byte budget and reports save-compatible metadata', () => {
    const drawImage = vi.fn();
    const output = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ drawImage })),
      toDataURL: vi.fn(() => 'data:image/webp;base64,AA=='),
    } as unknown as HTMLCanvasElement;

    const result = createCanvasThumbnail(sourceCanvas(), {
      createCanvas: () => output,
      now: () => '2026-08-23T12:00:00.000Z',
    });

    expect(result).toEqual({
      ok: true,
      thumbnail: {
        mimeType: 'image/webp',
        width: 480,
        height: 270,
        byteLength: 1,
        capturedAt: '2026-08-23T12:00:00.000Z',
        dataUrl: 'data:image/webp;base64,AA==',
      },
    });
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 480, 270);
  });

  it('accepts the encoder MIME fallback but rejects an oversized result', () => {
    const fallback = createCanvasThumbnail(sourceCanvas(100, 100), {
      createCanvas: () =>
        ({
          width: 0,
          height: 0,
          getContext: () => ({ drawImage: vi.fn() }),
          toDataURL: () => 'data:image/png;base64,AA==',
        }) as unknown as HTMLCanvasElement,
      now: () => '2026-08-23T12:00:00.000Z',
    });
    expect(fallback.ok && fallback.thumbnail.mimeType).toBe('image/png');

    const oversized = createCanvasThumbnail(sourceCanvas(100, 100), {
      maxBytes: 2,
      createCanvas: () =>
        ({
          width: 0,
          height: 0,
          getContext: () => ({ drawImage: vi.fn() }),
          toDataURL: () => 'data:image/webp;base64,AAAA',
        }) as unknown as HTMLCanvasElement,
    });
    expect(oversized).toMatchObject({ ok: false, reason: 'over-budget' });
  });

  it('turns a tainted-canvas exception into a non-blocking failure result', () => {
    const capture = () =>
      createCanvasThumbnail(sourceCanvas(), {
        createCanvas: () =>
          ({
            width: 0,
            height: 0,
            getContext: () => ({ drawImage: vi.fn() }),
            toDataURL: () => {
              throw new DOMException('Canvas is tainted', 'SecurityError');
            },
          }) as unknown as HTMLCanvasElement,
      });

    expect(capture).not.toThrow();
    expect(capture()).toEqual({
      ok: false,
      reason: 'encoding-failed',
      message: 'Canvas is tainted',
    });
  });

  it('does not allocate for empty sources or unsafe output limits', () => {
    const createCanvas = vi.fn();
    expect(createCanvasThumbnail(sourceCanvas(0, 100), { createCanvas })).toMatchObject({
      ok: false,
      reason: 'invalid-source',
    });
    expect(createCanvasThumbnail(sourceCanvas(), { maxWidth: 50_000, createCanvas })).toMatchObject(
      { ok: false, reason: 'invalid-options' },
    );
    expect(createCanvas).not.toHaveBeenCalled();
  });
});
