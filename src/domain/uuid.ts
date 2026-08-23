import type { UUID } from './types';

// Accept all canonical UUID variants, including the nil UUID used by import tools.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUUID(value: unknown): value is UUID {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

export function asUUID(value: string): UUID {
  if (!isUUID(value)) {
    throw new TypeError(`Invalid UUID: ${value}`);
  }
  return value.toLowerCase() as UUID;
}

function bytesToUuid(bytes: Uint8Array): UUID {
  // RFC 4122 version 4 and variant bits.
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'));
  return asUUID(
    `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex
      .slice(6, 8)
      .join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`,
  );
}

/**
 * Creates a UUID with Web Crypto. The injectable function makes deterministic
 * tests possible without weakening production IDs.
 */
export function createUUID(randomUUID?: () => string): UUID {
  if (randomUUID) return asUUID(randomUUID());

  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === 'function') {
    return asUUID(cryptoApi.randomUUID());
  }
  if (typeof cryptoApi?.getRandomValues === 'function') {
    return bytesToUuid(cryptoApi.getRandomValues(new Uint8Array(16)));
  }
  throw new Error('Secure UUID generation requires Web Crypto');
}
