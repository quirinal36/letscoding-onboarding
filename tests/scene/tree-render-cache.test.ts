import { afterEach, describe, expect, it, vi } from 'vitest';

import { defaultAppearance } from '../../src/domain';
import {
  disposeTreeRenderCache,
  getTreeGeometry,
  getTreeMaterial,
  treeRenderCacheSize,
} from '../../src/scene/treeRenderCache';

describe('tree geometry/material cache', () => {
  afterEach(() => disposeTreeRenderCache());

  it('shares equal resources and separates quality geometry', () => {
    const appearance = defaultAppearance('plant');
    expect(getTreeGeometry('canopy', 'round-tree', 1)).toBe(
      getTreeGeometry('canopy', 'round-tree', 1),
    );
    expect(getTreeGeometry('canopy', 'round-tree', 1)).not.toBe(
      getTreeGeometry('canopy', 'round-tree', 2),
    );
    expect(getTreeMaterial('canopy', appearance)).toBe(getTreeMaterial('canopy', appearance));
    expect(treeRenderCacheSize()).toEqual({ geometries: 2, materials: 1 });
  });

  it('disposes every cached resource and permits clean recreation', () => {
    const geometry = getTreeGeometry('trunk', 'round-tree', 1);
    const material = getTreeMaterial('trunk', defaultAppearance('plant'));
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    disposeTreeRenderCache();

    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(materialDispose).toHaveBeenCalledOnce();
    expect(treeRenderCacheSize()).toEqual({ geometries: 0, materials: 0 });
    expect(getTreeGeometry('trunk', 'round-tree', 1)).not.toBe(geometry);
  });
});
