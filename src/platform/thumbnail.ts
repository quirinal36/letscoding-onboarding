import type { ThumbnailMetadata, ThumbnailMimeType } from '../storage';

const DEFAULT_MAX_WIDTH = 480;
const DEFAULT_MAX_HEIGHT = 270;
const DEFAULT_MAX_BYTES = 220_000;
const MAX_SAFE_DIMENSION = 2_048;
const MAX_SAFE_BYTES = 5_000_000;
const MIME_TYPES: readonly ThumbnailMimeType[] = ['image/webp', 'image/jpeg', 'image/png'];

export type ThumbnailFailureReason =
  | 'invalid-source'
  | 'invalid-options'
  | 'canvas-unavailable'
  | 'drawing-failed'
  | 'encoding-failed'
  | 'over-budget';

export type CanvasThumbnailResult =
  | { readonly ok: true; readonly thumbnail: ThumbnailMetadata }
  | {
      readonly ok: false;
      readonly reason: ThumbnailFailureReason;
      readonly message: string;
    };

export interface CanvasThumbnailOptions {
  readonly maxWidth?: number;
  readonly maxHeight?: number;
  readonly maxBytes?: number;
  readonly mimeType?: ThumbnailMimeType;
  readonly quality?: number;
  readonly now?: () => string;
  /** Injectable for tests, workers with a DOM bridge, and embedded hosts. */
  readonly createCanvas?: () => HTMLCanvasElement | undefined;
}

interface NormalizedOptions {
  readonly maxWidth: number;
  readonly maxHeight: number;
  readonly maxBytes: number;
  readonly mimeType: ThumbnailMimeType;
  readonly quality: number;
  readonly now: () => string;
  readonly createCanvas: () => HTMLCanvasElement | undefined;
}

function defaultCanvasFactory(): HTMLCanvasElement | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.createElement('canvas');
}

function failure(reason: ThumbnailFailureReason, message: string): CanvasThumbnailResult {
  return { ok: false, reason, message };
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (typeof error === 'object' && error !== null) {
    try {
      const message: unknown = Reflect.get(error, 'message');
      if (typeof message === 'string' && message.trim()) return message;
    } catch {
      // Fall through to the stable generic message.
    }
  }
  return typeof error === 'string' && error.trim() ? error : 'Unknown canvas failure';
}

function normalizeOptions(
  options: CanvasThumbnailOptions,
): { ok: true; value: NormalizedOptions } | { ok: false; result: CanvasThumbnailResult } {
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const maxHeight = options.maxHeight ?? DEFAULT_MAX_HEIGHT;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const mimeType = options.mimeType ?? 'image/webp';
  const quality = options.quality ?? 0.72;
  if (
    !Number.isSafeInteger(maxWidth) ||
    maxWidth < 1 ||
    maxWidth > MAX_SAFE_DIMENSION ||
    !Number.isSafeInteger(maxHeight) ||
    maxHeight < 1 ||
    maxHeight > MAX_SAFE_DIMENSION ||
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 1 ||
    maxBytes > MAX_SAFE_BYTES ||
    !MIME_TYPES.includes(mimeType) ||
    !Number.isFinite(quality) ||
    quality < 0 ||
    quality > 1
  ) {
    return {
      ok: false,
      result: failure('invalid-options', 'Thumbnail limits or encoder options are invalid.'),
    };
  }
  return {
    ok: true,
    value: {
      maxWidth,
      maxHeight,
      maxBytes,
      mimeType,
      quality,
      now: options.now ?? (() => new Date().toISOString()),
      createCanvas: options.createCanvas ?? defaultCanvasFactory,
    },
  };
}

function parseDataUrl(
  dataUrl: string,
): { readonly mimeType: ThumbnailMimeType; readonly byteLength: number } | null {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/]*={0,2})$/i.exec(dataUrl);
  if (!match) return null;
  const mimeType = match[1]?.toLowerCase();
  const payload = match[2];
  if (!payload || !MIME_TYPES.includes(mimeType as ThumbnailMimeType)) return null;
  const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((payload.length * 3) / 4) - padding;
  if (!Number.isSafeInteger(byteLength) || byteLength < 0) return null;
  return { mimeType: mimeType as ThumbnailMimeType, byteLength };
}

/**
 * Downsamples a render canvas and returns a save-compatible preview. Every
 * failure is data, not an exception, so callers can continue saving the level
 * without a `thumbnail` field.
 */
export function createCanvasThumbnail(
  source: HTMLCanvasElement,
  options: CanvasThumbnailOptions = {},
): CanvasThumbnailResult {
  const normalized = normalizeOptions(options);
  if (!normalized.ok) return normalized.result;
  const settings = normalized.value;

  let sourceWidth: number;
  let sourceHeight: number;
  try {
    sourceWidth = source.width;
    sourceHeight = source.height;
  } catch (error) {
    return failure('invalid-source', errorMessage(error));
  }
  if (
    !Number.isSafeInteger(sourceWidth) ||
    sourceWidth < 1 ||
    !Number.isSafeInteger(sourceHeight) ||
    sourceHeight < 1
  ) {
    return failure('invalid-source', 'The source canvas has no drawable pixel area.');
  }

  const scale = Math.min(settings.maxWidth / sourceWidth, settings.maxHeight / sourceHeight, 1);
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  let output: HTMLCanvasElement | undefined;
  try {
    output = settings.createCanvas();
  } catch (error) {
    return failure('canvas-unavailable', errorMessage(error));
  }
  if (!output || typeof output.getContext !== 'function') {
    return failure('canvas-unavailable', 'A thumbnail canvas cannot be created.');
  }

  output.width = width;
  output.height = height;
  try {
    const context = output.getContext('2d', { alpha: false });
    if (!context) return failure('canvas-unavailable', 'A 2D canvas context is unavailable.');
    context.drawImage(source, 0, 0, width, height);
  } catch (error) {
    return failure('drawing-failed', errorMessage(error));
  }

  let dataUrl: string;
  try {
    dataUrl = output.toDataURL(settings.mimeType, settings.quality);
  } catch (error) {
    return failure('encoding-failed', errorMessage(error));
  }
  const encoded = parseDataUrl(dataUrl);
  if (!encoded) {
    return failure('encoding-failed', 'The canvas encoder returned an invalid image data URL.');
  }
  if (encoded.byteLength > settings.maxBytes) {
    return failure(
      'over-budget',
      `The thumbnail is ${encoded.byteLength} bytes; the limit is ${settings.maxBytes} bytes.`,
    );
  }

  let capturedAt: string;
  try {
    capturedAt = settings.now();
  } catch (error) {
    return failure('invalid-options', errorMessage(error));
  }
  if (!Number.isFinite(Date.parse(capturedAt))) {
    return failure('invalid-options', 'The thumbnail timestamp is not a valid ISO date.');
  }

  return {
    ok: true,
    thumbnail: {
      mimeType: encoded.mimeType,
      width,
      height,
      byteLength: encoded.byteLength,
      capturedAt,
      dataUrl,
    },
  };
}
