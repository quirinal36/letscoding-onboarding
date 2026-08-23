import { getModuleDefinition } from './catalog';
import {
  cloneTransform,
  type Bounds3,
  type ModuleInstance,
  type Transform3,
  type Vector3,
} from './types';

const DEG_TO_RAD = Math.PI / 180;

export type TransformIssueCode =
  'non-finite-position' | 'non-finite-rotation' | 'non-finite-scale' | 'non-positive-scale';

export interface TransformValidationIssue {
  code: TransformIssueCode;
  axis: keyof Vector3;
  message: string;
}

export type TransformPatch = Partial<{
  position: Partial<Vector3>;
  rotation: Partial<Vector3>;
  scale: Partial<Vector3>;
}>;

export function applyTransformPatch(transform: Transform3, patch: TransformPatch): Transform3 {
  return {
    position: { ...transform.position, ...patch.position },
    rotation: { ...transform.rotation, ...patch.rotation },
    scale: { ...transform.scale, ...patch.scale },
  };
}

export function translateTransform(transform: Transform3, delta: Partial<Vector3>): Transform3 {
  return applyTransformPatch(transform, {
    position: {
      x: transform.position.x + (delta.x ?? 0),
      y: transform.position.y + (delta.y ?? 0),
      z: transform.position.z + (delta.z ?? 0),
    },
  });
}

export function rotateTransform(transform: Transform3, delta: Partial<Vector3>): Transform3 {
  return applyTransformPatch(transform, {
    rotation: {
      x: normalizeDegrees(transform.rotation.x + (delta.x ?? 0)),
      y: normalizeDegrees(transform.rotation.y + (delta.y ?? 0)),
      z: normalizeDegrees(transform.rotation.z + (delta.z ?? 0)),
    },
  });
}

export function scaleTransform(transform: Transform3, factor: Partial<Vector3>): Transform3 {
  return applyTransformPatch(transform, {
    scale: {
      x: transform.scale.x * (factor.x ?? 1),
      y: transform.scale.y * (factor.y ?? 1),
      z: transform.scale.z * (factor.z ?? 1),
    },
  });
}

export function validateTransform(transform: Transform3): TransformValidationIssue[] {
  const issues: TransformValidationIssue[] = [];
  const axes: (keyof Vector3)[] = ['x', 'y', 'z'];
  for (const axis of axes) {
    if (!Number.isFinite(transform.position[axis])) {
      issues.push({
        code: 'non-finite-position',
        axis,
        message: `Position ${axis.toUpperCase()} must be finite.`,
      });
    }
    if (!Number.isFinite(transform.rotation[axis])) {
      issues.push({
        code: 'non-finite-rotation',
        axis,
        message: `Rotation ${axis.toUpperCase()} must be finite.`,
      });
    }
    if (!Number.isFinite(transform.scale[axis])) {
      issues.push({
        code: 'non-finite-scale',
        axis,
        message: `Scale ${axis.toUpperCase()} must be finite.`,
      });
    } else if (transform.scale[axis] <= 0) {
      issues.push({
        code: 'non-positive-scale',
        axis,
        message: `Scale ${axis.toUpperCase()} must be greater than zero.`,
      });
    }
  }
  return issues;
}

export function normalizeDegrees(value: number): number {
  const normalized = ((value % 360) + 360) % 360;
  return Object.is(normalized, -0) ? 0 : normalized;
}

export function transformPoint(point: Vector3, transform: Transform3): Vector3 {
  let x = point.x * transform.scale.x;
  let y = point.y * transform.scale.y;
  let z = point.z * transform.scale.z;

  const rx = transform.rotation.x * DEG_TO_RAD;
  const ry = transform.rotation.y * DEG_TO_RAD;
  const rz = transform.rotation.z * DEG_TO_RAD;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const yAfterX = y * cosX - z * sinX;
  const zAfterX = y * sinX + z * cosX;
  y = yAfterX;
  z = zAfterX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const xAfterY = x * cosY + z * sinY;
  const zAfterY = -x * sinY + z * cosY;
  x = xAfterY;
  z = zAfterY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  const xAfterZ = x * cosZ - y * sinZ;
  const yAfterZ = x * sinZ + y * cosZ;

  return {
    x: xAfterZ + transform.position.x,
    y: yAfterZ + transform.position.y,
    z: z + transform.position.z,
  };
}

export function transformBounds(localBounds: Bounds3, transform: Transform3): Bounds3 {
  const corners: Vector3[] = [];
  for (const x of [localBounds.min.x, localBounds.max.x]) {
    for (const y of [localBounds.min.y, localBounds.max.y]) {
      for (const z of [localBounds.min.z, localBounds.max.z]) {
        corners.push(transformPoint({ x, y, z }, transform));
      }
    }
  }
  return boundsFromPoints(corners);
}

export function computeLocalBounds(module: ModuleInstance): Bounds3 {
  return getModuleDefinition(module.kind).getLocalBounds(module.params);
}

export function computeWorldBounds(module: ModuleInstance): Bounds3 {
  return transformBounds(computeLocalBounds(module), module.transform);
}

export function boundsFromPoints(points: readonly Vector3[]): Bounds3 {
  if (points.length === 0) throw new Error('Cannot compute bounds from an empty point list.');
  const first = points[0]!;
  const result: Bounds3 = {
    min: { ...first },
    max: { ...first },
  };
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index]!;
    result.min.x = Math.min(result.min.x, point.x);
    result.min.y = Math.min(result.min.y, point.y);
    result.min.z = Math.min(result.min.z, point.z);
    result.max.x = Math.max(result.max.x, point.x);
    result.max.y = Math.max(result.max.y, point.y);
    result.max.z = Math.max(result.max.z, point.z);
  }
  return result;
}

export function unionBounds(a: Bounds3, b: Bounds3): Bounds3 {
  return {
    min: {
      x: Math.min(a.min.x, b.min.x),
      y: Math.min(a.min.y, b.min.y),
      z: Math.min(a.min.z, b.min.z),
    },
    max: {
      x: Math.max(a.max.x, b.max.x),
      y: Math.max(a.max.y, b.max.y),
      z: Math.max(a.max.z, b.max.z),
    },
  };
}

export function getBoundsCenter(value: Bounds3): Vector3 {
  return {
    x: (value.min.x + value.max.x) / 2,
    y: (value.min.y + value.max.y) / 2,
    z: (value.min.z + value.max.z) / 2,
  };
}

export function getBoundsSize(value: Bounds3): Vector3 {
  return {
    x: value.max.x - value.min.x,
    y: value.max.y - value.min.y,
    z: value.max.z - value.min.z,
  };
}

export function containsBounds(container: Bounds3, value: Bounds3, epsilon = 1e-6): boolean {
  return (
    value.min.x >= container.min.x - epsilon &&
    value.min.y >= container.min.y - epsilon &&
    value.min.z >= container.min.z - epsilon &&
    value.max.x <= container.max.x + epsilon &&
    value.max.y <= container.max.y + epsilon &&
    value.max.z <= container.max.z + epsilon
  );
}

export function intersectsBounds(a: Bounds3, b: Bounds3, epsilon = 1e-6): boolean {
  return (
    Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) > epsilon &&
    Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y) > epsilon &&
    Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) > epsilon
  );
}

export function overlapOnXZ(a: Bounds3, b: Bounds3, epsilon = 1e-6): boolean {
  return (
    Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) > epsilon &&
    Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) > epsilon
  );
}

export function cloneWithTransform(module: ModuleInstance, transform: Transform3): ModuleInstance {
  return { ...module, transform: cloneTransform(transform), params: { ...module.params } };
}
