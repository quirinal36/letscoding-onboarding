import { createModuleInstance, type CreateModuleInput } from './catalog';
import { applyTransformPatch, type TransformPatch } from './geometry';
import {
  cloneModule,
  cloneTransform,
  type ModuleInstance,
  type ModuleMetadata,
  type ModuleParameters,
  type SceneState,
  type Transform3,
  type Vector3,
} from './types';

export interface EditorCommand {
  readonly label: string;
  execute(scene: SceneState): void;
  undo(scene: SceneState): void;
}

function assertModuleExists(scene: SceneState, id: string): ModuleInstance {
  const module = scene.modules[id];
  if (!module) throw new Error(`Module "${id}" does not exist.`);
  return module;
}

function assertEditable(module: ModuleInstance): void {
  if (module.metadata?.locked) throw new Error(`Module "${module.id}" is locked.`);
}

function assertParentIsValid(scene: SceneState, id: string, parentId: string | undefined): void {
  if (!parentId) return;
  if (!scene.modules[parentId]) throw new Error(`Parent module "${parentId}" does not exist.`);
  if (parentId === id) throw new Error('A module cannot be its own parent.');
  const visited = new Set<string>([id]);
  let cursor: string | undefined = parentId;
  while (cursor) {
    if (visited.has(cursor))
      throw new Error('The requested parent would create a scene-tree cycle.');
    visited.add(cursor);
    cursor = scene.modules[cursor]?.parentId;
  }
}

function insertModule(scene: SceneState, module: ModuleInstance, index?: number): void {
  if (scene.modules[module.id]) throw new Error(`Module "${module.id}" already exists.`);
  assertParentIsValid(scene, module.id, module.parentId);
  scene.modules[module.id] = cloneModule(module);
  const insertionIndex =
    index === undefined ? scene.order.length : Math.max(0, Math.min(index, scene.order.length));
  scene.order.splice(insertionIndex, 0, module.id);
}

function removeModule(scene: SceneState, id: string): ModuleInstance {
  const module = assertModuleExists(scene, id);
  delete scene.modules[id];
  scene.order = scene.order.filter((orderedId) => orderedId !== id);
  return module;
}

export class CreateModuleCommand implements EditorCommand {
  readonly label: string;

  readonly module: ModuleInstance;

  private readonly index: number | undefined;

  constructor(module: ModuleInstance, index?: number, label = `Create ${module.name}`) {
    this.module = cloneModule(module);
    this.index = index;
    this.label = label;
  }

  execute(scene: SceneState): void {
    insertModule(scene, this.module, this.index);
  }

  undo(scene: SceneState): void {
    removeModule(scene, this.module.id);
  }
}

export function createModuleCommand(input: CreateModuleInput, index?: number): CreateModuleCommand {
  return new CreateModuleCommand(createModuleInstance(input), index);
}

function collectDescendantIds(scene: SceneState, rootIds: readonly string[]): string[] {
  const collected = new Set(rootIds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const module of Object.values(scene.modules)) {
      if (module.parentId && collected.has(module.parentId) && !collected.has(module.id)) {
        collected.add(module.id);
        changed = true;
      }
    }
  }
  return scene.order.filter((id) => collected.has(id));
}

function orderParentsBeforeChildren(scene: SceneState, ids: readonly string[]): string[] {
  const pending = new Set(ids);
  const ordered: string[] = [];
  while (pending.size > 0) {
    let progressed = false;
    for (const id of ids) {
      if (!pending.has(id)) continue;
      const parentId = assertModuleExists(scene, id).parentId;
      if (parentId && pending.has(parentId)) continue;
      ordered.push(id);
      pending.delete(id);
      progressed = true;
    }
    if (!progressed) throw new Error('Cannot duplicate a cyclic scene-tree hierarchy.');
  }
  return ordered;
}

export interface DuplicateModulesOptions {
  offset?: Partial<Vector3>;
  includeDescendants?: boolean;
  idFactory?: (sourceId: string, copyIndex: number, scene: SceneState) => string;
}

function defaultCopyId(sourceId: string, _copyIndex: number, scene: SceneState): string {
  const base = `${sourceId}-copy`;
  if (!scene.modules[base]) return base;
  let suffix = 2;
  while (scene.modules[`${base}-${suffix}`]) suffix += 1;
  return `${base}-${suffix}`;
}

export class DuplicateModulesCommand implements EditorCommand {
  readonly label: string;

  readonly sourceIds: readonly string[];

  private readonly options: DuplicateModulesOptions;

  private copies: ModuleInstance[] | null = null;

  private insertionIndex: number | undefined;

  constructor(sourceIds: readonly string[], options: DuplicateModulesOptions = {}) {
    this.sourceIds = [...new Set(sourceIds)];
    this.options = options;
    this.label =
      this.sourceIds.length === 1
        ? 'Duplicate module'
        : `Duplicate ${this.sourceIds.length} modules`;
  }

  get createdIds(): readonly string[] {
    return this.copies?.map((copy) => copy.id) ?? [];
  }

  execute(scene: SceneState): void {
    if (!this.copies) this.prepareCopies(scene);
    if (!this.copies || this.copies.length === 0)
      throw new Error('No modules were selected for duplication.');
    const availableIds = new Set(Object.keys(scene.modules));
    for (const copy of this.copies) {
      if (availableIds.has(copy.id)) throw new Error(`Module "${copy.id}" already exists.`);
      if (copy.parentId && !availableIds.has(copy.parentId)) {
        throw new Error(`Parent module "${copy.parentId}" does not exist.`);
      }
      availableIds.add(copy.id);
    }
    let index = this.insertionIndex ?? scene.order.length;
    for (const copy of this.copies) {
      insertModule(scene, copy, index);
      index += 1;
    }
  }

  undo(scene: SceneState): void {
    if (!this.copies) return;
    for (const copy of [...this.copies].reverse()) removeModule(scene, copy.id);
  }

  private prepareCopies(scene: SceneState): void {
    for (const id of this.sourceIds) {
      assertEditable(assertModuleExists(scene, id));
    }
    const sourceSet =
      this.options.includeDescendants === false
        ? new Set(this.sourceIds)
        : new Set(collectDescendantIds(scene, this.sourceIds));
    const sceneOrderedSources = scene.order.filter((id) => sourceSet.has(id));
    const orderedSources = orderParentsBeforeChildren(scene, sceneOrderedSources);
    const idMap = new Map<string, string>();
    const reserved = new Set(Object.keys(scene.modules));
    const idFactory = this.options.idFactory ?? defaultCopyId;

    orderedSources.forEach((sourceId, copyIndex) => {
      const generated = idFactory(sourceId, copyIndex, scene);
      if (!generated.trim() || reserved.has(generated)) {
        throw new Error(`Duplicate id factory produced an invalid or occupied id: "${generated}".`);
      }
      reserved.add(generated);
      idMap.set(sourceId, generated);
    });

    const offset = { x: 0.5, y: 0, z: 0.5, ...this.options.offset };
    this.copies = orderedSources.map((sourceId) => {
      const source = cloneModule(assertModuleExists(scene, sourceId));
      source.id = idMap.get(sourceId)!;
      source.name = `${source.name} Copy`;
      if (source.parentId) source.parentId = idMap.get(source.parentId) ?? source.parentId;
      else delete source.parentId;
      source.transform.position.x += offset.x;
      source.transform.position.y += offset.y;
      source.transform.position.z += offset.z;
      return source;
    });

    const finalSourceIndex = Math.max(...sceneOrderedSources.map((id) => scene.order.indexOf(id)));
    this.insertionIndex = finalSourceIndex + 1;
  }
}

export interface DeleteModulesOptions {
  includeDescendants?: boolean;
  allowLocked?: boolean;
}

export class DeleteModulesCommand implements EditorCommand {
  readonly label: string;

  readonly requestedIds: readonly string[];

  private readonly options: DeleteModulesOptions;

  private deletedModules: ModuleInstance[] | null = null;

  private originalOrder: string[] | null = null;

  private detachedParents: Map<string, string> | null = null;

  constructor(ids: readonly string[], options: DeleteModulesOptions = {}) {
    this.requestedIds = [...new Set(ids)];
    this.options = options;
    this.label =
      this.requestedIds.length === 1
        ? 'Delete module'
        : `Delete ${this.requestedIds.length} modules`;
  }

  get deletedIds(): readonly string[] {
    return this.deletedModules?.map((module) => module.id) ?? [];
  }

  execute(scene: SceneState): void {
    if (!this.deletedModules) this.capture(scene);
    if (!this.deletedModules || this.deletedModules.length === 0) {
      throw new Error('No modules were selected for deletion.');
    }
    const deletedIds = new Set(this.deletedModules.map((module) => module.id));
    for (const module of [...this.deletedModules].reverse()) {
      if (scene.modules[module.id]) removeModule(scene, module.id);
    }
    if (this.options.includeDescendants === false) {
      for (const module of Object.values(scene.modules)) {
        if (module.parentId && deletedIds.has(module.parentId)) delete module.parentId;
      }
    }
  }

  undo(scene: SceneState): void {
    if (!this.deletedModules || !this.originalOrder) return;
    for (const module of this.deletedModules) {
      if (scene.modules[module.id])
        throw new Error(`Cannot restore occupied module id "${module.id}".`);
      scene.modules[module.id] = cloneModule(module);
    }
    const restoredIds = new Set(this.deletedModules.map((module) => module.id));
    const currentOnly = scene.order.filter(
      (id) => !restoredIds.has(id) && !this.originalOrder!.includes(id),
    );
    scene.order = [
      ...this.originalOrder.filter((id) => Boolean(scene.modules[id])),
      ...currentOnly,
    ];
    if (this.detachedParents) {
      for (const [childId, parentId] of this.detachedParents) {
        if (scene.modules[childId]) scene.modules[childId].parentId = parentId;
      }
    }
  }

  private capture(scene: SceneState): void {
    for (const id of this.requestedIds) {
      const module = assertModuleExists(scene, id);
      if (!this.options.allowLocked) assertEditable(module);
    }
    const ids =
      this.options.includeDescendants === false
        ? scene.order.filter((id) => this.requestedIds.includes(id))
        : collectDescendantIds(scene, this.requestedIds);
    if (!this.options.allowLocked) {
      ids.forEach((id) => assertEditable(assertModuleExists(scene, id)));
    }
    const deletedSet = new Set(ids);
    this.originalOrder = [...scene.order];
    this.deletedModules = ids.map((id) => cloneModule(assertModuleExists(scene, id)));
    this.detachedParents = new Map(
      Object.values(scene.modules)
        .filter(
          (module) =>
            module.parentId && deletedSet.has(module.parentId) && !deletedSet.has(module.id),
        )
        .map((module) => [module.id, module.parentId!]),
    );
  }
}

export type TransformUpdate = Transform3 | TransformPatch;

export class TransformModulesCommand implements EditorCommand {
  readonly label: string;

  private readonly updates: Readonly<Record<string, TransformUpdate>>;

  private previous: Record<string, Transform3> | null = null;

  constructor(updates: Readonly<Record<string, TransformUpdate>>, label = 'Transform modules') {
    this.updates = updates;
    this.label = label;
  }

  execute(scene: SceneState): void {
    const entries = Object.entries(this.updates);
    if (entries.length === 0) throw new Error('No transform updates were provided.');
    const next: Record<string, Transform3> = {};
    for (const [id, update] of entries) {
      const module = assertModuleExists(scene, id);
      assertEditable(module);
      next[id] = applyTransformPatch(module.transform, update);
    }
    if (!this.previous) {
      this.previous = {};
      for (const [id] of entries) {
        const module = assertModuleExists(scene, id);
        this.previous[id] = cloneTransform(module.transform);
      }
    }
    for (const [id, transform] of Object.entries(next)) {
      scene.modules[id]!.transform = transform;
    }
  }

  undo(scene: SceneState): void {
    if (!this.previous) return;
    for (const [id, transform] of Object.entries(this.previous)) {
      assertModuleExists(scene, id).transform = cloneTransform(transform);
    }
  }
}

export interface ModuleUpdatePatch {
  name?: string;
  parentId?: string | undefined;
  params?: Partial<ModuleParameters>;
  metadata?: Partial<ModuleMetadata>;
}

export class UpdateModuleCommand implements EditorCommand {
  readonly label: string;

  private readonly id: string;

  private readonly patch: ModuleUpdatePatch;

  private previous: ModuleInstance | null = null;

  constructor(id: string, patch: ModuleUpdatePatch, label = 'Update module') {
    this.id = id;
    this.patch = patch;
    this.label = label;
  }

  execute(scene: SceneState): void {
    const module = assertModuleExists(scene, this.id);
    assertEditable(module);
    const next = cloneModule(module);
    if (this.patch.name !== undefined) {
      if (!this.patch.name.trim()) throw new Error('Module name cannot be empty.');
      next.name = this.patch.name.trim();
    }
    if ('parentId' in this.patch) {
      assertParentIsValid(scene, this.id, this.patch.parentId);
      if (this.patch.parentId === undefined) delete next.parentId;
      else next.parentId = this.patch.parentId;
    }
    if (this.patch.params) {
      const nextParams = { ...next.params };
      for (const [key, value] of Object.entries(this.patch.params)) {
        if (value !== undefined) nextParams[key] = value;
      }
      next.params = nextParams;
    }
    if (this.patch.metadata) {
      const nextMetadata: ModuleMetadata = { ...next.metadata };
      for (const [key, value] of Object.entries(this.patch.metadata)) {
        if (value === undefined) delete nextMetadata[key];
        else nextMetadata[key] = key === 'tags' && Array.isArray(value) ? [...value] : value;
      }
      next.metadata = nextMetadata;
    }
    if (!this.previous) this.previous = cloneModule(module);
    scene.modules[this.id] = next;
  }

  undo(scene: SceneState): void {
    if (!this.previous) return;
    scene.modules[this.id] = cloneModule(this.previous);
  }
}

export class BatchCommand implements EditorCommand {
  readonly label: string;

  readonly commands: readonly EditorCommand[];

  private executedCount = 0;

  constructor(commands: readonly EditorCommand[], label = 'Batch edit') {
    if (commands.length === 0) throw new Error('A batch command needs at least one command.');
    this.commands = [...commands];
    this.label = label;
  }

  execute(scene: SceneState): void {
    this.executedCount = 0;
    try {
      for (const command of this.commands) {
        command.execute(scene);
        this.executedCount += 1;
      }
    } catch (error) {
      for (let index = this.executedCount - 1; index >= 0; index -= 1) {
        const command = this.commands[index];
        if (command) command.undo(scene);
      }
      this.executedCount = 0;
      throw error;
    }
  }

  undo(scene: SceneState): void {
    for (let index = this.executedCount - 1; index >= 0; index -= 1) {
      const command = this.commands[index];
      if (command) command.undo(scene);
    }
    this.executedCount = 0;
  }
}
