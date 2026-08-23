export type StorageErrorKind =
  | 'quota-exceeded'
  | 'permission-denied'
  | 'unavailable'
  | 'transient'
  | 'invalid-data'
  | 'incompatible-version'
  | 'unknown';

export type StorageRetryPolicy = 'immediate' | 'after-user-action' | 'do-not-retry';

export type StorageRecoveryAction =
  | 'free-space'
  | 'check-permission'
  | 'reopen-storage'
  | 'retry'
  | 'fix-payload'
  | 'reload'
  | 'export-copy';

export interface StorageErrorClassification {
  readonly kind: StorageErrorKind;
  readonly retry: StorageRetryPolicy;
  readonly action: StorageRecoveryAction;
  readonly name: string | null;
  readonly message: string;
  /** Editing can continue in memory for every persistence failure. */
  readonly preserveInMemoryDocument: true;
}

function readProperty(error: unknown, property: string): unknown {
  if ((typeof error !== 'object' && typeof error !== 'function') || error === null) {
    return undefined;
  }
  try {
    return Reflect.get(error, property);
  } catch {
    return undefined;
  }
}

function errorName(error: unknown): string | null {
  const name = readProperty(error, 'name');
  return typeof name === 'string' && name.trim() ? name : null;
}

function errorCode(error: unknown): number | null {
  const code = readProperty(error, 'code');
  return typeof code === 'number' && Number.isFinite(code) ? code : null;
}

function errorMessage(error: unknown, name: string | null): string {
  const message = readProperty(error, 'message');
  if (typeof message === 'string' && message.trim()) return message;
  if (typeof error === 'string' && error.trim()) return error;
  return name ? `Storage operation failed with ${name}.` : 'Storage operation failed.';
}

/** Includes historical DOMException codes used by older browser engines. */
export function isStorageQuotaExceededError(error: unknown): boolean {
  const name = errorName(error);
  const code = errorCode(error);
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1_014
  );
}

function result(
  error: unknown,
  kind: StorageErrorKind,
  retry: StorageRetryPolicy,
  action: StorageRecoveryAction,
): StorageErrorClassification {
  const name = errorName(error);
  return {
    kind,
    retry,
    action,
    name,
    message: errorMessage(error, name),
    preserveInMemoryDocument: true,
  };
}

/** Converts IndexedDB/Storage DOMExceptions and adapter errors into stable UI decisions. */
export function classifyStorageError(error: unknown): StorageErrorClassification {
  if (isStorageQuotaExceededError(error)) {
    return result(error, 'quota-exceeded', 'after-user-action', 'free-space');
  }

  const name = errorName(error);
  switch (name) {
    case 'SecurityError':
    case 'NotAllowedError':
      return result(error, 'permission-denied', 'after-user-action', 'check-permission');
    case 'StorageUnavailableError':
    case 'NotSupportedError':
    case 'InvalidStateError':
      return result(error, 'unavailable', 'after-user-action', 'reopen-storage');
    case 'AbortError':
    case 'TimeoutError':
    case 'UnknownError':
      return result(error, 'transient', 'immediate', 'retry');
    case 'DataCloneError':
    case 'DataError':
    case 'ConstraintError':
    case 'ReadOnlyError':
    case 'TransactionInactiveError':
      return result(error, 'invalid-data', 'do-not-retry', 'fix-payload');
    case 'VersionError':
      return result(error, 'incompatible-version', 'after-user-action', 'reload');
    default:
      return result(error, 'unknown', 'do-not-retry', 'export-copy');
  }
}
