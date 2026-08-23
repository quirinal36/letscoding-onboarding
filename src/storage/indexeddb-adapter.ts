import {
  StorageUnavailableError,
  type StorageAdapter,
  type StorageEntry,
  type StorageMutation,
  type StorageStore,
} from './adapter';

const DATABASE_VERSION = 1;
const STORES: readonly StorageStore[] = ['levels', 'recovery'];

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('IndexedDB transaction failed'));
  });
}

export interface IndexedDbStorageOptions {
  readonly databaseName?: string;
  /** Injectable for fake-indexeddb and embedded browser hosts. */
  readonly factory?: IDBFactory;
}

/** Browser persistence adapter. Opening is lazy so SSR can import it safely. */
export class IndexedDbStorageAdapter implements StorageAdapter {
  private readonly databaseName: string;
  private readonly factory: IDBFactory | undefined;
  private databasePromise: Promise<IDBDatabase> | undefined;

  constructor(options: IndexedDbStorageOptions = {}) {
    this.databaseName = options.databaseName ?? 'pastel-park-creator';
    this.factory = options.factory ?? globalThis.indexedDB;
  }

  private open(): Promise<IDBDatabase> {
    if (!this.factory) {
      return Promise.reject(
        new StorageUnavailableError('IndexedDB is unavailable in this environment'),
      );
    }
    if (!this.databasePromise) {
      this.databasePromise = new Promise((resolve, reject) => {
        const request = this.factory!.open(this.databaseName, DATABASE_VERSION);
        request.onupgradeneeded = () => {
          const database = request.result;
          for (const store of STORES) {
            if (!database.objectStoreNames.contains(store)) {
              database.createObjectStore(store);
            }
          }
        };
        request.onsuccess = () => {
          const database = request.result;
          database.onversionchange = () => {
            database.close();
            this.databasePromise = undefined;
          };
          resolve(database);
        };
        request.onerror = () => {
          this.databasePromise = undefined;
          reject(
            new StorageUnavailableError('Could not open IndexedDB', {
              cause: request.error,
            }),
          );
        };
        request.onblocked = () => {
          this.databasePromise = undefined;
          reject(new StorageUnavailableError('IndexedDB upgrade is blocked by another tab'));
        };
      });
    }
    return this.databasePromise;
  }

  async get<T>(store: StorageStore, key: string): Promise<T | undefined> {
    const database = await this.open();
    const transaction = database.transaction(store, 'readonly');
    const done = transactionDone(transaction);
    const [value] = await Promise.all([
      requestResult(transaction.objectStore(store).get(key)),
      done,
    ]);
    return value as T | undefined;
  }

  async put<T>(store: StorageStore, key: string, value: T): Promise<void> {
    const database = await this.open();
    const transaction = database.transaction(store, 'readwrite');
    const done = transactionDone(transaction);
    transaction.objectStore(store).put(value, key);
    await done;
  }

  async delete(store: StorageStore, key: string): Promise<void> {
    const database = await this.open();
    const transaction = database.transaction(store, 'readwrite');
    const done = transactionDone(transaction);
    transaction.objectStore(store).delete(key);
    await done;
  }

  async list<T>(store: StorageStore): Promise<readonly StorageEntry<T>[]> {
    const database = await this.open();
    const transaction = database.transaction(store, 'readonly');
    const done = transactionDone(transaction);
    const result: StorageEntry<T>[] = [];
    const request = transaction.objectStore(store).openCursor();
    const cursorFinished = new Promise<void>((resolve, reject) => {
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          resolve();
          return;
        }
        result.push({ key: String(cursor.key), value: cursor.value as T });
        cursor.continue();
      };
      request.onerror = () => reject(request.error ?? new Error('IndexedDB cursor failed'));
    });
    await Promise.all([cursorFinished, done]);
    return result;
  }

  async clear(store: StorageStore): Promise<void> {
    const database = await this.open();
    const transaction = database.transaction(store, 'readwrite');
    const done = transactionDone(transaction);
    transaction.objectStore(store).clear();
    await done;
  }

  async applyAtomically(mutations: readonly StorageMutation[]): Promise<void> {
    if (mutations.length === 0) return;
    const database = await this.open();
    const stores = [...new Set(mutations.map((mutation) => mutation.store))];
    const transaction = database.transaction(stores, 'readwrite');
    const done = transactionDone(transaction);
    try {
      for (const mutation of mutations) {
        const objectStore = transaction.objectStore(mutation.store);
        if (mutation.type === 'put') objectStore.put(mutation.value, mutation.key);
        else objectStore.delete(mutation.key);
      }
    } catch (error) {
      transaction.abort();
      await done.catch(() => {});
      throw error;
    }
    await done;
  }

  close(): void {
    if (this.databasePromise) {
      void this.databasePromise.then((database) => database.close()).catch(() => {});
      this.databasePromise = undefined;
    }
  }
}
