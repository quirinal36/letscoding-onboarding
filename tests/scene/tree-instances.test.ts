import { describe, expect, it } from 'vitest';

import { createUUID, type PlantEntity } from '../../src/domain';
import { createTreeInstancePlan, resolveTreeInstanceId } from '../../src/scene/treeInstancePlan';

function tree(
  id: string,
  species: 'round-tree' | 'cone-tree' = 'round-tree',
  color = '#82bd58',
): PlantEntity {
  return {
    id: createUUID(),
    type: 'plant',
    name: id,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    params: { species, canopyScale: 1, variation: 1 },
    appearance: {
      color,
      material: 'soft-plastic',
      opacity: 1,
      roughness: 0.8,
      metalness: 0,
    },
    order: 0,
    visible: true,
    locked: false,
  };
}

describe('tree instance planning', () => {
  it('batches repeated compatible trees while preserving per-instance source order', () => {
    const first = tree('first', 'round-tree', '#82bd58');
    const second = tree('second', 'round-tree', '#f49aa2');
    const plan = createTreeInstancePlan([first, second], new Set());

    expect(plan.batches).toHaveLength(1);
    expect(plan.batches[0]?.entities).toEqual([first, second]);
    expect([...plan.batchedEntityIds]).toEqual([first.id, second.id]);
    expect(resolveTreeInstanceId(plan.batches[0]?.entities ?? [], 1)).toBe(second.id);
  });

  it('leaves selected trees and non-profitable singletons on the regular renderer path', () => {
    const first = tree('first');
    const second = tree('second');
    const plan = createTreeInstancePlan([first, second], new Set([first.id]));

    expect(plan.batches).toEqual([]);
    expect(plan.batchedEntityIds.size).toBe(0);
  });

  it('separates species and incompatible material properties', () => {
    const roundA = tree('round-a');
    const roundB = tree('round-b');
    const coneA = tree('cone-a', 'cone-tree');
    const baseConeB = tree('cone-b', 'cone-tree');
    const coneB = {
      ...baseConeB,
      appearance: { ...baseConeB.appearance, roughness: 0.4 },
    } satisfies PlantEntity;
    const plan = createTreeInstancePlan([roundA, roundB, coneA, coneB], new Set());

    expect(plan.batches).toHaveLength(1);
    expect(plan.batches[0]?.species).toBe('round-tree');
    expect([...plan.batchedEntityIds]).toEqual([roundA.id, roundB.id]);
  });

  it('rejects invalid instance indices', () => {
    const entities = [tree('first'), tree('second')];
    expect(resolveTreeInstanceId(entities, undefined)).toBeUndefined();
    expect(resolveTreeInstanceId(entities, -1)).toBeUndefined();
    expect(resolveTreeInstanceId(entities, 0.5)).toBeUndefined();
    expect(resolveTreeInstanceId(entities, 4)).toBeUndefined();
  });
});
