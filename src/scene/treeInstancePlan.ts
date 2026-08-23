import type { ParkEntity, PlantEntity } from '../domain';

export interface TreeInstanceBatch {
  readonly key: string;
  readonly species: 'round-tree' | 'cone-tree';
  readonly entities: readonly PlantEntity[];
}

export interface TreeInstancePlan {
  readonly batches: readonly TreeInstanceBatch[];
  readonly batchedEntityIds: ReadonlySet<string>;
}

function isInstanceableTree(entity: ParkEntity): entity is PlantEntity {
  return (
    entity.type === 'plant' &&
    (entity.params.species === 'round-tree' || entity.params.species === 'cone-tree')
  );
}

function materialBatchKey(entity: PlantEntity): string {
  const { appearance } = entity;
  return JSON.stringify([
    entity.params.species,
    appearance.material,
    appearance.opacity,
    appearance.roughness,
    appearance.metalness,
    appearance.emissiveColor ?? '#000000',
    appearance.emissiveIntensity ?? 0,
  ]);
}

/**
 * Plans only profitable batches. Selected, hidden, unsupported, and singleton
 * entities stay on the regular EntityMesh path.
 */
export function createTreeInstancePlan(
  entities: readonly ParkEntity[],
  selectedIds: ReadonlySet<string>,
  minimumBatchSize = 2,
): TreeInstancePlan {
  const groups = new Map<string, PlantEntity[]>();

  for (const entity of entities) {
    if (!entity.visible || selectedIds.has(entity.id) || !isInstanceableTree(entity)) continue;
    const key = materialBatchKey(entity);
    const group = groups.get(key);
    if (group) group.push(entity);
    else groups.set(key, [entity]);
  }

  const batches: TreeInstanceBatch[] = [];
  const batchedEntityIds = new Set<string>();
  for (const [key, group] of groups) {
    if (group.length < minimumBatchSize) continue;
    const first = group[0];
    if (!first || (first.params.species !== 'round-tree' && first.params.species !== 'cone-tree')) {
      continue;
    }
    batches.push({ key, species: first.params.species, entities: group });
    group.forEach((entity) => batchedEntityIds.add(entity.id));
  }

  return { batches, batchedEntityIds };
}

export function resolveTreeInstanceId(
  entities: readonly PlantEntity[],
  instanceId: number | undefined,
): string | undefined {
  if (instanceId === undefined || !Number.isInteger(instanceId) || instanceId < 0) return undefined;
  return entities[instanceId]?.id;
}
