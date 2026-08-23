import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_ENVIRONMENT,
  createUUID,
  defaultAppearance,
  type LevelDocument,
  type ParkEntity,
  type Transform,
} from '../domain';

const transform = (x: number, y: number, z: number, rotationY = 0, scale = 1): Transform => ({
  position: { x, y, z },
  rotation: { x: 0, y: rotationY, z: 0 },
  scale: { x: scale, y: scale, z: scale },
});

const base = (name: string, value: Transform, order: number) => ({
  id: createUUID(),
  name,
  transform: value,
  order,
  visible: true,
  locked: false,
  collision: { enabled: true },
});

export function createStarterPark(name = '나의 파스텔 공원'): LevelDocument {
  const now = new Date().toISOString();
  const entities: ParkEntity[] = [
    {
      ...base('민트 잔디 베이스', transform(0, 0, 0), 0),
      type: 'ground',
      params: { width: 18, depth: 14, height: 0.35, cornerRadius: 0.65 },
      appearance: defaultAppearance('ground'),
      locked: true,
    },
    {
      ...base('복숭아 산책로', transform(-2.7, 0.36, 0, 0), 1),
      type: 'path',
      params: { width: 2.5, length: 11.5, thickness: 0.12, cornerRadius: 0.28 },
      appearance: { ...defaultAppearance('path'), color: '#ffe0bf' },
    },
    {
      ...base('라벤더 전망대', transform(2.8, 0.36, -2.7), 2),
      type: 'platform',
      params: { width: 5, depth: 4.2, height: 0.85, cornerRadius: 0.42 },
      appearance: { ...defaultAppearance('platform'), color: '#c9b9ee' },
    },
    {
      ...base('버터 램프', transform(2.8, 0.48, 1.3, 0), 3),
      type: 'slope',
      params: { width: 2.1, length: 3.7, rise: 0.8 },
      appearance: { ...defaultAppearance('slope'), color: '#ffda68' },
    },
    {
      ...base('아쿠아 난간 왼쪽', transform(0.55, 1.25, -2.7, 90), 4),
      type: 'railing',
      params: { length: 4.2, height: 0.9, postSpacing: 0.7 },
      appearance: { ...defaultAppearance('railing'), color: '#72c9b8' },
    },
    {
      ...base('아쿠아 난간 뒤쪽', transform(2.8, 1.25, -4.65, 0), 5),
      type: 'railing',
      params: { length: 4.5, height: 0.9, postSpacing: 0.75 },
      appearance: { ...defaultAppearance('railing'), color: '#72c9b8' },
    },
    {
      ...base('둥근 나무', transform(-6.3, 0.35, -4.5, 0, 1.15), 6),
      type: 'plant',
      params: { species: 'round-tree', canopyScale: 1.1, variation: 1 },
      appearance: { ...defaultAppearance('plant'), color: '#82bd58' },
    },
    {
      ...base('분홍 나무', transform(6.3, 0.35, -4.5, 0, 1.05), 7),
      type: 'plant',
      params: { species: 'round-tree', canopyScale: 1.05, variation: 2 },
      appearance: { ...defaultAppearance('plant'), color: '#f49aa2' },
    },
    {
      ...base('작은 관목', transform(-5.9, 0.35, 3.8, 0), 8),
      type: 'plant',
      params: { species: 'shrub', canopyScale: 1.2, variation: 3 },
      appearance: { ...defaultAppearance('plant'), color: '#78b85c' },
    },
    {
      ...base('꽃 군집', transform(5.7, 0.35, 4.2, 0), 9),
      type: 'plant',
      params: { species: 'flower-cluster', canopyScale: 1.15, variation: 4 },
      appearance: { ...defaultAppearance('plant'), color: '#a78bd8' },
    },
    {
      ...base('코랄 벤치', transform(-5.3, 0.35, -0.3, 90), 10),
      type: 'seating',
      params: { style: 'bench', seats: 3 },
      appearance: { ...defaultAppearance('seating'), color: '#fa8679' },
    },
    {
      ...base('민트 벤치', transform(5.35, 0.35, 0.4, -90), 11),
      type: 'seating',
      params: { style: 'bench', seats: 3 },
      appearance: { ...defaultAppearance('seating'), color: '#78cbbb' },
    },
    {
      ...base('왼쪽 램프', transform(-6.8, 0.35, 1.8), 12),
      type: 'light',
      params: { style: 'lamp-post', intensity: 2, range: 8, castShadow: false },
      appearance: defaultAppearance('light'),
    },
    {
      ...base('오른쪽 램프', transform(6.6, 0.35, 2.2), 13),
      type: 'light',
      params: { style: 'lamp-post', intensity: 2, range: 8, castShadow: false },
      appearance: defaultAppearance('light'),
    },
    {
      ...base('코랄 플랜터', transform(0.2, 0.35, 4.8), 14),
      type: 'decoration',
      params: { style: 'planter', variant: 1 },
      appearance: { ...defaultAppearance('decoration'), color: '#fa8679' },
    },
  ];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    metadata: {
      id: createUUID(),
      name,
      description: '밝은 파스텔 모듈을 조립해 만든 첫 번째 공원입니다.',
      author: '',
      createdAt: now,
      updatedAt: now,
      tags: ['pastel-toy-kit', 'starter'],
    },
    environment: {
      ...DEFAULT_ENVIRONMENT,
      skyColor: '#eef8ff',
      groundColor: '#fffaf2',
    },
    spawn: { position: { x: -2.7, y: 0.52, z: 4.7 }, yaw: 180 },
    entities,
  };
}
