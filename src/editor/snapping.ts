import { computeWorldBounds } from './geometry';
import {
  cloneModule,
  cloneTransform,
  type ModuleInstance,
  type SceneState,
  type Transform3,
  type Vector3,
} from './types';

export interface AxisFlags {
  x: boolean;
  y: boolean;
  z: boolean;
}

export interface GridSnapSettings {
  enabled: boolean;
  size: number;
  axes: AxisFlags;
}

export interface AngleSnapSettings {
  enabled: boolean;
  increment: number;
  axes: AxisFlags;
}

export interface ObjectSnapSettings {
  enabled: boolean;
  distance: number;
  axes: AxisFlags;
  ignoreIds?: readonly string[];
}

export interface SnapSettings {
  grid: GridSnapSettings;
  angle: AngleSnapSettings;
  object: ObjectSnapSettings;
}

export interface SnapSettingsPatch {
  grid?: Partial<Omit<GridSnapSettings, 'axes'>> & { axes?: Partial<AxisFlags> };
  angle?: Partial<Omit<AngleSnapSettings, 'axes'>> & { axes?: Partial<AxisFlags> };
  object?: Partial<Omit<ObjectSnapSettings, 'axes'>> & { axes?: Partial<AxisFlags> };
}

export const DEFAULT_SNAP_SETTINGS: Readonly<SnapSettings> = Object.freeze({
  grid: Object.freeze({
    enabled: true,
    size: 0.5,
    axes: Object.freeze({ x: true, y: false, z: true }),
  }),
  angle: Object.freeze({
    enabled: true,
    increment: 15,
    axes: Object.freeze({ x: true, y: true, z: true }),
  }),
  object: Object.freeze({
    enabled: true,
    distance: 0.2,
    axes: Object.freeze({ x: true, y: true, z: true }),
  }),
});

export type SnapKind = 'grid' | 'angle' | 'object';

export interface SnapGuide {
  kind: SnapKind;
  axis: keyof Vector3;
  from: number;
  to: number;
  targetId?: string;
  candidateAnchor?: 'min' | 'center' | 'max';
  targetAnchor?: 'min' | 'center' | 'max';
}

export interface SnapResult {
  transform: Transform3;
  guides: readonly SnapGuide[];
  snapped: boolean;
}

export function mergeSnapSettings(patch: SnapSettingsPatch = {}): SnapSettings {
  const object: ObjectSnapSettings = {
    ...DEFAULT_SNAP_SETTINGS.object,
    ...patch.object,
    axes: { ...DEFAULT_SNAP_SETTINGS.object.axes, ...patch.object?.axes },
  };
  if (patch.object?.ignoreIds) object.ignoreIds = [...patch.object.ignoreIds];
  return {
    grid: {
      ...DEFAULT_SNAP_SETTINGS.grid,
      ...patch.grid,
      axes: { ...DEFAULT_SNAP_SETTINGS.grid.axes, ...patch.grid?.axes },
    },
    angle: {
      ...DEFAULT_SNAP_SETTINGS.angle,
      ...patch.angle,
      axes: { ...DEFAULT_SNAP_SETTINGS.angle.axes, ...patch.angle?.axes },
    },
    object,
  };
}

export function snapScalar(value: number, increment: number): number {
  if (!Number.isFinite(increment) || increment <= 0) {
    throw new Error('Snap increment must be a finite number greater than zero.');
  }
  const snapped = Math.round(value / increment) * increment;
  // Limit binary floating point tails without reducing practical precision.
  return Number(snapped.toFixed(10));
}

export function snapPositionToGrid(
  position: Vector3,
  settings: GridSnapSettings,
): { value: Vector3; guides: SnapGuide[] } {
  const value = { ...position };
  const guides: SnapGuide[] = [];
  if (!settings.enabled) return { value, guides };
  for (const axis of axes()) {
    if (!settings.axes[axis]) continue;
    const snapped = snapScalar(value[axis], settings.size);
    if (snapped !== value[axis]) {
      guides.push({ kind: 'grid', axis, from: value[axis], to: snapped });
      value[axis] = snapped;
    }
  }
  return { value, guides };
}

export function snapRotationToAngle(
  rotation: Vector3,
  settings: AngleSnapSettings,
): { value: Vector3; guides: SnapGuide[] } {
  const value = { ...rotation };
  const guides: SnapGuide[] = [];
  if (!settings.enabled) return { value, guides };
  for (const axis of axes()) {
    if (!settings.axes[axis]) continue;
    const snapped = snapScalar(value[axis], settings.increment);
    if (snapped !== value[axis]) {
      guides.push({ kind: 'angle', axis, from: value[axis], to: snapped });
      value[axis] = snapped;
    }
  }
  return { value, guides };
}

interface Anchor {
  name: 'min' | 'center' | 'max';
  value: number;
}

function boundsAnchors(min: number, max: number): Anchor[] {
  return [
    { name: 'min', value: min },
    { name: 'center', value: (min + max) / 2 },
    { name: 'max', value: max },
  ];
}

function axes(): (keyof Vector3)[] {
  return ['x', 'y', 'z'];
}

export function snapTransform(
  module: ModuleInstance,
  scene: SceneState,
  settingsPatch: SnapSettingsPatch = {},
): SnapResult {
  const settings = mergeSnapSettings(settingsPatch);
  const transform = cloneTransform(module.transform);
  const guides: SnapGuide[] = [];

  const grid = snapPositionToGrid(transform.position, settings.grid);
  transform.position = grid.value;
  guides.push(...grid.guides);

  const angle = snapRotationToAngle(transform.rotation, settings.angle);
  transform.rotation = angle.value;
  guides.push(...angle.guides);

  if (settings.object.enabled) {
    if (!Number.isFinite(settings.object.distance) || settings.object.distance < 0) {
      throw new Error('Object snap distance must be a finite non-negative number.');
    }
    const candidate = cloneModule(module);
    candidate.transform = cloneTransform(transform);
    let candidateBounds = computeWorldBounds(candidate);
    const ignored = new Set([module.id, ...(settings.object.ignoreIds ?? [])]);
    const targets = scene.order.flatMap((id) => {
      const target = scene.modules[id];
      return ignored.has(id) || !target ? [] : [{ id, bounds: computeWorldBounds(target) }];
    });

    for (const axis of axes()) {
      if (!settings.object.axes[axis]) continue;
      const candidateAnchors = boundsAnchors(candidateBounds.min[axis], candidateBounds.max[axis]);
      let best:
        | {
            delta: number;
            targetId: string;
            candidateAnchor: Anchor['name'];
            targetAnchor: Anchor['name'];
          }
        | undefined;

      for (const target of targets) {
        const targetAnchors = boundsAnchors(target.bounds.min[axis], target.bounds.max[axis]);
        for (const candidateAnchor of candidateAnchors) {
          for (const targetAnchor of targetAnchors) {
            const delta = targetAnchor.value - candidateAnchor.value;
            if (Math.abs(delta) > settings.object.distance) continue;
            if (!best || Math.abs(delta) < Math.abs(best.delta)) {
              best = {
                delta,
                targetId: target.id,
                candidateAnchor: candidateAnchor.name,
                targetAnchor: targetAnchor.name,
              };
            }
          }
        }
      }

      if (best && Math.abs(best.delta) > 1e-10) {
        const from = transform.position[axis];
        transform.position[axis] += best.delta;
        candidateBounds = {
          min: { ...candidateBounds.min, [axis]: candidateBounds.min[axis] + best.delta },
          max: { ...candidateBounds.max, [axis]: candidateBounds.max[axis] + best.delta },
        };
        guides.push({
          kind: 'object',
          axis,
          from,
          to: transform.position[axis],
          targetId: best.targetId,
          candidateAnchor: best.candidateAnchor,
          targetAnchor: best.targetAnchor,
        });
      }
    }
  }

  return { transform, guides, snapped: guides.length > 0 };
}
