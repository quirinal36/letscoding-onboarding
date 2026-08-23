import {
  CURRENT_SCHEMA_VERSION,
  asUUID,
  type GroundEntity,
  type LevelDocument,
} from '../../src/domain';

export const LEVEL_ID = asUUID('10000000-0000-4000-8000-000000000001');
export const GROUND_ID = asUUID('20000000-0000-4000-8000-000000000002');

export function makeLevel(overrides: Partial<LevelDocument> = {}): LevelDocument {
  const ground: GroundEntity = {
    id: GROUND_ID,
    type: 'ground',
    name: 'Mint lawn',
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    params: { width: 12, depth: 10, height: 0.25, cornerRadius: 0.5 },
    appearance: {
      color: '#A8DDB5',
      material: 'soft-plastic',
      opacity: 1,
      roughness: 0.72,
      metalness: 0,
    },
    order: 0,
    visible: true,
    locked: false,
  };
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    metadata: {
      id: LEVEL_ID,
      name: 'Toy Park',
      description: 'A tiny pastel park',
      createdAt: '2026-08-23T00:00:00.000Z',
      updatedAt: '2026-08-23T00:00:00.000Z',
      author: 'Codex',
      tags: ['pastel', 'starter'],
    },
    environment: {
      preset: 'pastel-day',
      skyColor: '#CFEFFF',
      groundColor: '#BFE8C2',
      ambientIntensity: 0.8,
      sun: {
        color: '#FFF3D6',
        intensity: 1.2,
        rotation: { x: 45, y: -35, z: 0 },
      },
      fog: { enabled: true, color: '#EAF8FF', near: 35, far: 120 },
    },
    spawn: { position: { x: 0, y: 1, z: 0 }, yaw: 0 },
    entities: [ground],
    ...overrides,
  };
}
