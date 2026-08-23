import {
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  MeshStandardMaterial,
  type BufferGeometry,
} from 'three';

import type { EntityAppearance } from '../domain';

const geometries = new Map<string, BufferGeometry>();
const materials = new Map<string, MeshStandardMaterial>();

export function getTreeGeometry(
  part: 'trunk' | 'canopy',
  species: 'round-tree' | 'cone-tree',
  detail: 1 | 2,
): BufferGeometry {
  const key = `${part}:${species}:${detail}`;
  const cached = geometries.get(key);
  if (cached) return cached;
  const geometry =
    part === 'trunk'
      ? new CylinderGeometry(0.11, 0.15, 1.3, 10)
      : species === 'cone-tree'
        ? new ConeGeometry(0.72, 1.9, 10)
        : new IcosahedronGeometry(0.78, detail);
  geometries.set(key, geometry);
  return geometry;
}

export function getTreeMaterial(
  part: 'trunk' | 'canopy',
  appearance: EntityAppearance,
): MeshStandardMaterial {
  const key =
    part === 'trunk'
      ? 'trunk'
      : JSON.stringify([
          appearance.material,
          appearance.opacity,
          appearance.roughness,
          appearance.metalness,
          appearance.emissiveColor ?? '#000000',
          appearance.emissiveIntensity ?? 0,
        ]);
  const cached = materials.get(key);
  if (cached) return cached;
  const material =
    part === 'trunk'
      ? new MeshStandardMaterial({ color: '#986b4a', roughness: 0.88 })
      : new MeshStandardMaterial({
          color: '#ffffff',
          emissive: appearance.emissiveColor ?? '#000000',
          emissiveIntensity: appearance.emissiveIntensity ?? 0,
          metalness: appearance.metalness,
          opacity: appearance.opacity,
          roughness: appearance.roughness,
          transparent: appearance.opacity < 1,
        });
  materials.set(key, material);
  return material;
}

export function treeRenderCacheSize(): { geometries: number; materials: number } {
  return { geometries: geometries.size, materials: materials.size };
}

/** Explicit release hook for page shutdown and deterministic tests. */
export function disposeTreeRenderCache(): void {
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  geometries.clear();
  materials.clear();
}
