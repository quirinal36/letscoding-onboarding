import { describe, expect, it } from 'vitest';

import {
  createEnvironmentPreset,
  defaultAppearance,
  sunPositionFromRotation,
  type EnvironmentPreset,
  type MaterialStyle,
} from '../../src/domain';
import {
  appearancePatchForMaterial,
  MATERIAL_RENDER_PRESETS,
  resolveEntityMaterial,
} from '../../src/scene/materialPresets';

const materialStyles: readonly MaterialStyle[] = [
  'matte',
  'soft-plastic',
  'wood',
  'stone',
  'metal',
  'glass',
  'emissive',
];

describe('Pastel Toy Kit material presets', () => {
  it('turns every semantic material choice into a distinct bounded PBR result', () => {
    const source = defaultAppearance('seating');
    const results = materialStyles.map((material) =>
      resolveEntityMaterial({ ...source, ...appearancePatchForMaterial(material) }),
    );

    expect(new Set(results.map((result) => JSON.stringify(result))).size).toBe(
      materialStyles.length,
    );
    expect(results[materialStyles.indexOf('metal')]!.metalness).toBeGreaterThan(0.7);
    expect(results[materialStyles.indexOf('glass')]!.opacity).toBeLessThan(0.5);
    expect(results[materialStyles.indexOf('emissive')]!.emissiveIntensity).toBeGreaterThan(0);
    for (const result of results) {
      expect(result.roughness).toBeGreaterThanOrEqual(0);
      expect(result.roughness).toBeLessThanOrEqual(1);
      expect(result.metalness).toBeGreaterThanOrEqual(0);
      expect(result.metalness).toBeLessThanOrEqual(1);
    }
    expect(Object.keys(MATERIAL_RENDER_PRESETS)).toEqual(materialStyles);
  });
});

describe('time-of-day environment presets', () => {
  const names: readonly EnvironmentPreset[] = [
    'pastel-day',
    'mint-morning',
    'peach-sunset',
    'lavender-evening',
  ];

  it('changes sky, ground, ambient light, sun, and fog as one document value', () => {
    const presets = names.map(createEnvironmentPreset);
    expect(new Set(presets.map((preset) => preset.skyColor)).size).toBe(names.length);
    expect(new Set(presets.map((preset) => preset.ambientIntensity)).size).toBe(names.length);
    expect(new Set(presets.map((preset) => JSON.stringify(preset.sun))).size).toBe(names.length);
    expect(new Set(presets.map((preset) => JSON.stringify(preset.fog))).size).toBe(names.length);
    expect(createEnvironmentPreset('mint-morning').sun).not.toBe(
      createEnvironmentPreset('mint-morning').sun,
    );
  });

  it('maps the persisted sun rotation to a finite directional-light vector', () => {
    for (const name of names) {
      const position = sunPositionFromRotation(createEnvironmentPreset(name).sun.rotation);
      expect(position.every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...position)).toBeCloseTo(18);
      expect(position[1]).toBeGreaterThan(0);
    }
  });
});
