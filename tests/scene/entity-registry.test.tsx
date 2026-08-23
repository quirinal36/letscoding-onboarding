import { isValidElement } from 'react';
import { describe, expect, it } from 'vitest';

import {
  asUUID,
  defaultAppearance,
  defaultParams,
  type EntityType,
  type ParkEntity,
} from '../../src/domain';
import {
  ENTITY_REGISTRY,
  ENTITY_RESOURCE_LIFECYCLE,
  getEntityRegistration,
  getEntitySelectionProxy,
  REGISTERED_ENTITY_TYPES,
  renderEntityFromRegistry,
  UNKNOWN_ENTITY_PLACEHOLDER_NAME,
  UNKNOWN_ENTITY_SELECTION_PROXY,
} from '../../src/scene/entityRegistry';
import { QUALITY_SETTINGS } from '../../src/scene/quality';

const EXPECTED_TYPES = [
  'ground',
  'path',
  'platform',
  'slope',
  'railing',
  'plant',
  'light',
  'seating',
  'decoration',
] as const satisfies readonly EntityType[];

function entityFor(type: EntityType): ParkEntity {
  const registration = getEntityRegistration(type);
  if (!registration) throw new Error(`Missing test registration for ${type}`);
  return {
    id: asUUID('30000000-0000-4000-8000-000000000003'),
    type,
    name: `Test ${type}`,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    params: registration.defaults.createParams(),
    appearance: registration.defaults.createAppearance(),
    order: 0,
    visible: true,
    locked: false,
  } as ParkEntity;
}

describe('unified entity registry', () => {
  it('registers every known type with fresh domain defaults and both renderer modes', () => {
    expect(REGISTERED_ENTITY_TYPES).toEqual(EXPECTED_TYPES);

    for (const type of EXPECTED_TYPES) {
      const registration = ENTITY_REGISTRY[type];
      expect(registration.type).toBe(type);
      expect(registration.defaults.createParams()).toEqual(defaultParams(type));
      expect(registration.defaults.createParams()).not.toBe(registration.defaults.createParams());
      expect(registration.defaults.createAppearance()).toEqual(defaultAppearance(type));
      expect(typeof registration.editorRenderer).toBe('function');
      expect(typeof registration.runtimeRenderer).toBe('function');

      const entity = entityFor(type);
      expect(
        isValidElement(renderEntityFromRegistry(entity, 'editor', true, QUALITY_SETTINGS.medium)),
      ).toBe(true);
      expect(
        isValidElement(renderEntityFromRegistry(entity, 'runtime', false, QUALITY_SETTINGS.low)),
      ).toBe(true);
    }
  });

  it('provides a finite, positive selection proxy for every registered type', () => {
    for (const type of EXPECTED_TYPES) {
      const proxy = getEntitySelectionProxy(entityFor(type));
      expect(proxy.size).toHaveLength(3);
      expect(proxy.size.every((value) => Number.isFinite(value) && value > 0)).toBe(true);
      expect(Number.isFinite(proxy.y)).toBe(true);
      expect(proxy.y).toBeGreaterThanOrEqual(0);
    }
  });

  it('uses the independent ground module registration for defaults, rendering and selection', () => {
    const ground = entityFor('ground');
    expect(ground.params).toEqual({ width: 10, depth: 10, height: 0.25, cornerRadius: 0.4 });
    expect(getEntitySelectionProxy(ground)).toEqual({ size: [10, 0.25, 10], y: 0.125 });
    expect(
      isValidElement(renderEntityFromRegistry(ground, 'editor', true, QUALITY_SETTINGS.high)),
    ).toBe(true);
  });

  it('returns a safe proxy and visible placeholder for an unknown runtime type', () => {
    const unknown = { ...entityFor('ground'), type: 'future-gazebo' } as unknown as ParkEntity;

    expect(getEntityRegistration('future-gazebo')).toBeUndefined();
    expect(() => getEntitySelectionProxy(unknown)).not.toThrow();
    expect(getEntitySelectionProxy(unknown)).toBe(UNKNOWN_ENTITY_SELECTION_PROXY);

    for (const mode of ['editor', 'runtime'] as const) {
      const rendered = renderEntityFromRegistry(unknown, mode, false, QUALITY_SETTINGS.medium);
      expect(isValidElement<{ name?: string }>(rendered)).toBe(true);
      if (isValidElement<{ name?: string }>(rendered)) {
        expect(rendered.type).toBe('mesh');
        expect(rendered.props.name).toBe(UNKNOWN_ENTITY_PLACEHOLDER_NAME);
      }
    }
  });

  it('declares entity-owned resources for automatic unmount disposal', () => {
    expect(Object.isFrozen(ENTITY_RESOURCE_LIFECYCLE)).toBe(true);
    for (const registration of Object.values(ENTITY_REGISTRY)) {
      expect(registration.resources).toBe(ENTITY_RESOURCE_LIFECYCLE);
      expect(registration.resources).toEqual({
        ownership: 'entity',
        disposal: 'r3f-unmount',
        shared: false,
      });
    }
  });
});
