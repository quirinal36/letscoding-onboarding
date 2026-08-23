import {
  IDENTITY_TRANSFORM,
  cloneTransform,
  type Bounds3,
  type ModuleCategory,
  type ModuleInstance,
  type ModuleKind,
  type ModuleParameters,
  type Transform3,
} from './types';
import { PASTEL_TOY_SHAPES, type PastelMaterialToken, type PastelShapeToken } from './tokens';

export interface NumberParameterRule {
  type: 'number';
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: 'm' | 'degrees';
  integer?: boolean;
}

export type ParameterRule = NumberParameterRule;

export type ParameterSchema = Record<string, ParameterRule>;

export interface ModulePlacementRules {
  requiresGround: boolean;
  supportsPlacement: boolean;
  collidable: boolean;
}

export interface ModuleDefinition {
  kind: ModuleKind;
  label: string;
  category: ModuleCategory;
  description: string;
  shapeToken: PastelShapeToken;
  materialToken: PastelMaterialToken;
  defaultParams: Readonly<ModuleParameters>;
  parameterSchema: Readonly<ParameterSchema>;
  placement: Readonly<ModulePlacementRules>;
  getLocalBounds(params: ModuleParameters): Bounds3;
}

export type ParameterIssueCode =
  | 'missing-parameter'
  | 'invalid-parameter-type'
  | 'non-finite-parameter'
  | 'parameter-too-small'
  | 'parameter-too-large'
  | 'parameter-not-integer'
  | 'unknown-parameter';

export interface ParameterValidationIssue {
  code: ParameterIssueCode;
  parameter: string;
  message: string;
  severity: 'error' | 'warning';
}

const numberRule = (
  label: string,
  min: number,
  max: number,
  step: number,
  unit: NumberParameterRule['unit'] = 'm',
): NumberParameterRule => ({ type: 'number', label, min, max, step, unit });

const bounds = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
): Bounds3 => ({
  min: { x: minX, y: minY, z: minZ },
  max: { x: maxX, y: maxY, z: maxZ },
});

const numeric = (params: ModuleParameters, key: string): number => params[key] as number;

const MODULE_DEFINITIONS: readonly ModuleDefinition[] = [
  {
    kind: 'ground',
    label: 'Ground Tile',
    category: 'terrain',
    description: 'A soft-edged grass tile that forms the park canvas.',
    shapeToken: PASTEL_TOY_SHAPES.ground,
    materialToken: 'grass-matte',
    defaultParams: { width: 12, depth: 12, thickness: 0.25, cornerRadius: 0.35 },
    parameterSchema: {
      width: numberRule('Width', 1, 50, 0.5),
      depth: numberRule('Depth', 1, 50, 0.5),
      thickness: numberRule('Thickness', 0.05, 2, 0.05),
      cornerRadius: numberRule('Corner radius', 0, 2, 0.05),
    },
    placement: { requiresGround: false, supportsPlacement: true, collidable: true },
    // The top surface is the module origin, making every other default module
    // naturally sit at y=0.
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'width') / 2,
        -numeric(params, 'thickness'),
        -numeric(params, 'depth') / 2,
        numeric(params, 'width') / 2,
        0,
        numeric(params, 'depth') / 2,
      ),
  },
  {
    kind: 'path',
    label: 'Path',
    category: 'terrain',
    description: 'A rounded, snap-friendly walking path segment.',
    shapeToken: PASTEL_TOY_SHAPES.path,
    materialToken: 'peach-rubber',
    defaultParams: { width: 2, length: 4, height: 0.08, cornerRadius: 0.3 },
    parameterSchema: {
      width: numberRule('Width', 0.5, 8, 0.25),
      length: numberRule('Length', 0.5, 20, 0.25),
      height: numberRule('Height', 0.02, 0.5, 0.01),
      cornerRadius: numberRule('Corner radius', 0, 2, 0.05),
    },
    placement: { requiresGround: true, supportsPlacement: true, collidable: true },
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'width') / 2,
        0,
        -numeric(params, 'length') / 2,
        numeric(params, 'width') / 2,
        numeric(params, 'height'),
        numeric(params, 'length') / 2,
      ),
  },
  {
    kind: 'platform',
    label: 'Platform',
    category: 'structure',
    description: 'A chunky elevated block for layered play spaces.',
    shapeToken: PASTEL_TOY_SHAPES.platform,
    materialToken: 'lavender-matte',
    defaultParams: { width: 4, depth: 4, height: 0.5, cornerRadius: 0.25 },
    parameterSchema: {
      width: numberRule('Width', 1, 16, 0.25),
      depth: numberRule('Depth', 1, 16, 0.25),
      height: numberRule('Height', 0.1, 4, 0.1),
      cornerRadius: numberRule('Corner radius', 0, 1.5, 0.05),
    },
    placement: { requiresGround: true, supportsPlacement: true, collidable: true },
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'width') / 2,
        0,
        -numeric(params, 'depth') / 2,
        numeric(params, 'width') / 2,
        numeric(params, 'height'),
        numeric(params, 'depth') / 2,
      ),
  },
  {
    kind: 'ramp',
    label: 'Ramp',
    category: 'structure',
    description: 'A gentle toy-like wedge that connects park levels.',
    shapeToken: PASTEL_TOY_SHAPES.ramp,
    materialToken: 'sky-matte',
    defaultParams: { width: 2, length: 4, rise: 1, thickness: 0.18 },
    parameterSchema: {
      width: numberRule('Width', 0.75, 8, 0.25),
      length: numberRule('Length', 1, 16, 0.25),
      rise: numberRule('Rise', 0.1, 5, 0.1),
      thickness: numberRule('Thickness', 0.05, 0.75, 0.05),
    },
    placement: { requiresGround: true, supportsPlacement: false, collidable: true },
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'width') / 2,
        0,
        -numeric(params, 'length') / 2,
        numeric(params, 'width') / 2,
        numeric(params, 'rise') + numeric(params, 'thickness'),
        numeric(params, 'length') / 2,
      ),
  },
  {
    kind: 'rail',
    label: 'Safety Rail',
    category: 'structure',
    description: 'A friendly bead-and-post safety rail.',
    shapeToken: PASTEL_TOY_SHAPES.rail,
    materialToken: 'cream-ceramic',
    defaultParams: { length: 3, height: 1, thickness: 0.12, postSpacing: 0.75 },
    parameterSchema: {
      length: numberRule('Length', 0.5, 12, 0.25),
      height: numberRule('Height', 0.4, 2, 0.1),
      thickness: numberRule('Thickness', 0.04, 0.4, 0.02),
      postSpacing: numberRule('Post spacing', 0.25, 2, 0.05),
    },
    placement: { requiresGround: true, supportsPlacement: false, collidable: true },
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'length') / 2,
        0,
        -numeric(params, 'thickness') / 2,
        numeric(params, 'length') / 2,
        numeric(params, 'height'),
        numeric(params, 'thickness') / 2,
      ),
  },
  {
    kind: 'plant',
    label: 'Bubble Tree',
    category: 'nature',
    description: 'A lollipop-canopy tree with a compact placement footprint.',
    shapeToken: PASTEL_TOY_SHAPES.plant,
    materialToken: 'mint-matte',
    defaultParams: { height: 2.2, canopyRadius: 0.7, trunkRadius: 0.12 },
    parameterSchema: {
      height: numberRule('Height', 0.4, 8, 0.1),
      canopyRadius: numberRule('Canopy radius', 0.15, 2.5, 0.05),
      trunkRadius: numberRule('Trunk radius', 0.04, 0.5, 0.02),
    },
    placement: { requiresGround: true, supportsPlacement: false, collidable: true },
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'canopyRadius'),
        0,
        -numeric(params, 'canopyRadius'),
        numeric(params, 'canopyRadius'),
        numeric(params, 'height'),
        numeric(params, 'canopyRadius'),
      ),
  },
  {
    kind: 'light',
    label: 'Candy Lamp',
    category: 'amenity',
    description: 'A small glowing park lamp with a rounded shade.',
    shapeToken: PASTEL_TOY_SHAPES.light,
    materialToken: 'lemon-glow',
    defaultParams: { height: 2.6, shadeRadius: 0.3, postRadius: 0.08, intensity: 1 },
    parameterSchema: {
      height: numberRule('Height', 0.6, 6, 0.1),
      shadeRadius: numberRule('Shade radius', 0.1, 1, 0.05),
      postRadius: numberRule('Post radius', 0.03, 0.3, 0.01),
      intensity: { type: 'number', label: 'Intensity', min: 0, max: 5, step: 0.1 },
    },
    placement: { requiresGround: true, supportsPlacement: false, collidable: true },
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'shadeRadius'),
        0,
        -numeric(params, 'shadeRadius'),
        numeric(params, 'shadeRadius'),
        numeric(params, 'height'),
        numeric(params, 'shadeRadius'),
      ),
  },
  {
    kind: 'bench',
    label: 'Toy Bench',
    category: 'amenity',
    description: 'A rounded two-tone seat for quiet park moments.',
    shapeToken: PASTEL_TOY_SHAPES.bench,
    materialToken: 'coral-rubber',
    defaultParams: { width: 1.8, depth: 0.65, seatHeight: 0.48, backHeight: 0.9 },
    parameterSchema: {
      width: numberRule('Width', 0.8, 4, 0.1),
      depth: numberRule('Depth', 0.35, 1.5, 0.05),
      seatHeight: numberRule('Seat height', 0.25, 0.8, 0.05),
      backHeight: numberRule('Back height', 0.4, 1.8, 0.05),
    },
    placement: { requiresGround: true, supportsPlacement: false, collidable: true },
    getLocalBounds: (params) =>
      bounds(
        -numeric(params, 'width') / 2,
        0,
        -numeric(params, 'depth') / 2,
        numeric(params, 'width') / 2,
        numeric(params, 'backHeight'),
        numeric(params, 'depth') / 2,
      ),
  },
] as const;

export const MODULE_CATALOG: Readonly<Record<ModuleKind, ModuleDefinition>> = Object.freeze(
  MODULE_DEFINITIONS.reduce<Record<ModuleKind, ModuleDefinition>>(
    (catalog, definition) => {
      catalog[definition.kind] = Object.freeze(definition);
      return catalog;
    },
    {} as Record<ModuleKind, ModuleDefinition>,
  ),
);

export const MODULE_KINDS = Object.freeze(
  MODULE_DEFINITIONS.map((definition) => definition.kind),
) as readonly ModuleKind[];

export function getModuleDefinition(kind: ModuleKind): ModuleDefinition {
  return MODULE_CATALOG[kind];
}

export function getDefaultParameters(kind: ModuleKind): ModuleParameters {
  return { ...getModuleDefinition(kind).defaultParams };
}

export function normalizeModuleParameters(
  kind: ModuleKind,
  params: Partial<ModuleParameters> = {},
): ModuleParameters {
  const normalized = getDefaultParameters(kind);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) normalized[key] = value;
  }
  return normalized;
}

export function validateModuleParameters(
  kind: ModuleKind,
  params: ModuleParameters,
): ParameterValidationIssue[] {
  const definition = getModuleDefinition(kind);
  const issues: ParameterValidationIssue[] = [];

  for (const [parameter, rule] of Object.entries(definition.parameterSchema)) {
    const value = params[parameter];
    if (value === undefined) {
      issues.push({
        code: 'missing-parameter',
        parameter,
        message: `${rule.label} is required.`,
        severity: 'error',
      });
      continue;
    }
    if (typeof value !== 'number') {
      issues.push({
        code: 'invalid-parameter-type',
        parameter,
        message: `${rule.label} must be a number.`,
        severity: 'error',
      });
      continue;
    }
    if (!Number.isFinite(value)) {
      issues.push({
        code: 'non-finite-parameter',
        parameter,
        message: `${rule.label} must be finite.`,
        severity: 'error',
      });
      continue;
    }
    if (value < rule.min) {
      issues.push({
        code: 'parameter-too-small',
        parameter,
        message: `${rule.label} must be at least ${rule.min}.`,
        severity: 'error',
      });
    }
    if (value > rule.max) {
      issues.push({
        code: 'parameter-too-large',
        parameter,
        message: `${rule.label} must be no more than ${rule.max}.`,
        severity: 'error',
      });
    }
    if (rule.integer && !Number.isInteger(value)) {
      issues.push({
        code: 'parameter-not-integer',
        parameter,
        message: `${rule.label} must be an integer.`,
        severity: 'error',
      });
    }
  }

  const addRelationshipIssue = (
    smallerParameter: string,
    largerParameter: string,
    smallerLabel: string,
    largerLabel: string,
  ): void => {
    const smaller = params[smallerParameter];
    const larger = params[largerParameter];
    if (
      typeof smaller === 'number' &&
      Number.isFinite(smaller) &&
      typeof larger === 'number' &&
      Number.isFinite(larger) &&
      smaller > larger
    ) {
      issues.push({
        code: 'parameter-too-large',
        parameter: smallerParameter,
        message: `${smallerLabel} must be no greater than ${largerLabel}.`,
        severity: 'error',
      });
    }
  };

  if (kind === 'plant') {
    addRelationshipIssue('trunkRadius', 'canopyRadius', 'Trunk radius', 'canopy radius');
  } else if (kind === 'light') {
    addRelationshipIssue('postRadius', 'shadeRadius', 'Post radius', 'shade radius');
  } else if (kind === 'bench') {
    addRelationshipIssue('seatHeight', 'backHeight', 'Seat height', 'back height');
  }

  for (const parameter of Object.keys(params)) {
    if (!(parameter in definition.parameterSchema)) {
      issues.push({
        code: 'unknown-parameter',
        parameter,
        message: `${parameter} is not used by ${definition.label}.`,
        severity: 'warning',
      });
    }
  }

  return issues;
}

export interface CreateModuleInput {
  id: string;
  kind: ModuleKind;
  name?: string;
  params?: Partial<ModuleParameters>;
  transform?: Partial<{
    position: Partial<Transform3['position']>;
    rotation: Partial<Transform3['rotation']>;
    scale: Partial<Transform3['scale']>;
  }>;
  parentId?: string;
  metadata?: ModuleInstance['metadata'];
}

export function createModuleInstance(input: CreateModuleInput): ModuleInstance {
  if (!input.id.trim()) throw new Error('Module id cannot be empty.');
  const definition = getModuleDefinition(input.kind);
  const base = cloneTransform(IDENTITY_TRANSFORM);
  const transform: Transform3 = {
    position: { ...base.position, ...input.transform?.position },
    rotation: { ...base.rotation, ...input.transform?.rotation },
    scale: { ...base.scale, ...input.transform?.scale },
  };

  const module: ModuleInstance = {
    id: input.id,
    kind: input.kind,
    name: input.name?.trim() || definition.label,
    params: normalizeModuleParameters(input.kind, input.params),
    transform,
  };
  if (input.parentId !== undefined) module.parentId = input.parentId;
  if (input.metadata) {
    module.metadata = { ...input.metadata };
    if (input.metadata.tags) module.metadata.tags = [...input.metadata.tags];
  }
  return module;
}
