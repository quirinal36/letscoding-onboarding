import { Euler, MathUtils, Matrix4, Quaternion, Vector3 as ThreeVector3 } from 'three';

import type { ParkEntity } from '../domain';
import { DEFAULT_CONTROLLER_CONFIG, intersectsCollider, type Aabb, type Vec3 } from './physics';

interface LocalBounds {
  min: Vec3;
  max: Vec3;
  walkable: boolean;
}

export const COLLIDER_EPSILON_METERS = 0.0001;
export const WALKABLE_SURFACE_TOLERANCE_METERS = 0.02;
export const CURVED_PROXY_TOLERANCE_METERS = 0.12;
export const SLOPE_VISUAL_THICKNESS_METERS = 0.22;

export interface ColliderSurface {
  readonly kind: 'plane';
  /** Counter-clockwise when viewed from the walkable side. */
  readonly corners: readonly [Vec3, Vec3, Vec3, Vec3];
  readonly normal: Vec3;
}

export interface CompiledEntityCollider extends Aabb {
  readonly sourceType: ParkEntity['type'];
  readonly shape:
    | { readonly kind: 'box' }
    | {
        readonly kind: 'vertical-cylinder';
        readonly centerX: number;
        readonly centerZ: number;
        readonly radius: number;
      };
  readonly surface?: ColliderSurface;
}

export interface ColliderCompileStats {
  readonly compiled: number;
  readonly reused: number;
  readonly removed: number;
}

function localBounds(entity: ParkEntity): LocalBounds | null {
  switch (entity.type) {
    case 'ground':
      return {
        min: { x: -entity.params.width / 2, y: 0, z: -entity.params.depth / 2 },
        max: { x: entity.params.width / 2, y: entity.params.height, z: entity.params.depth / 2 },
        walkable: true,
      };
    case 'path':
      return {
        min: { x: -entity.params.width / 2, y: 0, z: -entity.params.length / 2 },
        max: {
          x: entity.params.width / 2,
          y: entity.params.thickness,
          z: entity.params.length / 2,
        },
        walkable: true,
      };
    case 'platform':
      return {
        min: { x: -entity.params.width / 2, y: 0, z: -entity.params.depth / 2 },
        max: { x: entity.params.width / 2, y: entity.params.height, z: entity.params.depth / 2 },
        walkable: true,
      };
    case 'slope':
      return {
        min: { x: -entity.params.width / 2, y: 0, z: -entity.params.length / 2 },
        max: { x: entity.params.width / 2, y: entity.params.rise, z: entity.params.length / 2 },
        walkable: true,
      };
    case 'railing':
      return {
        min: { x: -entity.params.length / 2, y: 0, z: -0.12 },
        max: { x: entity.params.length / 2, y: entity.params.height, z: 0.12 },
        walkable: false,
      };
    case 'seating': {
      const width =
        entity.params.style === 'stool' ? 0.65 : Math.max(1.5, entity.params.seats * 0.55);
      return {
        min: { x: -width / 2, y: 0, z: -0.35 },
        max: { x: width / 2, y: 1.25, z: 0.35 },
        walkable: false,
      };
    }
    case 'decoration':
      return {
        min: { x: -0.7, y: 0, z: -0.45 },
        max: { x: 0.7, y: 1, z: 0.45 },
        walkable: false,
      };
    case 'plant': {
      const radius = entity.params.canopyScale * 0.25;
      return {
        min: { x: -radius, y: 0, z: -radius },
        max: { x: radius, y: entity.params.canopyScale * 1.4, z: radius },
        walkable: false,
      };
    }
    case 'light':
      return {
        min: { x: -0.12, y: 0, z: -0.12 },
        max: { x: 0.12, y: 2.6, z: 0.12 },
        walkable: false,
      };
  }
}

const point = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

function boundsCorners(bounds: Readonly<LocalBounds>): Vec3[] {
  return [bounds.min.x, bounds.max.x].flatMap((x) =>
    [bounds.min.y, bounds.max.y].flatMap((y) =>
      [bounds.min.z, bounds.max.z].map((z) => point(x, y, z)),
    ),
  );
}

function flatSurface(bounds: Readonly<LocalBounds>): [Vec3, Vec3, Vec3, Vec3] {
  return [
    point(bounds.min.x, bounds.max.y, bounds.min.z),
    point(bounds.min.x, bounds.max.y, bounds.max.z),
    point(bounds.max.x, bounds.max.y, bounds.max.z),
    point(bounds.max.x, bounds.max.y, bounds.min.z),
  ];
}

function slopeGeometry(entity: Extract<ParkEntity, { type: 'slope' }>): {
  readonly points: readonly Vec3[];
  readonly surface: readonly [Vec3, Vec3, Vec3, Vec3];
} {
  const halfWidth = entity.params.width / 2;
  const surfaceLength = Math.hypot(entity.params.length, entity.params.rise);
  const halfSurfaceLength = surfaceLength / 2;
  const halfThickness = SLOPE_VISUAL_THICKNESS_METERS / 2;
  const angle = Math.atan2(entity.params.rise, entity.params.length);
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);

  const rotateInternal = (x: number, y: number, z: number): Vec3 =>
    point(x, entity.params.rise / 2 + y * cosine - z * sine, y * sine + z * cosine);
  const points = [-halfWidth, halfWidth].flatMap((x) =>
    [-halfThickness, halfThickness].flatMap((y) =>
      [-halfSurfaceLength, halfSurfaceLength].map((z) => rotateInternal(x, y, z)),
    ),
  );
  const surface: [Vec3, Vec3, Vec3, Vec3] = [
    rotateInternal(-halfWidth, halfThickness, -halfSurfaceLength),
    rotateInternal(-halfWidth, halfThickness, halfSurfaceLength),
    rotateInternal(halfWidth, halfThickness, halfSurfaceLength),
    rotateInternal(halfWidth, halfThickness, -halfSurfaceLength),
  ];
  return { points, surface };
}

function transformMatrix(entity: ParkEntity): Matrix4 {
  const rotation = entity.transform.rotation;
  const scale = entity.transform.scale;
  return new Matrix4().compose(
    new ThreeVector3(
      entity.transform.position.x,
      entity.transform.position.y,
      entity.transform.position.z,
    ),
    new Quaternion().setFromEuler(
      new Euler(
        MathUtils.degToRad(rotation.x),
        MathUtils.degToRad(rotation.y),
        MathUtils.degToRad(rotation.z),
        'XYZ',
      ),
    ),
    new ThreeVector3(scale.x, scale.y, scale.z),
  );
}

function transformPoint(value: Readonly<Vec3>, matrix: Readonly<Matrix4>): Vec3 {
  const transformed = new ThreeVector3(value.x, value.y, value.z).applyMatrix4(matrix);
  return point(transformed.x, transformed.y, transformed.z);
}

function planeNormal(corners: readonly [Vec3, Vec3, Vec3, Vec3]): Vec3 {
  const first = new ThreeVector3(
    corners[1].x - corners[0].x,
    corners[1].y - corners[0].y,
    corners[1].z - corners[0].z,
  );
  const second = new ThreeVector3(
    corners[2].x - corners[0].x,
    corners[2].y - corners[0].y,
    corners[2].z - corners[0].z,
  );
  const normal = first.cross(second).normalize();
  return point(normal.x, normal.y, normal.z);
}

function cylinderRadius(entity: ParkEntity): number | null {
  if (entity.type === 'plant') return entity.params.canopyScale * 0.25;
  if (entity.type === 'light') return 0.12;
  return null;
}

function isVerticallyAligned(entity: ParkEntity): boolean {
  const rotation = entity.transform.rotation;
  const vertical = new ThreeVector3(0, 1, 0).applyEuler(
    new Euler(
      MathUtils.degToRad(rotation.x),
      MathUtils.degToRad(rotation.y),
      MathUtils.degToRad(rotation.z),
      'XYZ',
    ),
  );
  return Math.abs(Math.abs(vertical.y) - 1) <= COLLIDER_EPSILON_METERS;
}

/** Compiles JSON-safe level entities into runtime-only broad and narrow proxies. */
export function compileEntityCollider(entity: ParkEntity): CompiledEntityCollider | null {
  if (!entity.visible || entity.collision?.enabled === false) return null;
  const bounds = localBounds(entity);
  if (!bounds) return null;

  const localGeometry =
    entity.type === 'slope'
      ? slopeGeometry(entity)
      : {
          points: boundsCorners(bounds),
          surface: bounds.walkable ? flatSurface(bounds) : undefined,
        };
  const matrix = transformMatrix(entity);
  const worldPoints = localGeometry.points.map((value) => transformPoint(value, matrix));
  const minimum = point(Infinity, Infinity, Infinity);
  const maximum = point(-Infinity, -Infinity, -Infinity);
  for (const value of worldPoints) {
    minimum.x = Math.min(minimum.x, value.x);
    minimum.y = Math.min(minimum.y, value.y);
    minimum.z = Math.min(minimum.z, value.z);
    maximum.x = Math.max(maximum.x, value.x);
    maximum.y = Math.max(maximum.y, value.y);
    maximum.z = Math.max(maximum.z, value.z);
  }

  const localSurface = localGeometry.surface;
  const surfaceCorners = localSurface?.map((value) => transformPoint(value, matrix)) as
    [Vec3, Vec3, Vec3, Vec3] | undefined;
  const normal = surfaceCorners ? planeNormal(surfaceCorners) : undefined;
  const surface =
    surfaceCorners && normal && normal.y > COLLIDER_EPSILON_METERS
      ? ({ kind: 'plane', corners: surfaceCorners, normal } as const)
      : undefined;

  const radialRadius = cylinderRadius(entity);
  const uniformHorizontalScale =
    Math.abs(entity.transform.scale.x - entity.transform.scale.z) <= COLLIDER_EPSILON_METERS;
  const useCylinder =
    radialRadius !== null && uniformHorizontalScale && isVerticallyAligned(entity);
  const radialCenter = transformPoint(point(0, (bounds.min.y + bounds.max.y) / 2, 0), matrix);
  const shape = useCylinder
    ? ({
        kind: 'vertical-cylinder',
        centerX: radialCenter.x,
        centerZ: radialCenter.z,
        radius: radialRadius * entity.transform.scale.x,
      } as const)
    : ({ kind: 'box' } as const);

  return {
    id: entity.id,
    min: minimum,
    max: maximum,
    walkable: bounds.walkable && surface !== undefined,
    sourceType: entity.type,
    shape,
    ...(surface ? { surface } : {}),
  };
}

function insideProjectedSurface(
  surface: Readonly<ColliderSurface>,
  x: number,
  z: number,
  tolerance: number,
): boolean {
  let winding = 0;
  for (let index = 0; index < surface.corners.length; index += 1) {
    const start = surface.corners[index]!;
    const end = surface.corners[(index + 1) % surface.corners.length]!;
    const edgeX = end.x - start.x;
    const edgeZ = end.z - start.z;
    const edgeLength = Math.hypot(edgeX, edgeZ);
    const signedDistance =
      edgeLength > COLLIDER_EPSILON_METERS
        ? (edgeX * (z - start.z) - edgeZ * (x - start.x)) / edgeLength
        : 0;
    if (Math.abs(signedDistance) <= tolerance) continue;
    const sign = Math.sign(signedDistance);
    if (winding !== 0 && sign !== winding) return false;
    winding = sign;
  }
  return true;
}

/** Samples the exact compiled walkable plane at an x/z point. */
export function sampleColliderSurface(
  collider: Readonly<CompiledEntityCollider>,
  x: number,
  z: number,
  tolerance = COLLIDER_EPSILON_METERS,
): number | null {
  if (!collider.walkable || !collider.surface) return null;
  if (!insideProjectedSurface(collider.surface, x, z, tolerance)) return null;
  const origin = collider.surface.corners[0];
  const { normal } = collider.surface;
  if (Math.abs(normal.y) <= COLLIDER_EPSILON_METERS) return null;
  return origin.y - (normal.x * (x - origin.x) + normal.z * (z - origin.z)) / normal.y;
}

/**
 * Samples a compiled plane, with an AABB-top fallback for small hand-authored
 * test/runtime adapters that only implement the public Aabb contract.
 */
export function sampleWalkableColliderHeight(
  collider: Readonly<Aabb>,
  x: number,
  z: number,
): number | null {
  if (!collider.walkable) return null;
  if ('sourceType' in collider) {
    return sampleColliderSurface(collider as Readonly<CompiledEntityCollider>, x, z);
  }
  return x >= collider.min.x && x <= collider.max.x && z >= collider.min.z && z <= collider.max.z
    ? collider.max.y
    : null;
}

export class IncrementalColliderCompiler {
  private readonly cache = new Map<
    ParkEntity['id'],
    { signature: string; collider: CompiledEntityCollider | null }
  >();
  private stats: ColliderCompileStats = { compiled: 0, reused: 0, removed: 0 };

  public compile(entities: readonly ParkEntity[]): CompiledEntityCollider[] {
    const activeIds = new Set(entities.map((entity) => entity.id));
    let removed = 0;
    for (const id of this.cache.keys()) {
      if (!activeIds.has(id)) {
        this.cache.delete(id);
        removed += 1;
      }
    }

    let compiled = 0;
    let reused = 0;
    const colliders: CompiledEntityCollider[] = [];
    for (const entity of entities) {
      const signature = JSON.stringify([
        entity.type,
        entity.transform,
        entity.params,
        entity.visible,
        entity.collision?.enabled ?? true,
      ]);
      const cached = this.cache.get(entity.id);
      if (!cached || cached.signature !== signature) {
        this.cache.set(entity.id, { signature, collider: compileEntityCollider(entity) });
        compiled += 1;
      } else {
        reused += 1;
      }
      const collider = this.cache.get(entity.id)?.collider;
      if (collider) colliders.push(collider);
    }
    this.stats = { compiled, reused, removed };
    return colliders;
  }

  public getStats(): ColliderCompileStats {
    return { ...this.stats };
  }
}

export function compileLevelColliders(entities: readonly ParkEntity[]): CompiledEntityCollider[] {
  return entities
    .map(compileEntityCollider)
    .filter((value): value is CompiledEntityCollider => value !== null);
}

export type SpawnValidationResult =
  | { readonly valid: true; readonly position: Vec3; readonly surfaceId: string }
  | { readonly valid: false; readonly reason: 'no-surface' | 'blocked'; readonly message: string };

/** Validates the same player volume used by the runtime before entering Play. */
export function validateSpawnPoint(spawn: Vec3, colliders: readonly Aabb[]): SpawnValidationResult {
  const surfaces = colliders
    .map((collider) => ({
      collider,
      height: sampleWalkableColliderHeight(collider, spawn.x, spawn.z),
    }))
    .filter((entry): entry is { collider: Aabb; height: number } => entry.height !== null)
    .sort((a, b) => b.height - a.height);
  const surface = surfaces[0];
  if (!surface) {
    return {
      valid: false,
      reason: 'no-surface',
      message: '시작 지점 아래에 걸을 수 있는 지면이 없습니다.',
    };
  }
  const position = { x: spawn.x, y: surface.height, z: spawn.z };
  const player = {
    id: 'spawn-player',
    min: {
      x: position.x - DEFAULT_CONTROLLER_CONFIG.radius,
      y: position.y,
      z: position.z - DEFAULT_CONTROLLER_CONFIG.radius,
    },
    max: {
      x: position.x + DEFAULT_CONTROLLER_CONFIG.radius,
      y: position.y + DEFAULT_CONTROLLER_CONFIG.height,
      z: position.z + DEFAULT_CONTROLLER_CONFIG.radius,
    },
  };
  const blocked = colliders.some(
    (collider) => !collider.walkable && intersectsCollider(player, collider),
  );
  if (blocked) {
    return {
      valid: false,
      reason: 'blocked',
      message: '시작 지점이 다른 모듈과 겹칩니다. 지점을 옮긴 뒤 다시 체험해 주세요.',
    };
  }
  return { valid: true, position, surfaceId: surface.collider.id };
}
