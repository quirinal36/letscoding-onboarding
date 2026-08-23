import type { ThreeEvent } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import { Color, Euler, MathUtils, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three';

import type { PlantEntity } from '../domain';
import type { QualitySettings } from './quality';
import { resolveTreeInstanceId } from './treeInstancePlan';
import { getTreeGeometry, getTreeMaterial } from './treeRenderCache';

interface InstancedTreesProps {
  readonly entities: readonly PlantEntity[];
  readonly species: 'round-tree' | 'cone-tree';
  readonly quality: QualitySettings;
  readonly interactive: boolean;
  readonly onSelect: (id: string, additive: boolean) => void;
}

function updatePartMatrices(
  mesh: InstancedMesh | null,
  entities: readonly PlantEntity[],
  localY: number,
): void {
  if (!mesh) return;

  const position = new Vector3();
  const rotation = new Euler();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  const partPosition = new Vector3();
  const partScale = new Vector3();
  const entityMatrix = new Matrix4();
  const partMatrix = new Matrix4();
  const result = new Matrix4();

  entities.forEach((entity, index) => {
    const { transform } = entity;
    position.set(transform.position.x, transform.position.y, transform.position.z);
    rotation.set(
      MathUtils.degToRad(transform.rotation.x),
      MathUtils.degToRad(transform.rotation.y),
      MathUtils.degToRad(transform.rotation.z),
    );
    quaternion.setFromEuler(rotation);
    scale.set(transform.scale.x, transform.scale.y, transform.scale.z);
    entityMatrix.compose(position, quaternion, scale);

    const canopyScale = entity.params.canopyScale;
    partPosition.set(0, localY * canopyScale, 0);
    partScale.setScalar(canopyScale);
    partMatrix.compose(partPosition, new Quaternion(), partScale);
    result.multiplyMatrices(entityMatrix, partMatrix);
    mesh.setMatrixAt(index, result);
  });

  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
}

export function InstancedTrees({
  entities,
  species,
  quality,
  interactive,
  onSelect,
}: InstancedTreesProps) {
  const trunks = useRef<InstancedMesh>(null);
  const canopies = useRef<InstancedMesh>(null);
  const appearance = entities[0]?.appearance;

  useLayoutEffect(() => {
    updatePartMatrices(trunks.current, entities, 0.65);
    updatePartMatrices(canopies.current, entities, 1.55);

    const canopyMesh = canopies.current;
    if (!canopyMesh) return;
    const color = new Color();
    entities.forEach((entity, index) => {
      canopyMesh.setColorAt(index, color.set(entity.appearance.color));
    });
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  }, [entities]);

  if (!appearance || entities.length === 0) return null;

  const handleSelect = (event: ThreeEvent<MouseEvent>) => {
    const id = resolveTreeInstanceId(entities, event.instanceId);
    if (!id) return;
    event.stopPropagation();
    onSelect(id, event.shiftKey || event.metaKey || event.ctrlKey);
  };
  const interaction = interactive ? { onClick: handleSelect } : {};
  const roundTreeDetail = quality.vegetationDetail > 0.8 ? 2 : 1;
  const trunkGeometry = getTreeGeometry('trunk', species, roundTreeDetail);
  const canopyGeometry = getTreeGeometry('canopy', species, roundTreeDetail);
  const trunkMaterial = getTreeMaterial('trunk', appearance);
  const canopyMaterial = getTreeMaterial('canopy', appearance);

  return (
    <group>
      <instancedMesh
        ref={trunks}
        args={[undefined, undefined, entities.length]}
        castShadow={quality.shadows}
        dispose={null}
        geometry={trunkGeometry}
        material={trunkMaterial}
        {...interaction}
      />
      <instancedMesh
        ref={canopies}
        args={[undefined, undefined, entities.length]}
        castShadow={quality.shadows}
        dispose={null}
        geometry={canopyGeometry}
        material={canopyMaterial}
        {...interaction}
      />
    </group>
  );
}
