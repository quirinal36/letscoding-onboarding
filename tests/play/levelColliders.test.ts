import { describe, expect, it } from 'vitest';

import { createStarterPark } from '../../src/application';
import type { ParkEntity, PlatformEntity, SlopeEntity } from '../../src/domain';
import {
  COLLIDER_EPSILON_METERS,
  CURVED_PROXY_TOLERANCE_METERS,
  IncrementalColliderCompiler,
  SLOPE_VISUAL_THICKNESS_METERS,
  WALKABLE_SURFACE_TOLERANCE_METERS,
  compileEntityCollider,
  compileLevelColliders,
  safeResetPosition,
  sampleColliderSurface,
  validateSpawnPoint,
} from '../../src/play';

const isPlatform = (entity: ParkEntity): entity is PlatformEntity => entity.type === 'platform';
const isSlope = (entity: ParkEntity): entity is SlopeEntity => entity.type === 'slope';
const extent = (minimum: number, maximum: number) => maximum - minimum;

describe('LevelDocument collider compiler', () => {
  it('creates stable runtime-only bounds for each visible entity', () => {
    const document = createStarterPark('collider fixture');
    const colliders = compileLevelColliders(document.entities);
    expect(colliders).toHaveLength(document.entities.length);
    expect(colliders.every((collider) => collider.max.x > collider.min.x)).toBe(true);
    expect(colliders.find((collider) => collider.id === document.entities[0]!.id)?.walkable).toBe(
      true,
    );
  });

  it('validates a walkable spawn and rejects unsupported or blocked starts', () => {
    const colliders = [
      {
        id: 'ground',
        min: { x: -5, y: 0, z: -5 },
        max: { x: 5, y: 0.4, z: 5 },
        walkable: true,
      },
      {
        id: 'bench',
        min: { x: 1, y: 0.4, z: 1 },
        max: { x: 2, y: 1.4, z: 2 },
        walkable: false,
      },
    ];

    expect(validateSpawnPoint({ x: 0, y: 0, z: 0 }, colliders)).toMatchObject({
      valid: true,
      position: { x: 0, y: 0.4, z: 0 },
    });
    expect(validateSpawnPoint({ x: 20, y: 0, z: 20 }, colliders)).toMatchObject({
      valid: false,
      reason: 'no-surface',
    });
    expect(validateSpawnPoint({ x: 1.5, y: 0, z: 1.5 }, colliders)).toMatchObject({
      valid: false,
      reason: 'blocked',
    });
  });

  it('marks furniture as obstacles and terrain as walkable', () => {
    const colliders = compileLevelColliders(createStarterPark().entities);
    expect(colliders.some((collider) => collider.walkable)).toBe(true);
    expect(colliders.some((collider) => collider.walkable === false)).toBe(true);
  });

  it('reuses unchanged colliders and recompiles only changed entities', () => {
    const document = createStarterPark();
    const compiler = new IncrementalColliderCompiler();
    const first = compiler.compile(document.entities);
    const changedEntities = document.entities.map((entity, index) =>
      index === 1
        ? {
            ...entity,
            transform: {
              ...entity.transform,
              position: { ...entity.transform.position, x: entity.transform.position.x + 2 },
            },
          }
        : entity,
    );
    const second = compiler.compile(changedEntities);
    expect(second[0]).toBe(first[0]);
    expect(second[1]).not.toBe(first[1]);
    expect(compiler.getStats()).toEqual({
      compiled: 1,
      reused: document.entities.length - 1,
      removed: 0,
    });
  });

  it('tracks transform, parameter, visibility and removal changes independently', () => {
    const document = createStarterPark();
    const compiler = new IncrementalColliderCompiler();
    const first = compiler.compile(document.entities);
    expect(compiler.getStats()).toEqual({
      compiled: document.entities.length,
      reused: 0,
      removed: 0,
    });

    const platformIndex = document.entities.findIndex(isPlatform);
    const platform = document.entities[platformIndex] as PlatformEntity;
    const rotated = document.entities.map((entity, index) =>
      index === platformIndex
        ? {
            ...platform,
            transform: {
              ...platform.transform,
              rotation: { ...platform.transform.rotation, y: 90 },
            },
          }
        : entity,
    );
    const second = compiler.compile(rotated);
    expect(second[platformIndex]).not.toBe(first[platformIndex]);
    expect(compiler.getStats()).toEqual({
      compiled: 1,
      reused: document.entities.length - 1,
      removed: 0,
    });

    const resized = rotated.map((entity, index) =>
      index === platformIndex && entity.type === 'platform'
        ? { ...entity, params: { ...entity.params, width: entity.params.width + 0.75 } }
        : entity,
    );
    compiler.compile(resized);
    expect(compiler.getStats()).toEqual({
      compiled: 1,
      reused: document.entities.length - 1,
      removed: 0,
    });

    const hidden = resized.map((entity, index) =>
      index === platformIndex ? { ...entity, visible: false } : entity,
    );
    expect(compiler.compile(hidden).some((collider) => collider.id === platform.id)).toBe(false);
    expect(compiler.getStats()).toEqual({
      compiled: 1,
      reused: document.entities.length - 1,
      removed: 0,
    });

    compiler.compile(hidden.filter((entity) => entity.id !== platform.id));
    expect(compiler.getStats()).toEqual({
      compiled: 0,
      reused: document.entities.length - 1,
      removed: 1,
    });
  });

  it('matches visual parameter envelopes under Y and full XYZ rotation', () => {
    const platform = createStarterPark().entities.find(isPlatform)!;
    const yRotated = compileEntityCollider({
      ...platform,
      params: { ...platform.params, width: 4, depth: 2, height: 1 },
      transform: {
        ...platform.transform,
        rotation: { x: 0, y: 90, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    })!;
    expect(extent(yRotated.min.x, yRotated.max.x)).toBeCloseTo(2, 8);
    expect(extent(yRotated.min.y, yRotated.max.y)).toBeCloseTo(1, 8);
    expect(extent(yRotated.min.z, yRotated.max.z)).toBeCloseTo(4, 8);

    const xRotated = compileEntityCollider({
      ...platform,
      params: { ...platform.params, width: 4, depth: 2, height: 1 },
      transform: {
        ...platform.transform,
        rotation: { x: 90, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    })!;
    expect(extent(xRotated.min.x, xRotated.max.x)).toBeCloseTo(4, 8);
    expect(extent(xRotated.min.y, xRotated.max.y)).toBeCloseTo(2, 8);
    expect(extent(xRotated.min.z, xRotated.max.z)).toBeCloseTo(1, 8);
    expect(xRotated.walkable).toBe(false);
  });

  it('keeps slope visual envelope, surface normal and boundary samples within tolerance', () => {
    const slope = createStarterPark().entities.find(isSlope)!;
    const fixture: SlopeEntity = {
      ...slope,
      params: { width: 2, length: 4, rise: 1 },
      transform: {
        ...slope.transform,
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const collider = compileEntityCollider(fixture)!;
    const angle = Math.atan2(fixture.params.rise, fixture.params.length);
    const halfThickness = SLOPE_VISUAL_THICKNESS_METERS / 2;

    expect(collider.min.y).toBeCloseTo(-halfThickness * Math.cos(angle), 8);
    expect(collider.max.y).toBeCloseTo(fixture.params.rise + halfThickness * Math.cos(angle), 8);
    expect(collider.min.z).toBeCloseTo(
      -fixture.params.length / 2 - halfThickness * Math.sin(angle),
      8,
    );
    expect(collider.max.z).toBeCloseTo(
      fixture.params.length / 2 + halfThickness * Math.sin(angle),
      8,
    );
    expect(collider.surface?.normal.y).toBeCloseTo(Math.cos(angle), 8);
    expect(collider.surface?.normal.z).toBeCloseTo(Math.sin(angle), 8);

    const surfaceCenterZ = halfThickness * Math.sin(angle);
    const low = sampleColliderSurface(collider, 0, surfaceCenterZ + fixture.params.length / 2);
    const high = sampleColliderSurface(collider, 0, surfaceCenterZ - fixture.params.length / 2);
    expect(low).toBeCloseTo(halfThickness * Math.cos(angle), 8);
    expect(high).toBeCloseTo(fixture.params.rise + halfThickness * Math.cos(angle), 8);
    expect(Math.abs(high! - low! - fixture.params.rise)).toBeLessThanOrEqual(
      WALKABLE_SURFACE_TOLERANCE_METERS,
    );

    expect(
      sampleColliderSurface(collider, fixture.params.width / 2, surfaceCenterZ),
    ).not.toBeNull();
    expect(
      sampleColliderSurface(
        collider,
        fixture.params.width / 2 + COLLIDER_EPSILON_METERS * 2,
        surfaceCenterZ,
      ),
    ).toBeNull();

    expect(validateSpawnPoint({ x: 0, y: 0, z: surfaceCenterZ }, [collider])).toMatchObject({
      valid: true,
      position: { x: 0, y: sampleColliderSurface(collider, 0, surfaceCenterZ), z: surfaceCenterZ },
      surfaceId: collider.id,
    });
    expect(safeResetPosition({ x: 0, y: 0, z: surfaceCenterZ }, [collider]).y).toBeCloseTo(
      sampleColliderSurface(collider, 0, surfaceCenterZ)! + 0.02,
      8,
    );
  });

  it('uses a round narrow-phase proxy for curved upright props with a bounded visual offset', () => {
    const plant = createStarterPark().entities.find((entity) => entity.type === 'plant')!;
    const fixture = {
      ...plant,
      params: { ...plant.params, canopyScale: 1 },
      transform: {
        ...plant.transform,
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 37, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const collider = compileEntityCollider(fixture)!;
    expect(collider.shape).toEqual({
      kind: 'vertical-cylinder',
      centerX: 0,
      centerZ: 0,
      radius: 0.25,
    });
    const renderedTrunkRadius = 0.15;
    expect(
      collider.shape.kind === 'vertical-cylinder' ? collider.shape.radius : Infinity,
    ).toBeLessThanOrEqual(renderedTrunkRadius + CURVED_PROXY_TOLERANCE_METERS);

    const nonUniform = compileEntityCollider({
      ...fixture,
      transform: { ...fixture.transform, scale: { x: 2, y: 1, z: 1 } },
    })!;
    expect(nonUniform.shape.kind).toBe('box');
  });
});
