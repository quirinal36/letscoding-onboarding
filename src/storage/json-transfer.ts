import {
  migrateLevelDocument,
  validateLevelDocument,
  type LevelDocument,
  type ValidationIssue,
} from '../domain';

const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_DEPTH = 64;
const DEFAULT_MAX_NODES = 100_000;
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export interface ImportLevelOptions {
  readonly maxBytes?: number;
  readonly maxDepth?: number;
  readonly maxNodes?: number;
}

export type ImportLevelResult =
  | {
      readonly ok: true;
      readonly document: LevelDocument;
      readonly fromVersion: number;
      readonly migrations: readonly string[];
    }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };

export type ExportLevelResult =
  | { readonly ok: true; readonly json: string; readonly byteLength: number }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };

function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (const character of value) {
    const point = character.codePointAt(0)!;
    bytes += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
  }
  return bytes;
}

function escapePointer(value: string): string {
  return value.replaceAll('~', '~0').replaceAll('/', '~1');
}

function inspectJsonTree(
  root: unknown,
  options: Required<Pick<ImportLevelOptions, 'maxDepth' | 'maxNodes'>>,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const queue: { value: unknown; path: string; depth: number }[] = [
    { value: root, path: '', depth: 0 },
  ];
  let visited = 0;
  while (queue.length > 0) {
    const current = queue.pop()!;
    visited += 1;
    if (visited > options.maxNodes) {
      issues.push({
        path: '',
        code: 'limit_exceeded',
        message: `JSON exceeds the ${options.maxNodes} node limit`,
      });
      break;
    }
    if (current.depth > options.maxDepth) {
      issues.push({
        path: current.path,
        code: 'limit_exceeded',
        message: `JSON exceeds the maximum depth of ${options.maxDepth}`,
      });
      continue;
    }
    if (typeof current.value === 'number' && !Number.isFinite(current.value)) {
      issues.push({
        path: current.path,
        code: 'invalid_value',
        message: 'JSON numbers must be finite',
      });
      continue;
    }
    if (Array.isArray(current.value)) {
      current.value.forEach((child, index) => {
        queue.push({ value: child, path: `${current.path}/${index}`, depth: current.depth + 1 });
      });
      continue;
    }
    if (typeof current.value === 'object' && current.value !== null) {
      for (const [key, child] of Object.entries(current.value as Record<string, unknown>)) {
        const path = `${current.path}/${escapePointer(key)}`;
        if (UNSAFE_KEYS.has(key)) {
          issues.push({ path, code: 'unsafe_key', message: `Unsafe object key: ${key}` });
          continue;
        }
        queue.push({ value: child, path, depth: current.depth + 1 });
      }
    }
  }
  return issues;
}

/** Parses, bounds, prototype-checks, migrates, and validates untrusted JSON. */
export function importLevelFromJson(
  text: string,
  options: ImportLevelOptions = {},
): ImportLevelResult {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  if (utf8ByteLength(text) > maxBytes) {
    return {
      ok: false,
      issues: [
        {
          path: '',
          code: 'limit_exceeded',
          message: `File exceeds the ${maxBytes} byte import limit`,
        },
      ],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (error) {
    return {
      ok: false,
      issues: [
        {
          path: '',
          code: 'invalid_json',
          message: error instanceof Error ? error.message : 'Invalid JSON',
        },
      ],
    };
  }

  const treeIssues = inspectJsonTree(parsed, {
    maxDepth: options.maxDepth ?? DEFAULT_MAX_DEPTH,
    maxNodes: options.maxNodes ?? DEFAULT_MAX_NODES,
  });
  if (treeIssues.length > 0) return { ok: false, issues: treeIssues };

  const migrated = migrateLevelDocument(parsed);
  if (!migrated.ok) return { ok: false, issues: migrated.issues };
  return {
    ok: true,
    document: migrated.value,
    fromVersion: migrated.fromVersion,
    migrations: migrated.applied,
  };
}

/** Exports only a fully validated canonical document, never editor/runtime state. */
export function exportLevelToJson(
  document: LevelDocument,
  options: { readonly pretty?: boolean } = {},
): ExportLevelResult {
  const checked = validateLevelDocument(document);
  if (!checked.ok) return { ok: false, issues: checked.issues };
  const json = JSON.stringify(checked.value, null, options.pretty === false ? undefined : 2);
  return { ok: true, json, byteLength: utf8ByteLength(json) };
}
