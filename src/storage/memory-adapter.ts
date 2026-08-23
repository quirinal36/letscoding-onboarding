import type { StorageAdapter, StorageEntry, StorageMutation, StorageStore } from './adapter';

function cloneValue<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => cloneValue(item)) as T;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    result[key] = cloneValue(child);
  }
  return result as T;
}

/** In-memory adapter with IndexedDB-like structured-clone semantics. */
export class MemoryStorageAdapter implements StorageAdapter {
  private readonly stores: Record<StorageStore, Map<string, unknown>> = {
    levels: new Map(),
    recovery: new Map(),
  };

  async get<T>(store: StorageStore, key: string): Promise<T | undefined> {
    const value = this.stores[store].get(key);
    return value === undefined ? undefined : cloneValue(value as T);
  }

  async put<T>(store: StorageStore, key: string, value: T): Promise<void> {
    this.stores[store].set(key, cloneValue(value));
  }

  async delete(store: StorageStore, key: string): Promise<void> {
    this.stores[store].delete(key);
  }

  async list<T>(store: StorageStore): Promise<readonly StorageEntry<T>[]> {
    return Array.from(this.stores[store], ([key, value]) => ({
      key,
      value: cloneValue(value as T),
    }));
  }

  async clear(store: StorageStore): Promise<void> {
    this.stores[store].clear();
  }

  async applyAtomically(mutations: readonly StorageMutation[]): Promise<void> {
    const next: Record<StorageStore, Map<string, unknown>> = {
      levels: new Map(this.stores.levels),
      recovery: new Map(this.stores.recovery),
    };
    for (const mutation of mutations) {
      if (mutation.type === 'put')
        next[mutation.store].set(mutation.key, cloneValue(mutation.value));
      else next[mutation.store].delete(mutation.key);
    }
    this.stores.levels.clear();
    this.stores.recovery.clear();
    for (const [key, value] of next.levels) this.stores.levels.set(key, value);
    for (const [key, value] of next.recovery) this.stores.recovery.set(key, value);
  }

  close(): void {
    // No resources to release.
  }
}
