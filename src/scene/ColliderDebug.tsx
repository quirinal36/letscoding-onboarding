import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { Vector3 } from 'three';

import type { ParkEntity } from '../domain';
import { compileLevelColliders } from '../play';

export function ColliderDebug({ entities }: { entities: readonly ParkEntity[] }) {
  const colliders = useMemo(() => compileLevelColliders(entities), [entities]);
  return (
    <group name="runtime-collider-debug">
      {colliders.map((collider) => {
        const size: [number, number, number] = [
          collider.max.x - collider.min.x,
          collider.max.y - collider.min.y,
          collider.max.z - collider.min.z,
        ];
        const center: [number, number, number] = [
          (collider.min.x + collider.max.x) / 2,
          (collider.min.y + collider.max.y) / 2,
          (collider.min.z + collider.max.z) / 2,
        ];
        const contact = collider.surface
          ? new Vector3(
              collider.surface.corners.reduce((sum, point) => sum + point.x, 0) /
                collider.surface.corners.length,
              collider.surface.corners.reduce((sum, point) => sum + point.y, 0) /
                collider.surface.corners.length,
              collider.surface.corners.reduce((sum, point) => sum + point.z, 0) /
                collider.surface.corners.length,
            )
          : null;
        const normal = collider.surface
          ? new Vector3(
              collider.surface.normal.x,
              collider.surface.normal.y,
              collider.surface.normal.z,
            )
          : null;
        const surfaceOutline = collider.surface
          ? [...collider.surface.corners, collider.surface.corners[0]].map(
              (point) => [point.x, point.y, point.z] as [number, number, number],
            )
          : null;
        return (
          <group key={collider.id}>
            <mesh position={center}>
              {collider.shape.kind === 'vertical-cylinder' ? (
                <cylinderGeometry
                  args={[collider.shape.radius, collider.shape.radius, size[1], 18]}
                />
              ) : (
                <boxGeometry args={size} />
              )}
              <meshBasicMaterial
                color={collider.walkable ? '#176b75' : '#a93855'}
                depthWrite={false}
                opacity={0.22}
                transparent
                wireframe
              />
            </mesh>
            {contact && normal && (
              <>
                {surfaceOutline && (
                  <Line color="#176b75" depthTest={false} lineWidth={2} points={surfaceOutline} />
                )}
                <mesh position={contact}>
                  <sphereGeometry args={[0.07, 8, 6]} />
                  <meshBasicMaterial color="#ffd86a" depthTest={false} />
                </mesh>
                <arrowHelper args={[normal, contact, 0.45, '#176b75', 0.12, 0.08]} />
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}
