import {
  CURRENT_SCHEMA_VERSION,
  type DecorationStyle,
  type EntityAppearance,
  type EntityType,
  type EnvironmentPreset,
  type LevelDocument,
  type LevelEnvironment,
  type LightStyle,
  type MaterialStyle,
  type ParkEntity,
  type PlantSpecies,
  type SeatingStyle,
  type Transform,
  type UUID,
  type ValidationIssue,
  type ValidationResult,
  type Vec3,
} from './types';
import { isUUID } from './uuid';

export const LEVEL_LIMITS = {
  maxEntities: 5_000,
  maxNameLength: 80,
  maxDescriptionLength: 2_000,
  maxTags: 20,
  maxTagLength: 32,
  maxCoordinate: 10_000,
  maxDimension: 1_000,
} as const;

const ENTITY_TYPES = [
  'ground',
  'path',
  'platform',
  'slope',
  'railing',
  'plant',
  'light',
  'seating',
  'decoration',
] as const;
const MATERIALS = ['matte', 'soft-plastic', 'wood', 'stone', 'metal', 'glass', 'emissive'] as const;
const ENVIRONMENT_PRESETS = [
  'pastel-day',
  'peach-sunset',
  'mint-morning',
  'lavender-evening',
] as const;
const PLANT_SPECIES = ['round-tree', 'cone-tree', 'shrub', 'flower-cluster', 'grass-tuft'] as const;
const LIGHT_STYLES = ['lamp-post', 'bollard', 'string-light'] as const;
const SEATING_STYLES = ['bench', 'picnic-table', 'stool'] as const;
const DECORATION_STYLES = ['fountain', 'sign', 'bin', 'planter', 'arch'] as const;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

type UnknownRecord = Record<string, unknown>;

function pointer(parent: string, segment: string | number): string {
  const escaped = String(segment).replaceAll('~', '~0').replaceAll('/', '~1');
  return `${parent}/${escaped}`;
}

class Reader {
  readonly issues: ValidationIssue[] = [];

  issue(path: string, code: ValidationIssue['code'], message: string): void {
    this.issues.push({ path, code, message });
  }

  record(value: unknown, path: string): UnknownRecord {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      this.issue(path, 'invalid_type', 'Expected an object');
      return {};
    }
    return value as UnknownRecord;
  }

  array(value: unknown, path: string): unknown[] {
    if (!Array.isArray(value)) {
      this.issue(path, 'invalid_type', 'Expected an array');
      return [];
    }
    return value;
  }

  string(
    value: unknown,
    path: string,
    options: { min?: number; max?: number; pattern?: RegExp } = {},
  ): string {
    if (typeof value !== 'string') {
      this.issue(path, value === undefined ? 'missing_value' : 'invalid_type', 'Expected a string');
      return '';
    }
    if ((options.min ?? 0) > value.length || value.length > (options.max ?? Infinity)) {
      this.issue(path, 'limit_exceeded', 'String length is outside the allowed range');
    }
    if (options.pattern && !options.pattern.test(value)) {
      this.issue(path, 'invalid_value', 'String has an invalid format');
    }
    return value;
  }

  number(
    value: unknown,
    path: string,
    options: { min?: number; max?: number; integer?: boolean } = {},
  ): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      this.issue(
        path,
        value === undefined ? 'missing_value' : 'invalid_type',
        'Expected a finite number',
      );
      return 0;
    }
    if (value < (options.min ?? -Infinity) || value > (options.max ?? Infinity)) {
      this.issue(path, 'invalid_value', 'Number is outside the allowed range');
    }
    if (options.integer && !Number.isInteger(value)) {
      this.issue(path, 'invalid_value', 'Expected an integer');
    }
    return value;
  }

  boolean(value: unknown, path: string): boolean {
    if (typeof value !== 'boolean') {
      this.issue(
        path,
        value === undefined ? 'missing_value' : 'invalid_type',
        'Expected a boolean',
      );
      return false;
    }
    return value;
  }

  enumeration<T extends string>(value: unknown, allowed: readonly T[], path: string): T {
    if (typeof value !== 'string' || !allowed.includes(value as T)) {
      this.issue(path, 'invalid_value', `Expected one of: ${allowed.join(', ')}`);
      return allowed[0]!;
    }
    return value as T;
  }

  uuid(value: unknown, path: string): UUID {
    if (!isUUID(value)) {
      this.issue(path, 'invalid_value', 'Expected a canonical UUID');
      return '00000000-0000-0000-0000-000000000000' as UUID;
    }
    return value.toLowerCase() as UUID;
  }

  color(value: unknown, path: string): string {
    return this.string(value, path, { pattern: HEX_COLOR }).toLowerCase();
  }
}

function vec3(reader: Reader, value: unknown, path: string, limit: number): Vec3 {
  const record = reader.record(value, path);
  return {
    x: reader.number(record.x, pointer(path, 'x'), { min: -limit, max: limit }),
    y: reader.number(record.y, pointer(path, 'y'), { min: -limit, max: limit }),
    z: reader.number(record.z, pointer(path, 'z'), { min: -limit, max: limit }),
  };
}

function transform(reader: Reader, value: unknown, path: string): Transform {
  const record = reader.record(value, path);
  const scale = vec3(reader, record.scale, pointer(path, 'scale'), LEVEL_LIMITS.maxDimension);
  for (const axis of ['x', 'y', 'z'] as const) {
    if (scale[axis] <= 0) {
      reader.issue(
        pointer(pointer(path, 'scale'), axis),
        'invalid_value',
        'Scale must be greater than zero',
      );
    }
  }
  return {
    position: vec3(reader, record.position, pointer(path, 'position'), LEVEL_LIMITS.maxCoordinate),
    rotation: vec3(reader, record.rotation, pointer(path, 'rotation'), 360_000),
    scale,
  };
}

function appearance(reader: Reader, value: unknown, path: string): EntityAppearance {
  const record = reader.record(value, path);
  const emissiveColor = record.emissiveColor;
  const emissiveIntensity = record.emissiveIntensity;
  return {
    color: reader.color(record.color, pointer(path, 'color')),
    material: reader.enumeration(
      record.material,
      MATERIALS,
      pointer(path, 'material'),
    ) as MaterialStyle,
    opacity: reader.number(record.opacity, pointer(path, 'opacity'), { min: 0, max: 1 }),
    roughness: reader.number(record.roughness, pointer(path, 'roughness'), { min: 0, max: 1 }),
    metalness: reader.number(record.metalness, pointer(path, 'metalness'), { min: 0, max: 1 }),
    ...(emissiveColor === undefined
      ? {}
      : { emissiveColor: reader.color(emissiveColor, pointer(path, 'emissiveColor')) }),
    ...(emissiveIntensity === undefined
      ? {}
      : {
          emissiveIntensity: reader.number(emissiveIntensity, pointer(path, 'emissiveIntensity'), {
            min: 0,
            max: 100,
          }),
        }),
  };
}

function positiveDimension(reader: Reader, value: unknown, path: string): number {
  return reader.number(value, path, { min: 0.01, max: LEVEL_LIMITS.maxDimension });
}

function entityParams(
  reader: Reader,
  type: EntityType,
  value: unknown,
  path: string,
): ParkEntity['params'] {
  const record = reader.record(value, path);
  switch (type) {
    case 'ground':
    case 'platform':
      return {
        width: positiveDimension(reader, record.width, pointer(path, 'width')),
        depth: positiveDimension(reader, record.depth, pointer(path, 'depth')),
        height: positiveDimension(reader, record.height, pointer(path, 'height')),
        cornerRadius: reader.number(record.cornerRadius, pointer(path, 'cornerRadius'), {
          min: 0,
          max: LEVEL_LIMITS.maxDimension,
        }),
      };
    case 'path':
      return {
        width: positiveDimension(reader, record.width, pointer(path, 'width')),
        length: positiveDimension(reader, record.length, pointer(path, 'length')),
        thickness: positiveDimension(reader, record.thickness, pointer(path, 'thickness')),
        cornerRadius: reader.number(record.cornerRadius, pointer(path, 'cornerRadius'), {
          min: 0,
          max: LEVEL_LIMITS.maxDimension,
        }),
      };
    case 'slope':
      return {
        width: positiveDimension(reader, record.width, pointer(path, 'width')),
        length: positiveDimension(reader, record.length, pointer(path, 'length')),
        rise: positiveDimension(reader, record.rise, pointer(path, 'rise')),
      };
    case 'railing':
      return {
        length: positiveDimension(reader, record.length, pointer(path, 'length')),
        height: positiveDimension(reader, record.height, pointer(path, 'height')),
        postSpacing: positiveDimension(reader, record.postSpacing, pointer(path, 'postSpacing')),
      };
    case 'plant':
      return {
        species: reader.enumeration(
          record.species,
          PLANT_SPECIES,
          pointer(path, 'species'),
        ) as PlantSpecies,
        canopyScale: reader.number(record.canopyScale, pointer(path, 'canopyScale'), {
          min: 0.1,
          max: 20,
        }),
        variation: reader.number(record.variation, pointer(path, 'variation'), {
          min: 0,
          max: 999_999,
          integer: true,
        }),
      };
    case 'light':
      return {
        style: reader.enumeration(record.style, LIGHT_STYLES, pointer(path, 'style')) as LightStyle,
        intensity: reader.number(record.intensity, pointer(path, 'intensity'), {
          min: 0,
          max: 100,
        }),
        range: reader.number(record.range, pointer(path, 'range'), { min: 0.1, max: 1_000 }),
        castShadow: reader.boolean(record.castShadow, pointer(path, 'castShadow')),
      };
    case 'seating':
      return {
        style: reader.enumeration(
          record.style,
          SEATING_STYLES,
          pointer(path, 'style'),
        ) as SeatingStyle,
        seats: reader.number(record.seats, pointer(path, 'seats'), {
          min: 1,
          max: 20,
          integer: true,
        }),
      };
    case 'decoration':
      return {
        style: reader.enumeration(
          record.style,
          DECORATION_STYLES,
          pointer(path, 'style'),
        ) as DecorationStyle,
        variant: reader.number(record.variant, pointer(path, 'variant'), {
          min: 0,
          max: 999,
          integer: true,
        }),
      };
  }
}

function entity(reader: Reader, value: unknown, path: string): ParkEntity {
  const record = reader.record(value, path);
  const type = reader.enumeration(record.type, ENTITY_TYPES, pointer(path, 'type')) as EntityType;
  const parentId = record.parentId;
  const base = {
    id: reader.uuid(record.id, pointer(path, 'id')),
    type,
    name: reader
      .string(record.name, pointer(path, 'name'), { min: 1, max: LEVEL_LIMITS.maxNameLength })
      .trim(),
    transform: transform(reader, record.transform, pointer(path, 'transform')),
    params: entityParams(reader, type, record.params, pointer(path, 'params')),
    appearance: appearance(reader, record.appearance, pointer(path, 'appearance')),
    ...(parentId === undefined
      ? {}
      : { parentId: reader.uuid(parentId, pointer(path, 'parentId')) }),
    order: reader.number(record.order, pointer(path, 'order'), {
      min: 0,
      max: Number.MAX_SAFE_INTEGER,
      integer: true,
    }),
    visible: reader.boolean(record.visible, pointer(path, 'visible')),
    locked: reader.boolean(record.locked, pointer(path, 'locked')),
    collision:
      record.collision === undefined
        ? { enabled: true }
        : {
            enabled: reader.boolean(
              reader.record(record.collision, pointer(path, 'collision')).enabled,
              pointer(pointer(path, 'collision'), 'enabled'),
            ),
          },
  };
  return base as ParkEntity;
}

function environment(reader: Reader, value: unknown, path: string): LevelEnvironment {
  const record = reader.record(value, path);
  const sun = reader.record(record.sun, pointer(path, 'sun'));
  const fog = reader.record(record.fog, pointer(path, 'fog'));
  const near = reader.number(fog.near, pointer(pointer(path, 'fog'), 'near'), {
    min: 0,
    max: LEVEL_LIMITS.maxCoordinate,
  });
  const far = reader.number(fog.far, pointer(pointer(path, 'fog'), 'far'), {
    min: 0,
    max: LEVEL_LIMITS.maxCoordinate,
  });
  if (near >= far) {
    reader.issue(pointer(path, 'fog'), 'invalid_value', 'Fog near must be less than fog far');
  }
  return {
    preset: reader.enumeration(
      record.preset,
      ENVIRONMENT_PRESETS,
      pointer(path, 'preset'),
    ) as EnvironmentPreset,
    skyColor: reader.color(record.skyColor, pointer(path, 'skyColor')),
    groundColor: reader.color(record.groundColor, pointer(path, 'groundColor')),
    ambientIntensity: reader.number(record.ambientIntensity, pointer(path, 'ambientIntensity'), {
      min: 0,
      max: 10,
    }),
    sun: {
      color: reader.color(sun.color, pointer(pointer(path, 'sun'), 'color')),
      intensity: reader.number(sun.intensity, pointer(pointer(path, 'sun'), 'intensity'), {
        min: 0,
        max: 100,
      }),
      rotation: vec3(reader, sun.rotation, pointer(pointer(path, 'sun'), 'rotation'), 360_000),
    },
    fog: {
      enabled: reader.boolean(fog.enabled, pointer(pointer(path, 'fog'), 'enabled')),
      color: reader.color(fog.color, pointer(pointer(path, 'fog'), 'color')),
      near,
      far,
    },
  };
}

function validateEntityGraph(reader: Reader, entities: readonly ParkEntity[]): void {
  const ids = new Set<UUID>();
  const parents = new Map<UUID, UUID>();
  entities.forEach((item, index) => {
    if (ids.has(item.id)) {
      reader.issue(
        pointer(pointer('', 'entities'), index),
        'duplicate_id',
        `Duplicate entity id ${item.id}`,
      );
    }
    ids.add(item.id);
    if (item.parentId) parents.set(item.id, item.parentId);
  });
  entities.forEach((item, index) => {
    if (item.parentId && !ids.has(item.parentId)) {
      reader.issue(
        pointer(pointer(pointer('', 'entities'), index), 'parentId'),
        'dangling_reference',
        `Parent ${item.parentId} does not exist`,
      );
    }
  });

  for (const start of parents.keys()) {
    const visited = new Set<UUID>();
    let current: UUID | undefined = start;
    while (current && parents.has(current)) {
      if (visited.has(current)) {
        reader.issue('/entities', 'cycle', `Parent cycle includes ${current}`);
        break;
      }
      visited.add(current);
      current = parents.get(current);
    }
  }
}

/** Validates unknown JSON and returns a freshly reconstructed canonical document. */
export function validateLevelDocument(value: unknown): ValidationResult<LevelDocument> {
  const reader = new Reader();
  const root = reader.record(value, '');
  const schemaVersion = reader.number(root.schemaVersion, '/schemaVersion', {
    min: CURRENT_SCHEMA_VERSION,
    max: CURRENT_SCHEMA_VERSION,
    integer: true,
  });
  if (schemaVersion !== CURRENT_SCHEMA_VERSION) {
    reader.issue(
      '/schemaVersion',
      'unsupported_version',
      `Expected schema version ${CURRENT_SCHEMA_VERSION}`,
    );
  }

  const metadataRecord = reader.record(root.metadata, '/metadata');
  const rawTags = reader.array(metadataRecord.tags, '/metadata/tags');
  if (rawTags.length > LEVEL_LIMITS.maxTags) {
    reader.issue(
      '/metadata/tags',
      'limit_exceeded',
      `At most ${LEVEL_LIMITS.maxTags} tags are allowed`,
    );
  }
  const tags = rawTags.map((tag, index) =>
    reader.string(tag, pointer('/metadata/tags', index), { max: LEVEL_LIMITS.maxTagLength }).trim(),
  );
  if (new Set(tags).size !== tags.length) {
    reader.issue('/metadata/tags', 'invalid_value', 'Tags must be unique');
  }

  const createdAt = reader.string(metadataRecord.createdAt, '/metadata/createdAt');
  const updatedAt = reader.string(metadataRecord.updatedAt, '/metadata/updatedAt');
  if (!Number.isFinite(Date.parse(createdAt))) {
    reader.issue('/metadata/createdAt', 'invalid_value', 'Expected an ISO date string');
  }
  if (!Number.isFinite(Date.parse(updatedAt))) {
    reader.issue('/metadata/updatedAt', 'invalid_value', 'Expected an ISO date string');
  }

  const rawEntities = reader.array(root.entities, '/entities');
  if (rawEntities.length > LEVEL_LIMITS.maxEntities) {
    reader.issue(
      '/entities',
      'limit_exceeded',
      `At most ${LEVEL_LIMITS.maxEntities} entities are allowed`,
    );
  }
  const entities = rawEntities
    .slice(0, LEVEL_LIMITS.maxEntities)
    .map((item, index) => entity(reader, item, pointer('/entities', index)));
  validateEntityGraph(reader, entities);

  const spawnRecord = reader.record(root.spawn, '/spawn');
  const document: LevelDocument = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    metadata: {
      id: reader.uuid(metadataRecord.id, '/metadata/id'),
      name: reader
        .string(metadataRecord.name, '/metadata/name', {
          min: 1,
          max: LEVEL_LIMITS.maxNameLength,
        })
        .trim(),
      description: reader
        .string(metadataRecord.description, '/metadata/description', {
          max: LEVEL_LIMITS.maxDescriptionLength,
        })
        .trim(),
      createdAt,
      updatedAt,
      author: reader
        .string(metadataRecord.author, '/metadata/author', { max: LEVEL_LIMITS.maxNameLength })
        .trim(),
      tags,
    },
    environment: environment(reader, root.environment, '/environment'),
    spawn: {
      position: vec3(reader, spawnRecord.position, '/spawn/position', LEVEL_LIMITS.maxCoordinate),
      yaw: reader.number(spawnRecord.yaw, '/spawn/yaw', { min: -360_000, max: 360_000 }),
    },
    entities,
  };

  return reader.issues.length === 0
    ? { ok: true, value: document, issues: [] }
    : { ok: false, issues: reader.issues };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function wrapDegrees(value: number): number {
  const wrapped = value % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

function normalizeVec3(value: Vec3, coordinate = true): Vec3 {
  const limit = coordinate ? LEVEL_LIMITS.maxCoordinate : LEVEL_LIMITS.maxDimension;
  return {
    x: clamp(value.x, -limit, limit),
    y: clamp(value.y, -limit, limit),
    z: clamp(value.z, -limit, limit),
  };
}

function normalizeTransform(value: Transform): Transform {
  return {
    position: normalizeVec3(value.position),
    rotation: {
      x: wrapDegrees(value.rotation.x),
      y: wrapDegrees(value.rotation.y),
      z: wrapDegrees(value.rotation.z),
    },
    scale: {
      x: clamp(value.scale.x, 0.01, LEVEL_LIMITS.maxDimension),
      y: clamp(value.scale.y, 0.01, LEVEL_LIMITS.maxDimension),
      z: clamp(value.scale.z, 0.01, LEVEL_LIMITS.maxDimension),
    },
  };
}

function normalizeAppearance(value: EntityAppearance): EntityAppearance {
  return {
    color: value.color.toLowerCase(),
    material: value.material,
    opacity: clamp(value.opacity, 0, 1),
    roughness: clamp(value.roughness, 0, 1),
    metalness: clamp(value.metalness, 0, 1),
    ...(value.emissiveColor ? { emissiveColor: value.emissiveColor.toLowerCase() } : {}),
    ...(value.emissiveIntensity === undefined
      ? {}
      : { emissiveIntensity: clamp(value.emissiveIntensity, 0, 100) }),
  };
}

function normalizeEntity(value: ParkEntity, index: number): ParkEntity {
  const common = {
    ...value,
    name: value.name.trim().slice(0, LEVEL_LIMITS.maxNameLength) || `${value.type} ${index + 1}`,
    transform: normalizeTransform(value.transform),
    appearance: normalizeAppearance(value.appearance),
    order: Math.max(0, Math.trunc(value.order)),
  };
  const dimension = (number: number) => clamp(number, 0.01, LEVEL_LIMITS.maxDimension);
  switch (value.type) {
    case 'ground':
    case 'platform':
      return {
        ...common,
        type: value.type,
        params: {
          width: dimension(value.params.width),
          depth: dimension(value.params.depth),
          height: dimension(value.params.height),
          cornerRadius: clamp(value.params.cornerRadius, 0, LEVEL_LIMITS.maxDimension),
        },
      } as ParkEntity;
    case 'path':
      return {
        ...common,
        type: value.type,
        params: {
          width: dimension(value.params.width),
          length: dimension(value.params.length),
          thickness: dimension(value.params.thickness),
          cornerRadius: clamp(value.params.cornerRadius, 0, LEVEL_LIMITS.maxDimension),
        },
      } as ParkEntity;
    case 'slope':
      return {
        ...common,
        params: {
          width: dimension(value.params.width),
          length: dimension(value.params.length),
          rise: dimension(value.params.rise),
        },
      } as ParkEntity;
    case 'railing':
      return {
        ...common,
        params: {
          length: dimension(value.params.length),
          height: dimension(value.params.height),
          postSpacing: dimension(value.params.postSpacing),
        },
      } as ParkEntity;
    case 'plant':
      return {
        ...common,
        params: {
          ...value.params,
          canopyScale: clamp(value.params.canopyScale, 0.1, 20),
          variation: Math.max(0, Math.trunc(value.params.variation)),
        },
      } as ParkEntity;
    case 'light':
      return {
        ...common,
        params: {
          ...value.params,
          intensity: clamp(value.params.intensity, 0, 100),
          range: clamp(value.params.range, 0.1, 1_000),
        },
      } as ParkEntity;
    case 'seating':
      return {
        ...common,
        params: { ...value.params, seats: clamp(Math.trunc(value.params.seats), 1, 20) },
      } as ParkEntity;
    case 'decoration':
      return {
        ...common,
        params: { ...value.params, variant: clamp(Math.trunc(value.params.variant), 0, 999) },
      } as ParkEntity;
  }
}

/**
 * Pure canonicalization for an already typed document. It never mutates the
 * input. Unknown external JSON must go through validation/migration first.
 */
export function normalizeLevelDocument(document: LevelDocument): LevelDocument {
  const tags = Array.from(
    new Set(
      document.metadata.tags
        .map((tag) => tag.trim().slice(0, LEVEL_LIMITS.maxTagLength))
        .filter(Boolean),
    ),
  ).slice(0, LEVEL_LIMITS.maxTags);
  const fogNear = clamp(document.environment.fog.near, 0, LEVEL_LIMITS.maxCoordinate - 0.01);
  const fogFar = clamp(document.environment.fog.far, fogNear + 0.01, LEVEL_LIMITS.maxCoordinate);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    metadata: {
      ...document.metadata,
      name: document.metadata.name.trim().slice(0, LEVEL_LIMITS.maxNameLength) || '이름 없는 공원',
      description: document.metadata.description.trim().slice(0, LEVEL_LIMITS.maxDescriptionLength),
      author: document.metadata.author.trim().slice(0, LEVEL_LIMITS.maxNameLength),
      tags,
    },
    environment: {
      ...document.environment,
      skyColor: document.environment.skyColor.toLowerCase(),
      groundColor: document.environment.groundColor.toLowerCase(),
      ambientIntensity: clamp(document.environment.ambientIntensity, 0, 10),
      sun: {
        ...document.environment.sun,
        color: document.environment.sun.color.toLowerCase(),
        intensity: clamp(document.environment.sun.intensity, 0, 100),
        rotation: {
          x: wrapDegrees(document.environment.sun.rotation.x),
          y: wrapDegrees(document.environment.sun.rotation.y),
          z: wrapDegrees(document.environment.sun.rotation.z),
        },
      },
      fog: {
        ...document.environment.fog,
        color: document.environment.fog.color.toLowerCase(),
        near: fogNear,
        far: fogFar,
      },
    },
    spawn: {
      position: normalizeVec3(document.spawn.position),
      yaw: wrapDegrees(document.spawn.yaw),
    },
    entities: document.entities
      .slice(0, LEVEL_LIMITS.maxEntities)
      .map((item, index) => normalizeEntity(item, index)),
  };
}
