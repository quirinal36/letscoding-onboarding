import { describe, expect, it } from 'vitest';

import {
  SelectionManager,
  createModuleInstance,
  createSceneState,
  createSceneTree,
  createSelectionProxyMetadata,
  searchSceneTree,
} from '../../src/editor';

describe('selection', () => {
  it('supports replace, add, toggle, remove, and ranges', () => {
    const selection = new SelectionManager();
    selection.select('a');
    selection.select('b', 'add');
    selection.select('a', 'toggle');
    expect(selection.ids).toEqual(['b']);
    selection.selectRange('d', ['a', 'b', 'c', 'd']);
    expect(selection.ids).toEqual(['b', 'c', 'd']);
    expect(selection.activeId).toBe('d');
    selection.select('c', 'remove');
    expect(selection.ids).toEqual(['b', 'd']);
  });

  it('prunes deleted ids while retaining a sensible active item', () => {
    const a = createModuleInstance({ id: 'a', kind: 'plant' });
    const scene = createSceneState({ modules: { a }, order: ['a'] });
    const selection = new SelectionManager();
    selection.selectMany(['a', 'gone']);
    expect(selection.prune(scene)).toEqual({ ids: ['a'], activeId: 'a', anchorId: 'a' });
  });
});

describe('scene tree', () => {
  it('builds hierarchy and searches name, category, and tags', () => {
    const platform = createModuleInstance({
      id: 'platform',
      kind: 'platform',
      name: 'Picnic Island',
    });
    const bench = createModuleInstance({
      id: 'bench',
      kind: 'bench',
      name: 'Quiet Seat',
      parentId: 'platform',
      metadata: { tags: ['rest', 'accessible'] },
    });
    const scene = createSceneState({
      modules: { platform, bench },
      order: ['platform', 'bench'],
    });

    const tree = createSceneTree(scene);
    expect(tree).toHaveLength(1);
    expect(tree[0]?.children[0]?.id).toBe('bench');
    expect(searchSceneTree(scene, 'quiet rest')[0]).toEqual(
      expect.objectContaining({ id: 'bench', path: ['platform', 'bench'] }),
    );
    expect(searchSceneTree(scene, 'structure').map((result) => result.id)).toEqual(['platform']);
  });

  it('emits renderer-neutral selection proxy metadata', () => {
    const plant = createModuleInstance({ id: 'tree-1', kind: 'plant', name: 'Mint Tree' });
    const proxy = createSelectionProxyMetadata(plant);
    expect(proxy).toEqual(
      expect.objectContaining({
        objectId: 'tree-1',
        role: 'selection-proxy',
        hitShape: 'bounds-box',
        shapeToken: 'lollipop-foliage',
        accessibleLabel: 'Bubble Tree: Mint Tree',
      }),
    );
  });
});
