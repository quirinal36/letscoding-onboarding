import { describe, expect, it } from 'vitest';

import {
  MODULE_CATALOG,
  MODULE_KINDS,
  PASTEL_TOY_MATERIALS,
  PASTEL_TOY_SHAPES,
  computeWorldBounds,
  createModuleInstance,
  getDefaultParameters,
  validateModuleParameters,
} from '../../src/editor';

describe('module catalog', () => {
  it('contains the eight M2 park building blocks', () => {
    expect(MODULE_KINDS).toEqual([
      'ground',
      'path',
      'platform',
      'ramp',
      'rail',
      'plant',
      'light',
      'bench',
    ]);
  });

  it('has valid defaults, bounds, and Pastel Toy Kit tokens for every module', () => {
    for (const kind of MODULE_KINDS) {
      const definition = MODULE_CATALOG[kind];
      expect(validateModuleParameters(kind, getDefaultParameters(kind))).toEqual([]);
      expect(Object.values(PASTEL_TOY_SHAPES)).toContain(definition.shapeToken);
      expect(PASTEL_TOY_MATERIALS[definition.materialToken]).toBeDefined();

      const module = createModuleInstance({ id: `default-${kind}`, kind });
      const worldBounds = computeWorldBounds(module);
      expect(worldBounds.max.x).toBeGreaterThan(worldBounds.min.x);
      expect(worldBounds.max.y).toBeGreaterThan(worldBounds.min.y);
      expect(worldBounds.max.z).toBeGreaterThan(worldBounds.min.z);
    }
  });

  it('uses the ground surface as y=0', () => {
    const ground = createModuleInstance({ id: 'ground', kind: 'ground' });
    expect(computeWorldBounds(ground)).toEqual({
      min: { x: -6, y: -0.25, z: -6 },
      max: { x: 6, y: 0, z: 6 },
    });
  });

  it('reports malformed dimensions and unknown parameters', () => {
    const issues = validateModuleParameters('path', {
      ...getDefaultParameters('path'),
      width: 0,
      length: Number.NaN,
      mystery: true,
    });
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'parameter-too-small',
          parameter: 'width',
          severity: 'error',
        }),
        expect.objectContaining({
          code: 'non-finite-parameter',
          parameter: 'length',
          severity: 'error',
        }),
        expect.objectContaining({
          code: 'unknown-parameter',
          parameter: 'mystery',
          severity: 'warning',
        }),
      ]),
    );
  });
});
