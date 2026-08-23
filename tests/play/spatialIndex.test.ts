import { describe, expect, it } from 'vitest';

import { SpatialAabbIndex, type Aabb } from '../../src/play';

function obstacle(id: string, minX: number, minZ: number, maxX: number, maxZ: number): Aabb {
  return {
    id,
    min: { x: minX, y: 0, z: minZ },
    max: { x: maxX, y: 2, z: maxZ },
  };
}

describe('SpatialAabbIndex', () => {
  it('finds colliders across positive and negative grid cells', () => {
    const negative = obstacle('negative', -7, -6, -5, -4);
    const positive = obstacle('positive', 5, 4, 7, 6);
    const index = new SpatialAabbIndex([negative, positive], 2);

    expect(index.queryRadius({ x: -6, z: -5 }, 0.2)).toEqual([negative]);
    expect(index.queryRadius({ x: 6, z: 5 }, 0.2)).toEqual([positive]);
    expect(index.queryRadius({ x: 0, z: 0 }, 0.2)).toEqual([]);
  });

  it('de-duplicates large colliders and preserves source order', () => {
    const first = obstacle('first', -5, -5, 5, 5);
    const second = obstacle('second', -1, -1, 1, 1);
    const index = new SpatialAabbIndex([first, second], 1);

    expect(index.query({ minX: -2, maxX: 2, minZ: -2, maxZ: 2 })).toEqual([first, second]);
  });

  it('uses exact 2D overlap after the grid broad phase', () => {
    const nearCellButOutside = obstacle('outside', 3.5, 3.5, 3.8, 3.8);
    const overlapping = obstacle('overlapping', 1, 1, 2, 2);
    const index = new SpatialAabbIndex([nearCellButOutside, overlapping], 4);

    expect(index.query({ minX: 0, maxX: 1.5, minZ: 0, maxZ: 1.5 })).toEqual([overlapping]);
  });

  it('returns every possible camera-segment candidate for narrow-phase clipping', () => {
    const behindCamera = obstacle('behind', -0.5, 7, 0.5, 8);
    const between = obstacle('between', -0.5, 2, 0.5, 3);
    const beside = obstacle('beside', 2, 2, 3, 3);
    const index = new SpatialAabbIndex([behindCamera, between, beside], 2);

    expect(index.querySegment({ x: 0, z: 0 }, { x: 0, z: 6 })).toEqual([between]);
  });

  it('normalizes reversed query bounds and rejects invalid cell sizes', () => {
    const centered = obstacle('centered', -1, -1, 1, 1);
    const index = new SpatialAabbIndex([centered], 2);

    expect(index.query({ minX: 2, maxX: -2, minZ: 2, maxZ: -2 })).toEqual([centered]);
    expect(() => new SpatialAabbIndex([], 0)).toThrow(RangeError);
  });
});
