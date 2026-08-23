export type GraphicsCapacityTier = 'constrained' | 'standard' | 'enhanced' | 'unknown';

export interface WebGL2Diagnostics {
  /** Capability bands for support diagnostics, not a frame-rate benchmark. */
  readonly capacityTier: GraphicsCapacityTier;
  readonly maxTextureSize: number | null;
  readonly maxRenderbufferSize: number | null;
  readonly vendor: string | null;
  readonly renderer: string | null;
}

export type WebGL2SupportResult =
  | {
      readonly supported: true;
      readonly version: 'webgl2';
      readonly diagnostics: WebGL2Diagnostics;
    }
  | {
      readonly supported: false;
      readonly reason: 'environment-unavailable' | 'context-unavailable' | 'probe-failed';
      readonly message: string;
    };

export interface WebGL2ProbeOptions {
  /** Injectable so startup checks can be tested without constructing a real GPU context. */
  readonly createCanvas?: () => HTMLCanvasElement | undefined;
  readonly contextAttributes?: WebGLContextAttributes;
}

function defaultCanvasFactory(): HTMLCanvasElement | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.createElement('canvas');
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return typeof error === 'string' && error.trim() ? error : 'Unknown WebGL probe failure';
}

function finiteParameter(context: WebGL2RenderingContext, parameter: number): number | null {
  try {
    const value: unknown = context.getParameter(parameter);
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function stringParameter(context: WebGL2RenderingContext, parameter: number): string | null {
  try {
    const value: unknown = context.getParameter(parameter);
    return typeof value === 'string' && value.trim() ? value : null;
  } catch {
    return null;
  }
}

function capacityTier(maxTextureSize: number | null, maxRenderbufferSize: number | null) {
  const limits = [maxTextureSize, maxRenderbufferSize].filter(
    (value): value is number => value !== null,
  );
  if (limits.length === 0) return 'unknown' as const;
  const limitingDimension = Math.min(...limits);
  if (limitingDimension < 8_192) return 'constrained' as const;
  if (limitingDimension < 16_384) return 'standard' as const;
  return 'enhanced' as const;
}

function readDiagnostics(context: WebGL2RenderingContext): WebGL2Diagnostics {
  const maxTextureSize = finiteParameter(context, context.MAX_TEXTURE_SIZE);
  const maxRenderbufferSize = finiteParameter(context, context.MAX_RENDERBUFFER_SIZE);
  let vendor = stringParameter(context, context.VENDOR);
  let renderer = stringParameter(context, context.RENDERER);

  try {
    const debugInfo = context.getExtension('WEBGL_debug_renderer_info') as {
      readonly UNMASKED_VENDOR_WEBGL: number;
      readonly UNMASKED_RENDERER_WEBGL: number;
    } | null;
    if (debugInfo) {
      vendor = stringParameter(context, debugInfo.UNMASKED_VENDOR_WEBGL) ?? vendor;
      renderer = stringParameter(context, debugInfo.UNMASKED_RENDERER_WEBGL) ?? renderer;
    }
  } catch {
    // Privacy settings may deny the debug extension. Masked values remain useful.
  }

  return {
    capacityTier: capacityTier(maxTextureSize, maxRenderbufferSize),
    maxTextureSize,
    maxRenderbufferSize,
    vendor,
    renderer,
  };
}

/**
 * Performs a side-effect-free WebGL2 startup probe. The temporary context is
 * not retained, so application code still owns creation of its render canvas.
 */
export function detectWebGL2Support(options: WebGL2ProbeOptions = {}): WebGL2SupportResult {
  const createCanvas = options.createCanvas ?? defaultCanvasFactory;
  let canvas: HTMLCanvasElement | undefined;
  try {
    canvas = createCanvas();
  } catch (error) {
    return {
      supported: false,
      reason: 'probe-failed',
      message: errorMessage(error),
    };
  }

  if (!canvas || typeof canvas.getContext !== 'function') {
    return {
      supported: false,
      reason: 'environment-unavailable',
      message: 'A canvas element cannot be created in this environment.',
    };
  }

  try {
    const context = canvas.getContext('webgl2', options.contextAttributes);
    if (!context) {
      return {
        supported: false,
        reason: 'context-unavailable',
        message: 'The browser could not create a WebGL2 context.',
      };
    }
    return {
      supported: true,
      version: 'webgl2',
      diagnostics: readDiagnostics(context),
    };
  } catch (error) {
    return {
      supported: false,
      reason: 'probe-failed',
      message: errorMessage(error),
    };
  }
}

export interface WebGLContextLifecycleHandlers {
  readonly onLost: (event: Event) => void;
  readonly onRestored: (event: Event) => void;
}

export interface WebGLContextLifecycleOptions {
  /** Preventing the loss event's default action allows browsers to restore it. */
  readonly preventDefaultOnLost?: boolean;
}

/** Subscribes to both WebGL lifecycle events and returns an idempotent cleanup. */
export function subscribeToWebGLContextLifecycle(
  canvas: EventTarget,
  handlers: WebGLContextLifecycleHandlers,
  options: WebGLContextLifecycleOptions = {},
): () => void {
  const onLost = (event: Event) => {
    if (options.preventDefaultOnLost ?? true) event.preventDefault();
    handlers.onLost(event);
  };
  const onRestored = (event: Event) => handlers.onRestored(event);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
  };
}
