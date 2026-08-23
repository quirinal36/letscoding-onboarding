import { describe, expect, it } from 'vitest';

import { classifyStorageError, isStorageQuotaExceededError } from '../../src/platform';

describe('storage error classification', () => {
  it('recognizes modern and historical quota failures', () => {
    const modern = new DOMException('disk full', 'QuotaExceededError');
    expect(isStorageQuotaExceededError(modern)).toBe(true);
    expect(classifyStorageError(modern)).toEqual({
      kind: 'quota-exceeded',
      retry: 'after-user-action',
      action: 'free-space',
      name: 'QuotaExceededError',
      message: 'disk full',
      preserveInMemoryDocument: true,
    });
    expect(isStorageQuotaExceededError({ name: 'Error', code: 22 })).toBe(true);
  });

  it.each([
    ['SecurityError', 'permission-denied', 'check-permission'],
    ['StorageUnavailableError', 'unavailable', 'reopen-storage'],
    ['AbortError', 'transient', 'retry'],
    ['DataCloneError', 'invalid-data', 'fix-payload'],
    ['VersionError', 'incompatible-version', 'reload'],
  ] as const)('maps %s to a stable recovery decision', (name, kind, action) => {
    expect(classifyStorageError(new DOMException('failed', name))).toMatchObject({ kind, action });
  });

  it('keeps unknown failures exportable instead of recommending a blind retry', () => {
    expect(classifyStorageError('adapter exploded')).toEqual({
      kind: 'unknown',
      retry: 'do-not-retry',
      action: 'export-copy',
      name: null,
      message: 'adapter exploded',
      preserveInMemoryDocument: true,
    });
  });
});
