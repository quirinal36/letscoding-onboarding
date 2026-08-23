import { useMemo } from 'react';

import type { ParkEntity } from '../domain';
import { compileEntityCollider } from '../play';
import { EntityMesh } from './EntityMesh';
import type { QualitySettings } from './quality';

interface PlacementGhostProps {
  readonly entity: ParkEntity;
  readonly valid: boolean;
  readonly quality: QualitySettings;
}

/**
 * Renders the exact snapped transform that will be passed to the placement
 * commit, plus a non-persisted validity proxy. The helper is editor-only and
 * can therefore never enter LevelDocument export or Play rendering.
 */
export function PlacementGhost({ entity, valid, quality }: PlacementGhostProps) {
  const previewEntity = useMemo(
    () =>
      ({
        ...entity,
        appearance: {
          ...entity.appearance,
          opacity: 0.52,
          emissiveColor: valid ? '#65d6ad' : '#d9485f',
          emissiveIntensity: 0.22,
        },
      }) as ParkEntity,
    [entity, valid],
  );
  const collider = useMemo(() => compileEntityCollider(previewEntity), [previewEntity]);

  return (
    <group name="editor-placement-ghost">
      <EntityMesh
        activeTool="select"
        entity={previewEntity}
        interactive={false}
        onSelect={() => {}}
        onTransform={() => {}}
        primary={false}
        quality={quality}
        renderMode="editor"
        selected={false}
        snapEnabled={false}
        snapSize={0.5}
        transformAxes={{ x: true, y: true, z: true }}
        transformSpace="world"
      />
      {collider && (
        <mesh
          position={[
            (collider.min.x + collider.max.x) / 2,
            (collider.min.y + collider.max.y) / 2,
            (collider.min.z + collider.max.z) / 2,
          ]}
          renderOrder={40}
        >
          <boxGeometry
            args={[
              collider.max.x - collider.min.x,
              collider.max.y - collider.min.y,
              collider.max.z - collider.min.z,
            ]}
          />
          <meshBasicMaterial
            color={valid ? '#178c68' : '#d9485f'}
            depthTest={false}
            depthWrite={false}
            opacity={0.9}
            transparent
            wireframe
          />
        </mesh>
      )}
    </group>
  );
}
