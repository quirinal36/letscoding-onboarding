import { describe, expect, it } from 'vitest';

import {
  computeWorldBounds,
  createModuleInstance,
  createSceneState,
  rotateTransform,
  scaleTransform,
  snapTransform,
  translateTransform,
  validateTransform,
} from '../../src/editor';

describe('transforms and bounds', () => {
  it('computes a rotated world-space AABB', () => {
    const path = createModuleInstance({
      id: 'path',
      kind: 'path',
      transform: { rotation: { y: 90 } },
    });
    const value = computeWorldBounds(path);
    expect(value.max.x - value.min.x).toBeCloseTo(4);
    expect(value.max.z - value.min.z).toBeCloseTo(2);
  });

  it('offers immutable translate, rotate, and scale helpers', () => {
    const source = createModuleInstance({ id: 'bench', kind: 'bench' }).transform;
    const translated = translateTransform(source, { x: 2, z: -1 });
    const rotated = rotateTransform(translated, { y: 450 });
    const scaled = scaleTransform(rotated, { x: 2, y: 0.5 });

    expect(source.position).toEqual({ x: 0, y: 0, z: 0 });
    expect(scaled.position).toEqual({ x: 2, y: 0, z: -1 });
    expect(scaled.rotation.y).toBe(90);
    expect(scaled.scale).toEqual({ x: 2, y: 0.5, z: 1 });
    expect(validateTransform(scaled)).toEqual([]);
  });
});

describe('snapping', () => {
  it('snaps position to the grid and rotation to angle increments', () => {
    const bench = createModuleInstance({
      id: 'bench',
      kind: 'bench',
      transform: {
        position: { x: 1.24, z: -0.74 },
        rotation: { y: 22 },
      },
    });
    const result = snapTransform(bench, createSceneState(), { object: { enabled: false } });
    expect(result.transform.position).toEqual({ x: 1, y: 0, z: -0.5 });
    expect(result.transform.rotation).toEqual({ x: 0, y: 15, z: 0 });
    expect(result.guides.map((guide) => guide.kind)).toContain('grid');
    expect(result.guides.map((guide) => guide.kind)).toContain('angle');
  });

  it('aligns nearby object bounds without coupling to a renderer', () => {
    const target = createModuleInstance({ id: 'target', kind: 'bench' });
    const candidate = createModuleInstance({
      id: 'candidate',
      kind: 'bench',
      transform: { position: { x: 1.95 } },
    });
    const scene = createSceneState({ modules: { target }, order: ['target'] });
    const result = snapTransform(candidate, scene, {
      grid: { enabled: false },
      angle: { enabled: false },
      object: { enabled: true, distance: 0.2, axes: { x: true, y: false, z: false } },
    });

    expect(result.transform.position.x).toBeCloseTo(1.8);
    expect(result.guides).toContainEqual(
      expect.objectContaining({ kind: 'object', axis: 'x', targetId: 'target' }),
    );
  });
});
