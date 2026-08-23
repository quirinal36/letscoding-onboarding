import { describe, expect, it } from 'vitest';

import { createStarterPark } from '../../src/application/starterPark';
import { resolveParkEntityPlacement } from '../../src/application/placement';
import type { ParkEntity } from '../../src/domain';

function placementScene() {
  const starter = createStarterPark();
  const ground = starter.entities.find((entity) => entity.type === 'ground')!;
  const benches = starter.entities.filter(
    (entity): entity is Extract<ParkEntity, { type: 'seating' }> => entity.type === 'seating',
  );
  const target = {
    ...benches[0]!,
    transform: { ...benches[0]!.transform, position: { x: 0, y: 0.35, z: 0 } },
  };
  const candidate = {
    ...benches[1]!,
    transform: { ...benches[1]!.transform, position: { x: 0.8, y: 0.35, z: 0 } },
  };
  return { document: { entities: [ground, target, candidate] }, target, candidate };
}

describe('domain placement bridge', () => {
  it('uses the renderer-neutral object snap result for a valid final placement', () => {
    const { document, candidate } = placementScene();
    const result = resolveParkEntityPlacement(candidate, candidate.transform, document, {
      snapEnabled: true,
      gridSize: 0.1,
      objectSnapEnabled: true,
      objectSnapDistance: 0.2,
    });

    expect(result.valid).toBe(true);
    expect(result.transform.position.x).toBeCloseTo(0.65);
    expect(result.guides).toContainEqual(expect.objectContaining({ kind: 'object', axis: 'x' }));
  });

  it('keeps grouped entities out of both object snapping and overlap validation', () => {
    const { document, target, candidate } = placementScene();
    const result = resolveParkEntityPlacement(candidate, candidate.transform, document, {
      snapEnabled: true,
      gridSize: 0.1,
      objectSnapEnabled: true,
      objectSnapDistance: 0.2,
      ignoreIds: [target.id],
    });

    expect(result.valid).toBe(true);
    expect(result.transform.position.x).toBeCloseTo(0.8);
    expect(result.guides).not.toContainEqual(
      expect.objectContaining({ kind: 'object', targetId: target.id }),
    );
  });

  it('reports the same overlap and boundary issues used to block commit', () => {
    const { document, candidate } = placementScene();
    const overlap = resolveParkEntityPlacement(
      candidate,
      { ...candidate.transform, position: { x: 0.4, y: 0.35, z: 0 } },
      document,
      { snapEnabled: false, gridSize: 0.5, objectSnapEnabled: false },
    );
    const outside = resolveParkEntityPlacement(
      candidate,
      { ...candidate.transform, position: { x: 60, y: 0.35, z: 0 } },
      document,
      { snapEnabled: false, gridSize: 0.5, objectSnapEnabled: false },
    );

    expect(overlap.valid).toBe(false);
    expect(overlap.issues.some((issue) => issue.code === 'overlap')).toBe(true);
    expect(outside.valid).toBe(false);
    expect(outside.issues.some((issue) => issue.code === 'out-of-bounds')).toBe(true);
  });
});
