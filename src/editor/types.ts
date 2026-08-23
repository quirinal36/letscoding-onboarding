export type ModuleKind =
  'ground' | 'path' | 'platform' | 'ramp' | 'rail' | 'plant' | 'light' | 'bench';

export type ModuleCategory = 'terrain' | 'structure' | 'nature' | 'amenity';

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/** Euler rotation in degrees. */
export interface Euler3 {
  x: number;
  y: number;
  z: number;
}

export interface Transform3 {
  position: Vector3;
  rotation: Euler3;
  scale: Vector3;
}

export interface Bounds3 {
  min: Vector3;
  max: Vector3;
}

export type ModuleParameters = Record<string, number | string | boolean>;

export interface ModuleMetadata {
  locked?: boolean;
  hidden?: boolean;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface ModuleInstance<K extends ModuleKind = ModuleKind> {
  id: string;
  kind: K;
  name: string;
  transform: Transform3;
  params: ModuleParameters;
  parentId?: string;
  metadata?: ModuleMetadata;
}

export interface SceneState {
  modules: Record<string, ModuleInstance>;
  /** Rendering and scene-tree order, from back to front. */
  order: string[];
  bounds: Bounds3;
}

export const IDENTITY_TRANSFORM: Readonly<Transform3> = Object.freeze({
  position: Object.freeze({ x: 0, y: 0, z: 0 }),
  rotation: Object.freeze({ x: 0, y: 0, z: 0 }),
  scale: Object.freeze({ x: 1, y: 1, z: 1 }),
});

export const DEFAULT_SCENE_BOUNDS: Readonly<Bounds3> = Object.freeze({
  min: Object.freeze({ x: -50, y: -10, z: -50 }),
  max: Object.freeze({ x: 50, y: 50, z: 50 }),
});

export function cloneVector3(value: Vector3): Vector3 {
  return { x: value.x, y: value.y, z: value.z };
}

export function cloneTransform(value: Transform3): Transform3 {
  return {
    position: cloneVector3(value.position),
    rotation: cloneVector3(value.rotation),
    scale: cloneVector3(value.scale),
  };
}

export function cloneBounds(value: Bounds3): Bounds3 {
  return { min: cloneVector3(value.min), max: cloneVector3(value.max) };
}

export function cloneModule<T extends ModuleInstance>(value: T): T {
  return {
    ...value,
    transform: cloneTransform(value.transform),
    params: { ...value.params },
    metadata: value.metadata
      ? {
          ...value.metadata,
          tags: value.metadata.tags ? [...value.metadata.tags] : undefined,
        }
      : undefined,
  };
}

export function createSceneState(
  input: Partial<Pick<SceneState, 'modules' | 'order' | 'bounds'>> = {},
): SceneState {
  const modules: Record<string, ModuleInstance> = {};
  for (const [id, module] of Object.entries(input.modules ?? {})) {
    modules[id] = cloneModule(module);
  }

  const requestedOrder = input.order ?? Object.keys(modules);
  const seen = new Set<string>();
  const order = requestedOrder.filter((id) => {
    if (!modules[id] || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  for (const id of Object.keys(modules)) {
    if (!seen.has(id)) order.push(id);
  }

  return {
    modules,
    order,
    bounds: cloneBounds(input.bounds ?? DEFAULT_SCENE_BOUNDS),
  };
}
