/* eslint-disable react-refresh/only-export-components -- renderer components and their typed registration contract intentionally share one module. */
import { Edges, RoundedBox } from '@react-three/drei';
import { type ReactNode } from 'react';

import {
  defaultAppearance,
  defaultParams,
  type EntityAppearance,
  type EntityType,
  type ParkEntity,
} from '../domain';
import type { QualitySettings } from './quality';
import { resolveEntityMaterial } from './materialPresets';

type EntityFor<Type extends EntityType> = Extract<ParkEntity, { type: Type }>;

export interface EntitySelectionProxy {
  readonly size: [number, number, number];
  readonly y: number;
}

export interface EntityRendererProps<Entity extends ParkEntity> {
  readonly entity: Entity;
  readonly selected: boolean;
  readonly quality: QualitySettings;
}

export type EntityRenderer<Entity extends ParkEntity> = (
  props: EntityRendererProps<Entity>,
) => ReactNode;

export interface EntityTypeDefaults<Entity extends ParkEntity> {
  readonly createParams: () => Entity['params'];
  readonly createAppearance: () => EntityAppearance;
}

/**
 * Registry meshes use declarative, entity-owned R3F geometry/material/texture
 * nodes. R3F disposes those resources when the entity subtree unmounts. Shared
 * resources must opt into a separate cache with an explicit disposal owner.
 */
export interface EntityResourceLifecycle {
  readonly ownership: 'entity';
  readonly disposal: 'r3f-unmount';
  readonly shared: false;
}

export interface EntityRegistration<Type extends EntityType> {
  readonly type: Type;
  readonly defaults: EntityTypeDefaults<EntityFor<Type>>;
  readonly editorRenderer: EntityRenderer<EntityFor<Type>>;
  readonly runtimeRenderer: EntityRenderer<EntityFor<Type>>;
  readonly selectionProxy: (entity: EntityFor<Type>) => EntitySelectionProxy;
  readonly resources: EntityResourceLifecycle;
}

export type EntityRegistry = {
  readonly [Type in EntityType]: EntityRegistration<Type>;
};

export type AnyEntityRegistration = EntityRegistry[EntityType];

export const ENTITY_RESOURCE_LIFECYCLE: EntityResourceLifecycle = Object.freeze({
  ownership: 'entity',
  disposal: 'r3f-unmount',
  shared: false,
});

export const UNKNOWN_ENTITY_SELECTION_PROXY: EntitySelectionProxy = Object.freeze({
  size: [1, 1, 1] as [number, number, number],
  y: 0.5,
});

export const UNKNOWN_ENTITY_PLACEHOLDER_NAME = 'unknown-entity-placeholder';

interface MaterialProps {
  entity: ParkEntity;
  selected: boolean;
}

function EntityMaterial({ entity, selected }: MaterialProps) {
  const material = resolveEntityMaterial(entity.appearance);
  return (
    <meshStandardMaterial
      color={material.color}
      emissive={selected ? '#fff4a8' : material.emissiveColor}
      emissiveIntensity={selected ? 0.28 : material.emissiveIntensity}
      metalness={material.metalness}
      opacity={material.opacity}
      roughness={material.roughness}
      transparent={material.opacity < 1}
    />
  );
}

function SelectionEdges({ selected }: { selected: boolean }) {
  return selected ? <Edges color="#145bd7" lineWidth={2.5} /> : null;
}

function GroundMesh({ entity, selected }: EntityRendererProps<EntityFor<'ground'>>) {
  const { width, depth, height, cornerRadius } = entity.params;
  return (
    <RoundedBox
      args={[width, height, depth]}
      position={[0, height / 2, 0]}
      radius={cornerRadius}
      smoothness={3}
    >
      <EntityMaterial entity={entity} selected={selected} />
      <SelectionEdges selected={selected} />
    </RoundedBox>
  );
}

function PathMesh({ entity, selected }: EntityRendererProps<EntityFor<'path'>>) {
  const { width, length, thickness, cornerRadius } = entity.params;
  return (
    <RoundedBox
      args={[width, thickness, length]}
      position={[0, thickness / 2, 0]}
      radius={Math.min(cornerRadius, thickness * 0.45)}
      smoothness={3}
    >
      <EntityMaterial entity={entity} selected={selected} />
      <SelectionEdges selected={selected} />
    </RoundedBox>
  );
}

function PlatformMesh({ entity, selected }: EntityRendererProps<EntityFor<'platform'>>) {
  const { width, depth, height, cornerRadius } = entity.params;
  return (
    <RoundedBox
      args={[width, height, depth]}
      position={[0, height / 2, 0]}
      radius={cornerRadius}
      smoothness={3}
    >
      <EntityMaterial entity={entity} selected={selected} />
      <SelectionEdges selected={selected} />
    </RoundedBox>
  );
}

function SlopeMesh({ entity, selected }: EntityRendererProps<EntityFor<'slope'>>) {
  const { width, length, rise } = entity.params;
  const angle = Math.atan2(rise, length);
  const surfaceLength = Math.hypot(rise, length);
  return (
    <mesh position={[0, rise / 2, 0]} rotation={[angle, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, 0.22, surfaceLength]} />
      <EntityMaterial entity={entity} selected={selected} />
      <SelectionEdges selected={selected} />
    </mesh>
  );
}

function RailingMesh({ entity, selected }: EntityRendererProps<EntityFor<'railing'>>) {
  const { length, height, postSpacing } = entity.params;
  const posts = Math.max(2, Math.ceil(length / postSpacing) + 1);
  return (
    <group>
      {Array.from({ length: posts }, (_, index) => {
        const x = -length / 2 + (index / (posts - 1)) * length;
        return (
          <mesh key={x} position={[x, height / 2, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.075, height, 10]} />
            <EntityMaterial entity={entity} selected={selected} />
          </mesh>
        );
      })}
      {[height * 0.55, height].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, length, 10]} />
          <EntityMaterial entity={entity} selected={selected} />
          <SelectionEdges selected={selected} />
        </mesh>
      ))}
    </group>
  );
}

function PlantMesh({ entity, selected, quality }: EntityRendererProps<EntityFor<'plant'>>) {
  const scale = entity.params.canopyScale;
  const segments = quality.vegetationDetail > 0.8 ? 2 : 1;
  if (entity.params.species === 'shrub' || entity.params.species === 'flower-cluster') {
    const count = Math.max(2, Math.round(5 * quality.vegetationDetail));
    return (
      <group>
        {Array.from({ length: count }, (_, index) => {
          const angle = (index / count) * Math.PI * 2 + entity.params.variation;
          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * 0.28, 0.32, Math.sin(angle) * 0.28]}
              castShadow
            >
              <icosahedronGeometry args={[0.38 * scale, segments]} />
              <meshStandardMaterial
                color={
                  entity.params.species === 'flower-cluster' && index % 2
                    ? '#fa8679'
                    : entity.appearance.color
                }
                roughness={0.9}
              />
              {index === 0 && <SelectionEdges selected={selected} />}
            </mesh>
          );
        })}
      </group>
    );
  }

  if (entity.params.species === 'grass-tuft') {
    return (
      <mesh position={[0, 0.3, 0]} castShadow>
        <coneGeometry args={[0.38 * scale, 0.65 * scale, 7]} />
        <EntityMaterial entity={entity} selected={selected} />
        <SelectionEdges selected={selected} />
      </mesh>
    );
  }

  return (
    <group>
      <mesh position={[0, 0.65 * scale, 0]} castShadow>
        <cylinderGeometry args={[0.11 * scale, 0.15 * scale, 1.3 * scale, 10]} />
        <meshStandardMaterial color="#986b4a" roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.55 * scale, 0]} castShadow>
        {entity.params.species === 'cone-tree' ? (
          <coneGeometry args={[0.72 * scale, 1.9 * scale, 10]} />
        ) : (
          <icosahedronGeometry args={[0.78 * scale, segments]} />
        )}
        <EntityMaterial entity={entity} selected={selected} />
        <SelectionEdges selected={selected} />
      </mesh>
    </group>
  );
}

function LightMesh({ entity, selected, quality }: EntityRendererProps<EntityFor<'light'>>) {
  const height = entity.params.style === 'bollard' ? 0.8 : 2.4;
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, height, 12]} />
        <meshStandardMaterial color="#56ac9c" metalness={0.1} roughness={0.55} />
      </mesh>
      <mesh position={[0, height, 0]} castShadow>
        <sphereGeometry args={[0.2, 16, 12]} />
        <EntityMaterial entity={entity} selected={selected} />
        <SelectionEdges selected={selected} />
      </mesh>
      {quality.pointLights && (
        <pointLight
          castShadow={false}
          color={entity.appearance.emissiveColor ?? '#fff1a8'}
          distance={entity.params.range}
          intensity={entity.params.intensity * 0.25}
          position={[0, height, 0]}
        />
      )}
    </group>
  );
}

function SeatingMesh({ entity, selected }: EntityRendererProps<EntityFor<'seating'>>) {
  const width = entity.params.style === 'stool' ? 0.65 : Math.max(1.5, entity.params.seats * 0.55);
  return (
    <group>
      <RoundedBox
        args={[width, 0.18, 0.5]}
        position={[0, 0.62, 0]}
        radius={0.07}
        smoothness={2}
        castShadow
      >
        <EntityMaterial entity={entity} selected={selected} />
        <SelectionEdges selected={selected} />
      </RoundedBox>
      {entity.params.style !== 'stool' && (
        <RoundedBox
          args={[width, 0.52, 0.14]}
          position={[0, 0.94, 0.2]}
          radius={0.06}
          smoothness={2}
          castShadow
        >
          <EntityMaterial entity={entity} selected={selected} />
        </RoundedBox>
      )}
      {[-width * 0.36, width * 0.36].map((x) => (
        <mesh key={x} position={[x, 0.31, 0]} castShadow>
          <boxGeometry args={[0.12, 0.62, 0.4]} />
          <meshStandardMaterial color="#56ac9c" roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

function DecorationMesh({ entity, selected }: EntityRendererProps<EntityFor<'decoration'>>) {
  if (entity.params.style === 'planter') {
    return (
      <group>
        <RoundedBox
          args={[1.35, 0.55, 0.8]}
          position={[0, 0.275, 0]}
          radius={0.16}
          smoothness={3}
          castShadow
        >
          <EntityMaterial entity={entity} selected={selected} />
          <SelectionEdges selected={selected} />
        </RoundedBox>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[1.08, 0.08, 0.55]} />
          <meshStandardMaterial color="#6c9c55" roughness={1} />
        </mesh>
      </group>
    );
  }
  return (
    <RoundedBox args={[0.8, 1, 0.8]} position={[0, 0.5, 0]} radius={0.16} smoothness={3} castShadow>
      <EntityMaterial entity={entity} selected={selected} />
      <SelectionEdges selected={selected} />
    </RoundedBox>
  );
}

function createDefaults<Type extends EntityType>(type: Type): EntityTypeDefaults<EntityFor<Type>> {
  return Object.freeze({
    // defaultParams currently exposes the union at the domain boundary. The
    // literal type and registry key make this correlation safe and local.
    createParams: () => defaultParams(type) as EntityFor<Type>['params'],
    createAppearance: () => defaultAppearance(type),
  });
}

function defineRegistration<Type extends EntityType>(
  registration: Omit<EntityRegistration<Type>, 'resources'>,
): EntityRegistration<Type> {
  return Object.freeze({ ...registration, resources: ENTITY_RESOURCE_LIFECYCLE });
}

const renderGround: EntityRenderer<EntityFor<'ground'>> = (props) => <GroundMesh {...props} />;
const renderPath: EntityRenderer<EntityFor<'path'>> = (props) => <PathMesh {...props} />;
const renderPlatform: EntityRenderer<EntityFor<'platform'>> = (props) => (
  <PlatformMesh {...props} />
);
const renderSlope: EntityRenderer<EntityFor<'slope'>> = (props) => <SlopeMesh {...props} />;
const renderRailing: EntityRenderer<EntityFor<'railing'>> = (props) => <RailingMesh {...props} />;
const renderPlant: EntityRenderer<EntityFor<'plant'>> = (props) => <PlantMesh {...props} />;
const renderLight: EntityRenderer<EntityFor<'light'>> = (props) => <LightMesh {...props} />;
const renderSeating: EntityRenderer<EntityFor<'seating'>> = (props) => <SeatingMesh {...props} />;
const renderDecoration: EntityRenderer<EntityFor<'decoration'>> = (props) => (
  <DecorationMesh {...props} />
);

const registrations = {
  ground: defineRegistration({
    type: 'ground',
    defaults: createDefaults('ground'),
    editorRenderer: renderGround,
    runtimeRenderer: renderGround,
    selectionProxy: (entity) => ({
      size: [entity.params.width, entity.params.height, entity.params.depth],
      y: entity.params.height / 2,
    }),
  }),
  path: defineRegistration({
    type: 'path',
    defaults: createDefaults('path'),
    editorRenderer: renderPath,
    runtimeRenderer: renderPath,
    selectionProxy: (entity) => ({
      size: [entity.params.width, entity.params.thickness, entity.params.length],
      y: entity.params.thickness / 2,
    }),
  }),
  platform: defineRegistration({
    type: 'platform',
    defaults: createDefaults('platform'),
    editorRenderer: renderPlatform,
    runtimeRenderer: renderPlatform,
    selectionProxy: (entity) => ({
      size: [entity.params.width, entity.params.height, entity.params.depth],
      y: entity.params.height / 2,
    }),
  }),
  slope: defineRegistration({
    type: 'slope',
    defaults: createDefaults('slope'),
    editorRenderer: renderSlope,
    runtimeRenderer: renderSlope,
    selectionProxy: (entity) => ({
      size: [entity.params.width, entity.params.rise, entity.params.length],
      y: entity.params.rise / 2,
    }),
  }),
  railing: defineRegistration({
    type: 'railing',
    defaults: createDefaults('railing'),
    editorRenderer: renderRailing,
    runtimeRenderer: renderRailing,
    selectionProxy: (entity) => ({
      size: [entity.params.length, entity.params.height, 0.34],
      y: entity.params.height / 2,
    }),
  }),
  plant: defineRegistration({
    type: 'plant',
    defaults: createDefaults('plant'),
    editorRenderer: renderPlant,
    runtimeRenderer: renderPlant,
    selectionProxy: (entity) => {
      const width = Math.max(0.8, entity.params.canopyScale * 1.6);
      return {
        size: [width, entity.params.canopyScale * 2.4, width],
        y: entity.params.canopyScale * 1.2,
      };
    },
  }),
  light: defineRegistration({
    type: 'light',
    defaults: createDefaults('light'),
    editorRenderer: renderLight,
    runtimeRenderer: renderLight,
    selectionProxy: (entity) => ({
      size: [0.55, entity.params.style === 'bollard' ? 0.9 : 2.7, 0.55],
      y: entity.params.style === 'bollard' ? 0.45 : 1.35,
    }),
  }),
  seating: defineRegistration({
    type: 'seating',
    defaults: createDefaults('seating'),
    editorRenderer: renderSeating,
    runtimeRenderer: renderSeating,
    selectionProxy: (entity) => {
      const width =
        entity.params.style === 'stool' ? 0.8 : Math.max(1.7, entity.params.seats * 0.55);
      return { size: [width, 1.2, 0.8], y: 0.6 };
    },
  }),
  decoration: defineRegistration({
    type: 'decoration',
    defaults: createDefaults('decoration'),
    editorRenderer: renderDecoration,
    runtimeRenderer: renderDecoration,
    selectionProxy: () => ({ size: [1.4, 1.2, 1], y: 0.6 }),
  }),
} satisfies EntityRegistry;

export const ENTITY_REGISTRY: EntityRegistry = Object.freeze(registrations);

export const REGISTERED_ENTITY_TYPES = Object.freeze(Object.keys(ENTITY_REGISTRY) as EntityType[]);

export function getEntityRegistration(type: unknown): AnyEntityRegistration | undefined {
  if (typeof type !== 'string' || !Object.hasOwn(ENTITY_REGISTRY, type)) return undefined;
  return ENTITY_REGISTRY[type as EntityType] as AnyEntityRegistration;
}

function invokeSelectionProxy(
  registration: AnyEntityRegistration,
  entity: ParkEntity,
): EntitySelectionProxy {
  // getEntityRegistration(entity.type) preserves this discriminant/key
  // correlation. Keep the erasure in one guarded adapter instead of every
  // renderer and proxy implementation.
  const selectionProxy = registration.selectionProxy as unknown as (
    value: ParkEntity,
  ) => EntitySelectionProxy;
  return selectionProxy(entity);
}

export function getEntitySelectionProxy(entity: ParkEntity): EntitySelectionProxy {
  const registration = getEntityRegistration((entity as { type: unknown }).type);
  return registration ? invokeSelectionProxy(registration, entity) : UNKNOWN_ENTITY_SELECTION_PROXY;
}

export type EntityRenderMode = 'editor' | 'runtime';

function unknownEntityPlaceholder(): ReactNode {
  return (
    <mesh name={UNKNOWN_ENTITY_PLACEHOLDER_NAME} position={[0, 0.5, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#d9487a" emissive="#5b1732" wireframe />
    </mesh>
  );
}

export function renderEntityFromRegistry(
  entity: ParkEntity,
  mode: EntityRenderMode,
  selected: boolean,
  quality: QualitySettings,
): ReactNode {
  const registration = getEntityRegistration((entity as { type: unknown }).type);
  if (!registration) return unknownEntityPlaceholder();

  const renderer = (mode === 'editor'
    ? registration.editorRenderer
    : registration.runtimeRenderer) as unknown as EntityRenderer<ParkEntity>;
  return renderer({ entity, selected, quality });
}
