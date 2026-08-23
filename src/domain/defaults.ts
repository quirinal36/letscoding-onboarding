import type {
  EntityAppearance,
  EntityType,
  LevelDocument,
  LevelEnvironment,
  ParkEntity,
  Transform,
  UUID,
} from './types';
import { CURRENT_SCHEMA_VERSION } from './types';
import { createUUID } from './uuid';
import { createEnvironmentPreset } from './environmentPresets';

export const DEFAULT_TRANSFORM: Transform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

export const DEFAULT_ENVIRONMENT: LevelEnvironment = createEnvironmentPreset('pastel-day');

const COLOR_BY_TYPE: Readonly<Record<EntityType, string>> = {
  ground: '#a8ddb5',
  path: '#ffd6ba',
  platform: '#c9c3f2',
  slope: '#f7c6d9',
  railing: '#fff1a8',
  plant: '#86d3a1',
  light: '#ffe28a',
  seating: '#ffb7a5',
  decoration: '#9ed9ea',
};

export function defaultAppearance(type: EntityType): EntityAppearance {
  return {
    color: COLOR_BY_TYPE[type],
    material: type === 'light' ? 'emissive' : 'soft-plastic',
    opacity: 1,
    roughness: 0.72,
    metalness: 0,
    ...(type === 'light' ? { emissiveColor: '#fff1a8', emissiveIntensity: 1.1 } : {}),
  };
}

export function defaultParams(type: EntityType): ParkEntity['params'] {
  switch (type) {
    case 'ground':
      return { width: 10, depth: 10, height: 0.25, cornerRadius: 0.4 };
    case 'path':
      return { width: 2, length: 4, thickness: 0.15, cornerRadius: 0.3 };
    case 'platform':
      return { width: 4, depth: 4, height: 0.6, cornerRadius: 0.35 };
    case 'slope':
      return { width: 2, length: 4, rise: 1 };
    case 'railing':
      return { length: 3, height: 1, postSpacing: 0.75 };
    case 'plant':
      return { species: 'round-tree', canopyScale: 1, variation: 0 };
    case 'light':
      return { style: 'lamp-post', intensity: 2, range: 8, castShadow: true };
    case 'seating':
      return { style: 'bench', seats: 3 };
    case 'decoration':
      return { style: 'planter', variant: 0 };
  }
}

export interface CreateEmptyLevelOptions {
  readonly id?: UUID;
  readonly name?: string;
  readonly description?: string;
  readonly author?: string;
  readonly now?: string;
  readonly randomUUID?: () => string;
}

export function createEmptyLevelDocument(options: CreateEmptyLevelOptions = {}): LevelDocument {
  const now = options.now ?? new Date().toISOString();
  const id = options.id ?? createUUID(options.randomUUID);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    metadata: {
      id,
      name: options.name?.trim() || '새 파스텔 공원',
      description: options.description?.trim() ?? '',
      createdAt: now,
      updatedAt: now,
      author: options.author?.trim() ?? '',
      tags: [],
    },
    environment: DEFAULT_ENVIRONMENT,
    spawn: { position: { x: 0, y: 1, z: 0 }, yaw: 0 },
    entities: [],
  };
}
