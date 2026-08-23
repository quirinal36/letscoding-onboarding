import { classifyStorageError, type StorageErrorClassification } from './storage-errors';
import { detectWebGL2Support, type WebGL2SupportResult, type WebGL2ProbeOptions } from './webgl';

export interface CapabilityStorageManager {
  readonly estimate?: () => Promise<{ readonly usage?: number; readonly quota?: number }>;
  readonly persisted?: () => Promise<boolean>;
}

export interface CapabilityNavigator {
  readonly userAgent?: string;
  readonly platform?: string;
  readonly language?: string;
  readonly languages?: readonly string[];
  readonly hardwareConcurrency?: number;
  readonly deviceMemory?: number;
  readonly maxTouchPoints?: number;
  readonly cookieEnabled?: boolean;
  readonly onLine?: boolean;
  readonly storage?: CapabilityStorageManager;
}

export type StorageEstimateSnapshot =
  | {
      readonly status: 'available';
      readonly usageBytes: number | null;
      readonly quotaBytes: number | null;
    }
  | { readonly status: 'unsupported' }
  | { readonly status: 'error'; readonly error: StorageErrorClassification };

export type StoragePersistenceSnapshot =
  | { readonly status: 'available'; readonly persisted: boolean }
  | { readonly status: 'unsupported' }
  | { readonly status: 'error'; readonly error: StorageErrorClassification };

export interface BrowserCapabilitySnapshot {
  readonly capturedAt: string;
  readonly browser: {
    readonly userAgent: string;
    readonly platform: string;
    readonly language: string;
    readonly languages: readonly string[];
    readonly cookieEnabled: boolean | null;
    readonly online: boolean | null;
  };
  readonly hardware: {
    readonly logicalProcessors: number | null;
    readonly deviceMemoryGiB: number | null;
  };
  readonly input: {
    readonly maxTouchPoints: number;
    readonly touchAvailable: boolean;
    readonly primaryPointer: 'fine' | 'coarse' | 'none' | 'unknown';
    readonly hoverAvailable: boolean | null;
  };
  readonly preferences: {
    readonly reducedMotion: boolean | null;
  };
  readonly graphics: WebGL2SupportResult;
  readonly storage: {
    readonly indexedDb: 'available' | 'unavailable';
    readonly estimate: StorageEstimateSnapshot;
    readonly persistence: StoragePersistenceSnapshot;
  };
}

export interface BrowserCapabilityOptions {
  readonly now?: () => string;
  readonly navigator?: CapabilityNavigator | null;
  readonly indexedDB?: IDBFactory | null;
  readonly matchMedia?: ((query: string) => Pick<MediaQueryList, 'matches'>) | null;
  readonly createCanvas?: WebGL2ProbeOptions['createCanvas'];
}

function defaultNavigator(): CapabilityNavigator | undefined {
  return typeof globalThis.navigator === 'undefined' ? undefined : globalThis.navigator;
}

function defaultIndexedDb(): IDBFactory | undefined {
  return typeof globalThis.indexedDB === 'undefined' ? undefined : globalThis.indexedDB;
}

function defaultMatchMedia(): ((query: string) => Pick<MediaQueryList, 'matches'>) | undefined {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
  return (query) => window.matchMedia(query);
}

function mediaMatch(
  matchMedia: ((query: string) => Pick<MediaQueryList, 'matches'>) | undefined,
  query: string,
): boolean | null {
  if (!matchMedia) return null;
  try {
    return Boolean(matchMedia(query).matches);
  } catch {
    return null;
  }
}

function positiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

async function storageEstimate(
  storage: CapabilityStorageManager | undefined,
): Promise<StorageEstimateSnapshot> {
  if (!storage?.estimate) return { status: 'unsupported' };
  try {
    const estimate = await storage.estimate();
    return {
      status: 'available',
      usageBytes: positiveNumber(estimate.usage),
      quotaBytes: positiveNumber(estimate.quota),
    };
  } catch (error) {
    return { status: 'error', error: classifyStorageError(error) };
  }
}

async function storagePersistence(
  storage: CapabilityStorageManager | undefined,
): Promise<StoragePersistenceSnapshot> {
  if (!storage?.persisted) return { status: 'unsupported' };
  try {
    return { status: 'available', persisted: await storage.persisted() };
  } catch (error) {
    return { status: 'error', error: classifyStorageError(error) };
  }
}

function safeStorage(navigatorLike: CapabilityNavigator | undefined) {
  try {
    return navigatorLike?.storage;
  } catch {
    return undefined;
  }
}

/**
 * Captures a privacy-conscious support record without UA parsing or active
 * benchmarks. Storage probe failures are embedded in the snapshot and never
 * reject the overall diagnostic operation.
 */
export async function captureBrowserCapabilitySnapshot(
  options: BrowserCapabilityOptions = {},
): Promise<BrowserCapabilitySnapshot> {
  const navigatorLike =
    options.navigator === undefined ? defaultNavigator() : (options.navigator ?? undefined);
  const indexedDb = options.indexedDB === undefined ? defaultIndexedDb() : options.indexedDB;
  const matchMedia =
    options.matchMedia === undefined ? defaultMatchMedia() : (options.matchMedia ?? undefined);
  const storage = safeStorage(navigatorLike);
  const [estimate, persistence] = await Promise.all([
    storageEstimate(storage),
    storagePersistence(storage),
  ]);

  const finePointer = mediaMatch(matchMedia, '(pointer: fine)');
  const coarsePointer = mediaMatch(matchMedia, '(pointer: coarse)');
  const noPointer = mediaMatch(matchMedia, '(pointer: none)');
  const primaryPointer = finePointer
    ? 'fine'
    : coarsePointer
      ? 'coarse'
      : noPointer
        ? 'none'
        : 'unknown';
  const maxTouchPoints = positiveNumber(navigatorLike?.maxTouchPoints) ?? 0;
  const webglOptions: WebGL2ProbeOptions = options.createCanvas
    ? { createCanvas: options.createCanvas }
    : {};

  return {
    capturedAt: (options.now ?? (() => new Date().toISOString()))(),
    browser: {
      userAgent: navigatorLike?.userAgent ?? '',
      platform: navigatorLike?.platform ?? '',
      language: navigatorLike?.language ?? '',
      languages: [...(navigatorLike?.languages ?? [])],
      cookieEnabled:
        typeof navigatorLike?.cookieEnabled === 'boolean' ? navigatorLike.cookieEnabled : null,
      online: typeof navigatorLike?.onLine === 'boolean' ? navigatorLike.onLine : null,
    },
    hardware: {
      logicalProcessors: positiveNumber(navigatorLike?.hardwareConcurrency),
      deviceMemoryGiB: positiveNumber(navigatorLike?.deviceMemory),
    },
    input: {
      maxTouchPoints,
      touchAvailable: maxTouchPoints > 0,
      primaryPointer,
      hoverAvailable: mediaMatch(matchMedia, '(hover: hover)'),
    },
    preferences: {
      reducedMotion: mediaMatch(matchMedia, '(prefers-reduced-motion: reduce)'),
    },
    graphics: detectWebGL2Support(webglOptions),
    storage: {
      indexedDb: indexedDb ? 'available' : 'unavailable',
      estimate,
      persistence,
    },
  };
}
