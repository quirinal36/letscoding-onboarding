import type { EnvironmentPreset, LevelEnvironment, Vec3 } from './types';

const PRESETS = {
  'pastel-day': {
    preset: 'pastel-day',
    skyColor: '#cfefff',
    groundColor: '#bfe8c2',
    ambientIntensity: 0.8,
    sun: { color: '#fff3d6', intensity: 1.2, rotation: { x: 45, y: -35, z: 0 } },
    fog: { enabled: true, color: '#eaf8ff', near: 35, far: 120 },
  },
  'mint-morning': {
    preset: 'mint-morning',
    skyColor: '#dcf5e9',
    groundColor: '#a8ddb5',
    ambientIntensity: 0.92,
    sun: { color: '#fff4cf', intensity: 0.95, rotation: { x: 32, y: -55, z: 0 } },
    fog: { enabled: true, color: '#eaf8e8', near: 24, far: 105 },
  },
  'peach-sunset': {
    preset: 'peach-sunset',
    skyColor: '#ffd9c9',
    groundColor: '#c8dca2',
    ambientIntensity: 0.64,
    sun: { color: '#ffcfad', intensity: 1.35, rotation: { x: 24, y: 58, z: 0 } },
    fog: { enabled: true, color: '#ffe7dc', near: 28, far: 105 },
  },
  'lavender-evening': {
    preset: 'lavender-evening',
    skyColor: '#d9d2f3',
    groundColor: '#a8c8a5',
    ambientIntensity: 0.5,
    sun: { color: '#d9d8ff', intensity: 0.82, rotation: { x: 18, y: -118, z: 0 } },
    fog: { enabled: true, color: '#d9d5ec', near: 22, far: 88 },
  },
} as const satisfies Readonly<Record<EnvironmentPreset, LevelEnvironment>>;

export const ENVIRONMENT_PRESETS = Object.freeze(PRESETS);

/** Returns an independently editable JSON value for one complete time-of-day preset. */
export function createEnvironmentPreset(preset: EnvironmentPreset): LevelEnvironment {
  const value = ENVIRONMENT_PRESETS[preset];
  return {
    ...value,
    sun: { ...value.sun, rotation: { ...value.sun.rotation } },
    fog: { ...value.fog },
  };
}

/** Maps persisted elevation/azimuth degrees to a directional-light position. */
export function sunPositionFromRotation(
  rotation: Vec3,
  distance = 18,
): readonly [number, number, number] {
  const elevation = (rotation.x * Math.PI) / 180;
  const azimuth = (rotation.y * Math.PI) / 180;
  const horizontal = Math.cos(elevation) * distance;
  return [
    Math.cos(azimuth) * horizontal,
    Math.sin(elevation) * distance,
    Math.sin(azimuth) * horizontal,
  ];
}
