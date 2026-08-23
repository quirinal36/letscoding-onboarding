export type StorageStore = 'levels' | 'recovery';

export interface StorageEntry<T = unknown> {
  readonly key: string;
  readonly value: T;
}

export type StorageMutation =
  | {
      readonly type: 'put';
      readonly store: StorageStore;
      readonly key: string;
      readonly value: unknown;
    }
  | { readonly type: 'delete'; readonly store: StorageStore; readonly key: string };

/** Minimal persistence port shared by IndexedDB and deterministic tests. */
export interface StorageAdapter {
  get<T>(store: StorageStore, key: string): Promise<T | undefined>;
  put<T>(store: StorageStore, key: string, value: T): Promise<void>;
  delete(store: StorageStore, key: string): Promise<void>;
  list<T>(store: StorageStore): Promise<readonly StorageEntry<T>[]>;
  clear(store: StorageStore): Promise<void>;
  /** Applies all mutations in one transaction or leaves every store unchanged. */
  applyAtomically(mutations: readonly StorageMutation[]): Promise<void>;
  close(): void;
}

export class StorageUnavailableError extends Error {
  readonly name = 'StorageUnavailableError';

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
  }
}
