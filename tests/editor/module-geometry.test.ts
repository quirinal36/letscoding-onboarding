import { describe, expect, it } from 'vitest';

import {
  MODULE_CATALOG,
  MODULE_KINDS,
  createModuleGeometry,
  getDefaultParameters,
  validateModuleGeometry,
  type ModuleGeometry,
} from '../../src/editor';

const expectBoundsClose = (
  actual: ModuleGeometry['bounds'],
  expected: ModuleGeometry['bounds'],
): void => {
  for (const axis of ['x', 'y', 'z'] as const) {
    expect(actual.min[axis]).toBeCloseTo(expected.min[axis]);
    expect(actual.max[axis]).toBeCloseTo(expected.max[axis]);
  }
};

describe('renderer-neutral module geometry contract', () => {
  it.each(MODULE_KINDS)(
    '%s produces finite normals, UVs, winding, bounds and selection proxy',
    (kind) => {
      const params = getDefaultParameters(kind);
      const result = createModuleGeometry(kind, params);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(validateModuleGeometry(result.value.geometry)).toEqual([]);
      expectBoundsClose(result.value.geometry.bounds, MODULE_CATALOG[kind].getLocalBounds(params));
      expectBoundsClose(result.value.selectionProxy.bounds, result.value.geometry.bounds);
      expect(result.value.selectionProxy.size.x).toBeGreaterThan(0);
      expect(result.value.selectionProxy.size.y).toBeGreaterThan(0);
      expect(result.value.selectionProxy.size.z).toBeGreaterThan(0);
    },
  );

  it.each(MODULE_KINDS)('%s remains valid at its declared parameter limits', (kind) => {
    const definition = MODULE_CATALOG[kind];
    for (const limit of ['min', 'max'] as const) {
      const params = Object.fromEntries(
        Object.entries(definition.parameterSchema).map(([name, rule]) => [name, rule[limit]]),
      );
      const result = createModuleGeometry(kind, params);
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      expect(validateModuleGeometry(result.value.geometry)).toEqual([]);
      expectBoundsClose(result.value.geometry.bounds, definition.getLocalBounds(params));
    }
  });

  it.each([
    ['plant', 'trunkRadius', 'canopyRadius'],
    ['light', 'postRadius', 'shadeRadius'],
    ['bench', 'seatHeight', 'backHeight'],
  ] as const)(
    '%s reports dimensions that contradict its enclosing part',
    (kind, smaller, larger) => {
      const params = getDefaultParameters(kind);
      params[smaller] = (params[larger] as number) + 0.1;

      const result = createModuleGeometry(kind, params);
      expect(result).toEqual({
        ok: false,
        issues: expect.arrayContaining([
          expect.objectContaining({ code: 'parameter-too-large', parameter: smaller }),
        ]),
      });
    },
  );

  it('rejects invalid dimensions before vertex arithmetic can emit NaN', () => {
    const result = createModuleGeometry('path', {
      ...getDefaultParameters('path'),
      width: Number.NaN,
      length: -2,
    });

    expect(result).toEqual({
      ok: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: 'non-finite-parameter', parameter: 'width' }),
        expect.objectContaining({ code: 'parameter-too-small', parameter: 'length' }),
      ]),
    });
    expect('value' in result).toBe(false);
  });

  it('detects broken position, normal, UV, winding and bounds data', () => {
    const result = createModuleGeometry('ground', getDefaultParameters('ground'));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const source = result.value.geometry;
    const positions = [...source.positions];
    const normals = [...source.normals];
    const uvs = [...source.uvs];
    const indices = [...source.indices];
    positions[0] = Number.NaN;
    normals[3] = 0;
    normals[4] = 0;
    normals[5] = 0;
    uvs[0] = 2;
    [indices[3], indices[4]] = [indices[4]!, indices[3]!];

    const issues = validateModuleGeometry({
      positions,
      normals,
      uvs,
      indices,
      bounds: {
        min: { ...source.bounds.min },
        max: { ...source.bounds.max, x: source.bounds.max.x + 1 },
      },
    });

    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'non-finite-position' }),
        expect.objectContaining({ code: 'invalid-normal-length' }),
        expect.objectContaining({ code: 'uv-out-of-range' }),
        expect.objectContaining({ code: 'inconsistent-winding' }),
        expect.objectContaining({ code: 'invalid-bounds' }),
      ]),
    );
  });
});
