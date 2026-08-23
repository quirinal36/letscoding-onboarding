import { getModuleDefinition } from './catalog';
import { computeWorldBounds, getBoundsCenter } from './geometry';
import { PASTEL_TOY_PALETTE, type PastelShapeToken } from './tokens';
import type { Bounds3, ModuleInstance, SceneState, Vector3 } from './types';

export type SelectionMode = 'replace' | 'add' | 'remove' | 'toggle';

export interface SelectionSnapshot {
  ids: readonly string[];
  activeId: string | null;
  anchorId: string | null;
}

export class SelectionManager {
  private selectedIds: string[] = [];

  private activeSelectionId: string | null = null;

  private rangeAnchorId: string | null = null;

  get ids(): readonly string[] {
    return [...this.selectedIds];
  }

  get activeId(): string | null {
    return this.activeSelectionId;
  }

  get anchorId(): string | null {
    return this.rangeAnchorId;
  }

  get size(): number {
    return this.selectedIds.length;
  }

  has(id: string): boolean {
    return this.selectedIds.includes(id);
  }

  select(id: string, mode: SelectionMode = 'replace'): SelectionSnapshot {
    return this.selectMany([id], mode);
  }

  selectMany(ids: readonly string[], mode: SelectionMode = 'replace'): SelectionSnapshot {
    const uniqueIds = uniqueNonEmpty(ids);
    if (mode === 'replace') {
      this.selectedIds = uniqueIds;
    } else if (mode === 'add') {
      this.selectedIds = uniqueNonEmpty([...this.selectedIds, ...uniqueIds]);
    } else if (mode === 'remove') {
      const removal = new Set(uniqueIds);
      this.selectedIds = this.selectedIds.filter((id) => !removal.has(id));
    } else {
      const toggled = [...this.selectedIds];
      for (const id of uniqueIds) {
        const index = toggled.indexOf(id);
        if (index >= 0) toggled.splice(index, 1);
        else toggled.push(id);
      }
      this.selectedIds = toggled;
    }

    this.activeSelectionId = this.selectedIds.at(-1) ?? null;
    if (
      mode === 'replace' ||
      !this.rangeAnchorId ||
      !this.selectedIds.includes(this.rangeAnchorId)
    ) {
      this.rangeAnchorId = this.selectedIds[0] ?? null;
    }
    return this.snapshot();
  }

  /** Select an inclusive range using the current scene-tree/render order. */
  selectRange(targetId: string, order: readonly string[], additive = false): SelectionSnapshot {
    const anchor = this.rangeAnchorId;
    const anchorIndex = anchor ? order.indexOf(anchor) : -1;
    const targetIndex = order.indexOf(targetId);
    if (anchorIndex < 0 || targetIndex < 0)
      return this.select(targetId, additive ? 'add' : 'replace');
    const start = Math.min(anchorIndex, targetIndex);
    const end = Math.max(anchorIndex, targetIndex);
    const range = order.slice(start, end + 1);
    const existingAnchor = this.rangeAnchorId;
    const result = this.selectMany(range, additive ? 'add' : 'replace');
    this.rangeAnchorId = existingAnchor;
    this.activeSelectionId = targetId;
    return { ...result, activeId: targetId, anchorId: existingAnchor };
  }

  selectAll(scene: SceneState): SelectionSnapshot {
    return this.selectMany(
      scene.order.filter((id) => Boolean(scene.modules[id])),
      'replace',
    );
  }

  clear(): SelectionSnapshot {
    this.selectedIds = [];
    this.activeSelectionId = null;
    this.rangeAnchorId = null;
    return this.snapshot();
  }

  prune(scene: SceneState): SelectionSnapshot {
    this.selectedIds = this.selectedIds.filter((id) => Boolean(scene.modules[id]));
    if (!this.activeSelectionId || !scene.modules[this.activeSelectionId]) {
      this.activeSelectionId = this.selectedIds.at(-1) ?? null;
    }
    if (!this.rangeAnchorId || !scene.modules[this.rangeAnchorId]) {
      this.rangeAnchorId = this.selectedIds[0] ?? null;
    }
    return this.snapshot();
  }

  restore(snapshot: SelectionSnapshot): SelectionSnapshot {
    this.selectedIds = uniqueNonEmpty(snapshot.ids);
    this.activeSelectionId =
      snapshot.activeId && this.selectedIds.includes(snapshot.activeId)
        ? snapshot.activeId
        : (this.selectedIds.at(-1) ?? null);
    this.rangeAnchorId =
      snapshot.anchorId && this.selectedIds.includes(snapshot.anchorId)
        ? snapshot.anchorId
        : (this.selectedIds[0] ?? null);
    return this.snapshot();
  }

  snapshot(): SelectionSnapshot {
    return {
      ids: [...this.selectedIds],
      activeId: this.activeSelectionId,
      anchorId: this.rangeAnchorId,
    };
  }
}

function uniqueNonEmpty(ids: readonly string[]): string[] {
  return [...new Set(ids.filter((id) => id.trim().length > 0))];
}

export interface SceneTreeNode {
  id: string;
  module: ModuleInstance;
  depth: number;
  path: readonly string[];
  children: SceneTreeNode[];
}

function hasInvalidParentChain(id: string, scene: SceneState): boolean {
  const visited = new Set<string>([id]);
  let parentId = scene.modules[id]?.parentId;
  while (parentId) {
    if (visited.has(parentId)) return true;
    visited.add(parentId);
    const parent = scene.modules[parentId];
    if (!parent) return true;
    parentId = parent.parentId;
  }
  return false;
}

export function createSceneTree(scene: SceneState): SceneTreeNode[] {
  const orderedIds = uniqueNonEmpty([
    ...scene.order.filter((id) => Boolean(scene.modules[id])),
    ...Object.keys(scene.modules),
  ]);
  const childrenByParent = new Map<string, string[]>();
  const roots: string[] = [];

  for (const id of orderedIds) {
    const module = scene.modules[id];
    if (!module) continue;
    const parentId = module.parentId;
    if (!parentId || !scene.modules[parentId] || hasInvalidParentChain(id, scene)) {
      roots.push(id);
      continue;
    }
    const siblings = childrenByParent.get(parentId) ?? [];
    siblings.push(id);
    childrenByParent.set(parentId, siblings);
  }

  const build = (id: string, path: readonly string[]): SceneTreeNode => {
    const module = scene.modules[id];
    if (!module) throw new Error(`Scene tree referenced missing module "${id}".`);
    const nextPath = [...path, id];
    return {
      id,
      module,
      depth: path.length,
      path: nextPath,
      children: (childrenByParent.get(id) ?? []).map((childId) => build(childId, nextPath)),
    };
  };

  return roots.map((id) => build(id, []));
}

export function flattenSceneTree(nodes: readonly SceneTreeNode[]): SceneTreeNode[] {
  const flattened: SceneTreeNode[] = [];
  const visit = (node: SceneTreeNode): void => {
    flattened.push(node);
    node.children.forEach(visit);
  };
  nodes.forEach(visit);
  return flattened;
}

export type SceneSearchMatchField = 'id' | 'name' | 'kind' | 'category' | 'tag';

export interface SceneSearchResult {
  id: string;
  module: ModuleInstance;
  path: readonly string[];
  pathNames: readonly string[];
  matchedFields: readonly SceneSearchMatchField[];
}

export function searchSceneTree(scene: SceneState, query: string): SceneSearchResult[] {
  const tokens = query.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const flattened = flattenSceneTree(createSceneTree(scene));
  if (tokens.length === 0) {
    return flattened.map((node) => ({
      id: node.id,
      module: node.module,
      path: node.path,
      pathNames: node.path.map((id) => scene.modules[id]?.name ?? id),
      matchedFields: [],
    }));
  }

  return flattened.flatMap((node) => {
    const definition = getModuleDefinition(node.module.kind);
    const values: Record<SceneSearchMatchField, readonly string[]> = {
      id: [node.id],
      name: [node.module.name],
      kind: [node.module.kind, definition.label],
      category: [definition.category],
      tag: node.module.metadata?.tags ?? [],
    };
    const normalized = Object.fromEntries(
      Object.entries(values).map(([field, entries]) => [
        field,
        entries.map((entry) => entry.toLocaleLowerCase()),
      ]),
    ) as Record<SceneSearchMatchField, string[]>;
    const allTokensMatch = tokens.every((token) =>
      Object.values(normalized).some((entries) => entries.some((entry) => entry.includes(token))),
    );
    if (!allTokensMatch) return [];
    const matchedFields = (Object.keys(normalized) as SceneSearchMatchField[]).filter((field) =>
      tokens.some((token) => normalized[field].some((entry) => entry.includes(token))),
    );
    return [
      {
        id: node.id,
        module: node.module,
        path: node.path,
        pathNames: node.path.map((id) => scene.modules[id]?.name ?? id),
        matchedFields,
      },
    ];
  });
}

export interface SelectionProxyMetadata {
  objectId: string;
  role: 'selection-proxy';
  pickable: true;
  locked: boolean;
  hidden: boolean;
  shapeToken: PastelShapeToken;
  hitShape: 'bounds-box';
  bounds: Bounds3;
  pivot: Vector3;
  outlineColor: string;
  accessibleLabel: string;
}

export function createSelectionProxyMetadata(module: ModuleInstance): SelectionProxyMetadata {
  const definition = getModuleDefinition(module.kind);
  const worldBounds = computeWorldBounds(module);
  return {
    objectId: module.id,
    role: 'selection-proxy',
    pickable: true,
    locked: module.metadata?.locked === true,
    hidden: module.metadata?.hidden === true,
    shapeToken: definition.shapeToken,
    hitShape: 'bounds-box',
    bounds: worldBounds,
    pivot: getBoundsCenter(worldBounds),
    outlineColor: PASTEL_TOY_PALETTE.ink,
    accessibleLabel: `${definition.label}: ${module.name}`,
  };
}
