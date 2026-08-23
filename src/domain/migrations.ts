import {
  DEFAULT_ENVIRONMENT,
  DEFAULT_TRANSFORM,
  defaultAppearance,
  defaultParams,
} from './defaults';
import {
  CURRENT_SCHEMA_VERSION,
  type EntityType,
  type MigrationResult,
  type ValidationIssue,
} from './types';
import { validateLevelDocument } from './validation';

type UnknownRecord = Record<string, unknown>;
type MigrationStep = {
  readonly name: string;
  readonly migrate: (input: UnknownRecord) => UnknownRecord;
};

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function recordOrEmpty(value: unknown): UnknownRecord {
  return isRecord(value) ? value : {};
}

function mergeRecord(defaults: UnknownRecord, value: unknown): UnknownRecord {
  return { ...defaults, ...recordOrEmpty(value) };
}

function isEntityType(value: unknown): value is EntityType {
  return [
    'ground',
    'path',
    'platform',
    'slope',
    'railing',
    'plant',
    'light',
    'seating',
    'decoration',
  ].includes(value as EntityType);
}

/**
 * Version 0 was the unversioned prototype shape. This deterministic step also
 * accepts its common aliases (`title`, `kind`, top-level transform fields).
 */
function migrate0To1(input: UnknownRecord): UnknownRecord {
  const metadata = recordOrEmpty(input.metadata);
  const environment = recordOrEmpty(input.environment);
  const sun = mergeRecord(DEFAULT_ENVIRONMENT.sun as unknown as UnknownRecord, environment.sun);
  const fog = mergeRecord(DEFAULT_ENVIRONMENT.fog as unknown as UnknownRecord, environment.fog);
  const spawn = recordOrEmpty(input.spawn);
  const spawnRotation = recordOrEmpty(spawn.rotation);
  const rawEntities = Array.isArray(input.entities) ? input.entities : [];
  const entities = rawEntities.map((rawEntity, index) => {
    const item = recordOrEmpty(rawEntity);
    const typeValue = item.type ?? item.kind;
    const type = isEntityType(typeValue) ? typeValue : 'decoration';
    const existingTransform = recordOrEmpty(item.transform);
    const transform = {
      position: existingTransform.position ?? item.position ?? DEFAULT_TRANSFORM.position,
      rotation: existingTransform.rotation ?? item.rotation ?? DEFAULT_TRANSFORM.rotation,
      scale: existingTransform.scale ?? item.scale ?? DEFAULT_TRANSFORM.scale,
    };
    return {
      id: item.id,
      type: typeValue,
      name: item.name ?? `${type} ${index + 1}`,
      transform,
      params: mergeRecord(defaultParams(type) as unknown as UnknownRecord, item.params),
      appearance: mergeRecord(defaultAppearance(type) as unknown as UnknownRecord, item.appearance),
      ...(item.parentId === undefined ? {} : { parentId: item.parentId }),
      order: item.order ?? index,
      visible: item.visible ?? true,
      locked: item.locked ?? false,
      collision: item.collision ?? { enabled: true },
    };
  });
  const createdAt = metadata.createdAt ?? input.createdAt ?? '1970-01-01T00:00:00.000Z';

  return {
    schemaVersion: 1,
    metadata: {
      id: metadata.id ?? input.id,
      name: metadata.name ?? metadata.title ?? input.name ?? input.title ?? '이름 없는 공원',
      description: metadata.description ?? input.description ?? '',
      createdAt,
      updatedAt: metadata.updatedAt ?? input.updatedAt ?? createdAt,
      author: metadata.author ?? input.author ?? '',
      tags: metadata.tags ?? input.tags ?? [],
    },
    environment: {
      ...DEFAULT_ENVIRONMENT,
      ...environment,
      skyColor: environment.skyColor ?? environment.backgroundColor ?? DEFAULT_ENVIRONMENT.skyColor,
      sun,
      fog,
    },
    spawn: {
      position: spawn.position ?? DEFAULT_TRANSFORM.position,
      yaw: spawn.yaw ?? spawnRotation.y ?? 0,
    },
    entities,
  };
}

const MIGRATIONS: Readonly<Record<number, MigrationStep>> = {
  0: { name: '0-to-1-canonical-park-schema', migrate: migrate0To1 },
};

function versionIssue(value: unknown, message: string): MigrationResult {
  const issue: ValidationIssue = {
    path: '/schemaVersion',
    code: 'unsupported_version',
    message,
  };
  return {
    ok: false,
    issues: [issue],
    ...(typeof value === 'number' && Number.isInteger(value) ? { fromVersion: value } : {}),
  };
}

/**
 * Applies only consecutive N -> N+1 steps, then validates the final document.
 * It is deterministic and does not mutate `input`.
 */
export function migrateLevelDocument(input: unknown): MigrationResult {
  if (!isRecord(input)) {
    return {
      ok: false,
      issues: [{ path: '', code: 'invalid_type', message: 'Expected a level object' }],
    };
  }

  const rawVersion = input.schemaVersion ?? 0;
  if (typeof rawVersion !== 'number' || !Number.isInteger(rawVersion) || rawVersion < 0) {
    return versionIssue(rawVersion, 'Schema version must be a non-negative integer');
  }
  if (rawVersion > CURRENT_SCHEMA_VERSION) {
    return versionIssue(
      rawVersion,
      `Schema version ${rawVersion} is newer than supported version ${CURRENT_SCHEMA_VERSION}`,
    );
  }

  let current: UnknownRecord = { ...input };
  let version = rawVersion;
  const applied: string[] = [];
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) {
      return versionIssue(version, `No migration is registered for schema version ${version}`);
    }
    current = step.migrate(current);
    applied.push(step.name);
    version += 1;
  }

  const validated = validateLevelDocument(current);
  if (!validated.ok) {
    return { ok: false, issues: validated.issues, fromVersion: rawVersion };
  }
  return {
    ok: true,
    value: validated.value,
    fromVersion: rawVersion,
    toVersion: CURRENT_SCHEMA_VERSION,
    applied,
  };
}

export const migrationNames = Object.freeze(
  Object.values(MIGRATIONS).map((migration) => migration.name),
);
