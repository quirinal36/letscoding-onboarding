import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_ENVIRONMENT,
  asUUID,
  defaultAppearance,
  type LevelDocument,
  type ParkEntity,
  type Transform,
} from '../domain';

export const BENCHMARK_SEED = 'PPC-M5-BENCH-01' as const;

export const BENCHMARK_SCENES = {
  'park-500': { terrain: 240, structure: 80, vegetation: 120, prop: 60 },
  'park-1000': { terrain: 420, structure: 160, vegetation: 300, prop: 120 },
} as const;

export type BenchmarkSceneName = keyof typeof BENCHMARK_SCENES;
export type BenchmarkCategory = keyof (typeof BENCHMARK_SCENES)['park-500'];

const PALETTE = [
  '#a8ddb5',
  '#ffd6ba',
  '#c9c3f2',
  '#f7c6d9',
  '#fff1a8',
  '#86d3a1',
  '#ffe28a',
  '#ffb7a5',
  '#9ed9ea',
  '#72c9b8',
  '#fa8679',
  '#82bd58',
  '#f49aa2',
  '#78b85c',
  '#a78bd8',
  '#ffe0bf',
  '#c9b9ee',
  '#ffda68',
  '#8fcfdd',
  '#f4aec4',
  '#b7e3a1',
  '#f5c17c',
  '#aea2e8',
  '#91d8cb',
] as const;

function fixtureUuid(scene: BenchmarkSceneName, index: number): ReturnType<typeof asUUID> {
  const sceneCode = scene === 'park-500' ? '8500' : '9000';
  return asUUID(`b3e00000-0000-4000-${sceneCode}-${index.toString(16).padStart(12, '0')}`);
}

function transform(index: number, count: number): Transform {
  const side = Math.ceil(Math.sqrt(count));
  const row = Math.floor(index / side);
  const column = index % side;
  return {
    position: {
      x: (column - side / 2) * 2.6 + ((index * 17) % 5) * 0.08,
      y: 0,
      z: (row - side / 2) * 2.6 + ((index * 29) % 5) * 0.08,
    },
    rotation: { x: 0, y: (index * 37) % 360, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function common(scene: BenchmarkSceneName, index: number, count: number, name: string) {
  return {
    id: fixtureUuid(scene, index + 1),
    name: `${name} ${index + 1}`,
    transform: transform(index, count),
    order: index,
    visible: true,
    locked: false,
    collision: { enabled: true },
  } as const;
}

function appearance(type: ParkEntity['type'], index: number) {
  return { ...defaultAppearance(type), color: PALETTE[index % PALETTE.length]! };
}

function terrainEntity(scene: BenchmarkSceneName, index: number, count: number): ParkEntity {
  const base = common(scene, index, count, index % 3 === 0 ? '지면' : '산책로');
  if (index % 3 === 0) {
    return {
      ...base,
      type: 'ground',
      params: { width: 2.8, depth: 2.8, height: 0.24, cornerRadius: 0.24 },
      appearance: appearance('ground', index),
    };
  }
  return {
    ...base,
    type: 'path',
    params: { width: 1.6, length: 2.5, thickness: 0.12, cornerRadius: 0.2 },
    appearance: appearance('path', index),
  };
}

function structureEntity(scene: BenchmarkSceneName, index: number, count: number): ParkEntity {
  const variant = index % 4;
  const base = common(scene, index, count, ['플랫폼', '램프', '난간', '조명'][variant]!);
  if (variant === 0) {
    return {
      ...base,
      type: 'platform',
      params: { width: 2.2, depth: 2.2, height: 0.5, cornerRadius: 0.24 },
      appearance: appearance('platform', index),
    };
  }
  if (variant === 1) {
    return {
      ...base,
      type: 'slope',
      params: { width: 1.5, length: 2.4, rise: 0.5 },
      appearance: appearance('slope', index),
    };
  }
  if (variant === 2) {
    return {
      ...base,
      type: 'railing',
      params: { length: 2.2, height: 0.9, postSpacing: 0.55 },
      appearance: appearance('railing', index),
    };
  }
  return {
    ...base,
    type: 'light',
    params: {
      style: index % 2 ? 'bollard' : 'lamp-post',
      intensity: 1.5,
      range: 6,
      castShadow: false,
    },
    appearance: appearance('light', index),
  };
}

function vegetationEntity(scene: BenchmarkSceneName, index: number, count: number): ParkEntity {
  const species = ['round-tree', 'cone-tree', 'shrub', 'flower-cluster', 'grass-tuft'] as const;
  return {
    ...common(scene, index, count, '식재'),
    type: 'plant',
    params: {
      species: species[index % species.length]!,
      canopyScale: 0.8 + (index % 5) * 0.1,
      variation: index % 11,
    },
    appearance: appearance('plant', index),
  };
}

function propEntity(scene: BenchmarkSceneName, index: number, count: number): ParkEntity {
  const base = common(scene, index, count, index % 2 ? '장식' : '휴게 시설');
  if (index % 2 === 0) {
    return {
      ...base,
      type: 'seating',
      params: { style: index % 4 ? 'bench' : 'picnic-table', seats: index % 4 ? 3 : 4 },
      appearance: appearance('seating', index),
    };
  }
  const styles = ['fountain', 'sign', 'bin', 'planter', 'arch'] as const;
  return {
    ...base,
    type: 'decoration',
    params: { style: styles[index % styles.length]!, variant: index % 7 },
    appearance: appearance('decoration', index),
  };
}

export function benchmarkCategory(entity: ParkEntity): BenchmarkCategory {
  if (entity.type === 'ground' || entity.type === 'path') return 'terrain';
  if (entity.type === 'plant') return 'vegetation';
  if (entity.type === 'seating' || entity.type === 'decoration') return 'prop';
  return 'structure';
}

/** Creates the exact deterministic 500/1,000-entity M5 performance fixtures. */
export function createBenchmarkLevel(scene: BenchmarkSceneName): LevelDocument {
  const spec = BENCHMARK_SCENES[scene];
  const count = Object.values(spec).reduce((sum, value) => sum + value, 0);
  const entities: ParkEntity[] = [];
  const append = (
    categoryCount: number,
    factory: (sceneName: BenchmarkSceneName, index: number, total: number) => ParkEntity,
  ) => {
    for (let offset = 0; offset < categoryCount; offset += 1) {
      entities.push(factory(scene, entities.length, count));
    }
  };
  append(spec.terrain, terrainEntity);
  append(spec.structure, structureEntity);
  append(spec.vegetation, vegetationEntity);
  append(spec.prop, propEntity);

  const timestamp = '2026-08-23T00:00:00.000Z';
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    metadata: {
      id: fixtureUuid(scene, 0),
      name: `${scene} performance fixture`,
      description: `${BENCHMARK_SEED}로 생성한 결정적 성능 측정 장면`,
      author: 'Pastel Park Creator',
      createdAt: timestamp,
      updatedAt: timestamp,
      tags: ['benchmark', scene, BENCHMARK_SEED.toLowerCase()],
    },
    environment: {
      ...DEFAULT_ENVIRONMENT,
      sun: { ...DEFAULT_ENVIRONMENT.sun },
      fog: { ...DEFAULT_ENVIRONMENT.fog, far: 180 },
    },
    spawn: { position: { x: 0, y: 0.25, z: 0 }, yaw: 180 },
    entities,
  };
}
