import type { Aabb, PlayerState, Vec3 } from './physics';
import { sampleWalkableColliderHeight } from './levelColliders';

export interface RuntimeSession<TDocument> {
  readonly source: TDocument;
  player: PlayerState;
  colliders: Aabb[];
  startedAt: number;
}

export interface RecoveryPolicy {
  minimumY: number;
  maximumDistance: number;
  stuckSeconds: number;
}

export const DEFAULT_RECOVERY_POLICY: RecoveryPolicy = {
  minimumY: -8,
  maximumDistance: 160,
  stuckSeconds: 12,
};

export const RESET_SURFACE_CLEARANCE_METERS = 0.02;

export function createRuntimeSession<TDocument>(
  document: TDocument,
  player: PlayerState,
  colliders: Aabb[],
): RuntimeSession<TDocument> {
  return {
    source: structuredClone(document),
    player,
    colliders: structuredClone(colliders),
    startedAt: Date.now(),
  };
}

export function needsRecovery(
  player: Readonly<PlayerState>,
  policy: RecoveryPolicy = DEFAULT_RECOVERY_POLICY,
): 'fall' | 'boundary' | 'stuck' | null {
  if (player.position.y < policy.minimumY) return 'fall';
  if (Math.hypot(player.position.x, player.position.z) > policy.maximumDistance) return 'boundary';
  if (player.blockedSeconds > policy.stuckSeconds) return 'stuck';
  if (player.idleSeconds > policy.stuckSeconds && !player.grounded) return 'stuck';
  return null;
}

export function safeResetPosition(spawn: Vec3, colliders: readonly Aabb[]): Vec3 {
  const candidate = { ...spawn };
  let highestSurface: number | null = null;
  for (const collider of colliders) {
    const height = sampleWalkableColliderHeight(collider, candidate.x, candidate.z);
    if (height !== null) {
      highestSurface = highestSurface === null ? height : Math.max(highestSurface, height);
    }
  }
  return {
    x: candidate.x,
    y:
      highestSurface === null
        ? candidate.y
        : Math.max(candidate.y, highestSurface + RESET_SURFACE_CLEARANCE_METERS),
    z: candidate.z,
  };
}

export function compileColliders<TEntity>(
  entities: readonly TEntity[],
  resolveBounds: (entity: TEntity) => Aabb | null,
): Aabb[] {
  return entities.map(resolveBounds).filter((value): value is Aabb => value !== null);
}
