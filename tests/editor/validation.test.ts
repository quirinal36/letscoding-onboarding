import { describe, expect, it } from 'vitest';

import { createModuleInstance, createSceneState, validatePlacement } from '../../src/editor';

function groundScene() {
  const ground = createModuleInstance({ id: 'ground', kind: 'ground' });
  return createSceneState({ modules: { ground }, order: ['ground'] });
}

describe('placement validation', () => {
  it('accepts an object supported by ground', () => {
    const bench = createModuleInstance({ id: 'bench', kind: 'bench' });
    const result = validatePlacement(bench, groundScene());
    expect(result.valid).toBe(true);
    expect(result.supportId).toBe('ground');
  });

  it('reports missing support and world-bound violations', () => {
    const bench = createModuleInstance({
      id: 'bench',
      kind: 'bench',
      transform: { position: { x: 50 } },
    });
    const result = validatePlacement(bench, groundScene());
    expect(result.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(['unsupported-ground', 'out-of-bounds']),
    );
  });

  it('detects solid overlap while allowing surface contact', () => {
    const first = createModuleInstance({ id: 'first', kind: 'bench' });
    const scene = groundScene();
    scene.modules[first.id] = first;
    scene.order.push(first.id);
    const second = createModuleInstance({ id: 'second', kind: 'bench' });
    const result = validatePlacement(second, scene);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: 'overlap', relatedId: 'first' }),
    );
  });

  it('supports amenities on top of a platform', () => {
    const platform = createModuleInstance({ id: 'platform', kind: 'platform' });
    const scene = groundScene();
    scene.modules.platform = platform;
    scene.order.push(platform.id);
    const bench = createModuleInstance({
      id: 'bench',
      kind: 'bench',
      transform: { position: { y: 0.5 } },
    });
    const result = validatePlacement(bench, scene);
    expect(result.valid).toBe(true);
    expect(result.supportId).toBe('platform');
  });

  it('checks both parameter ranges and cross-parameter dimensions', () => {
    const bench = createModuleInstance({
      id: 'bench',
      kind: 'bench',
      params: { seatHeight: 0.7, backHeight: 0.5 },
    });
    const result = validatePlacement(bench, groundScene());
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: 'invalid-dimensions', parameter: 'backHeight' }),
    );
  });
});
