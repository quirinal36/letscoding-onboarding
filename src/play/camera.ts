import type { Aabb, Vec3 } from './physics';

function segmentHitFraction(from: Vec3, to: Vec3, box: Aabb): number | null {
  const direction = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  let near = 0;
  let far = 1;
  for (const axis of ['x', 'y', 'z'] as const) {
    const delta = direction[axis];
    if (Math.abs(delta) < 1e-8) {
      if (from[axis] < box.min[axis] || from[axis] > box.max[axis]) return null;
      continue;
    }
    const inverse = 1 / delta;
    let first = (box.min[axis] - from[axis]) * inverse;
    let second = (box.max[axis] - from[axis]) * inverse;
    if (first > second) [first, second] = [second, first];
    near = Math.max(near, first);
    far = Math.min(far, second);
    if (near > far) return null;
  }
  return near >= 0 && near <= 1 ? near : null;
}

/** Pulls a follow camera in front of the closest obstacle on its target ray. */
export function clipCameraToObstacles(
  target: Vec3,
  desired: Vec3,
  obstacles: readonly Aabb[],
  padding = 0.16,
): Vec3 {
  let fraction = 1;
  for (const obstacle of obstacles) {
    const hit = segmentHitFraction(target, desired, obstacle);
    if (hit !== null) fraction = Math.min(fraction, Math.max(0.08, hit - padding));
  }
  return {
    x: target.x + (desired.x - target.x) * fraction,
    y: target.y + (desired.y - target.y) * fraction,
    z: target.z + (desired.z - target.z) * fraction,
  };
}
