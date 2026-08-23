import { getModuleDefinition, validateModuleParameters } from './catalog';
import {
  computeWorldBounds,
  containsBounds,
  intersectsBounds,
  overlapOnXZ,
  validateTransform,
} from './geometry';
import type { Bounds3, ModuleInstance, ModuleParameters, SceneState } from './types';

export type PlacementIssueCode =
  'invalid-dimensions' | 'invalid-transform' | 'out-of-bounds' | 'overlap' | 'unsupported-ground';

export interface PlacementIssue {
  code: PlacementIssueCode;
  message: string;
  relatedId?: string;
  parameter?: string;
}

export interface PlacementValidationResult {
  valid: boolean;
  bounds?: Bounds3;
  supportId?: string;
  issues: readonly PlacementIssue[];
}

export interface PlacementValidationOptions {
  bounds?: Bounds3;
  ignoreIds?: readonly string[];
  checkOverlap?: boolean;
  requireGround?: boolean;
  groundTolerance?: number;
  overlapTolerance?: number;
}

function number(params: ModuleParameters, key: string): number {
  return params[key] as number;
}

function validateDimensionRelationships(module: ModuleInstance): PlacementIssue[] {
  const params = module.params;
  const issues: PlacementIssue[] = [];
  const issue = (parameter: string, message: string): void => {
    issues.push({ code: 'invalid-dimensions', parameter, message });
  };

  if (module.kind === 'ground' || module.kind === 'platform') {
    if (
      number(params, 'cornerRadius') >
      Math.min(number(params, 'width'), number(params, 'depth')) / 2
    ) {
      issue('cornerRadius', 'Corner radius cannot exceed half of the shortest side.');
    }
  } else if (module.kind === 'path') {
    if (
      number(params, 'cornerRadius') >
      Math.min(number(params, 'width'), number(params, 'length')) / 2
    ) {
      issue('cornerRadius', 'Corner radius cannot exceed half of the shortest side.');
    }
  } else if (module.kind === 'rail') {
    if (number(params, 'postSpacing') > number(params, 'length')) {
      issue('postSpacing', 'Post spacing cannot exceed the rail length.');
    }
  } else if (module.kind === 'plant') {
    if (number(params, 'trunkRadius') >= number(params, 'canopyRadius')) {
      issue('trunkRadius', 'Trunk radius must be smaller than the canopy radius.');
    }
    if (number(params, 'canopyRadius') * 2 > number(params, 'height')) {
      issue('canopyRadius', 'The canopy diameter cannot exceed the total plant height.');
    }
  } else if (module.kind === 'light') {
    if (number(params, 'postRadius') >= number(params, 'shadeRadius')) {
      issue('postRadius', 'Post radius must be smaller than the shade radius.');
    }
  } else if (module.kind === 'bench') {
    if (number(params, 'backHeight') < number(params, 'seatHeight')) {
      issue('backHeight', 'Back height must be at least as high as the seat.');
    }
  }
  return issues;
}

function horizontalOverlapArea(a: Bounds3, b: Bounds3): number {
  const width = Math.max(0, Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x));
  const depth = Math.max(0, Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z));
  return width * depth;
}

function isSupportedBy(candidate: Bounds3, support: Bounds3, tolerance: number): boolean {
  if (Math.abs(candidate.min.y - support.max.y) > tolerance) return false;
  if (!overlapOnXZ(candidate, support)) return false;
  const candidateArea = Math.max(
    1e-9,
    (candidate.max.x - candidate.min.x) * (candidate.max.z - candidate.min.z),
  );
  return horizontalOverlapArea(candidate, support) / candidateArea >= 0.1;
}

export function validatePlacement(
  candidate: ModuleInstance,
  scene: SceneState,
  options: PlacementValidationOptions = {},
): PlacementValidationResult {
  const issues: PlacementIssue[] = [];
  const parameterIssues = validateModuleParameters(candidate.kind, candidate.params);
  for (const parameterIssue of parameterIssues) {
    if (parameterIssue.severity === 'warning') continue;
    issues.push({
      code: 'invalid-dimensions',
      parameter: parameterIssue.parameter,
      message: parameterIssue.message,
    });
  }
  issues.push(...validateDimensionRelationships(candidate));

  for (const transformIssue of validateTransform(candidate.transform)) {
    issues.push({ code: 'invalid-transform', message: transformIssue.message });
  }

  // Bounds computations are intentionally skipped for invalid numeric input.
  if (issues.length > 0) return { valid: false, issues };

  const candidateBounds = computeWorldBounds(candidate);
  const sceneBounds = options.bounds ?? scene.bounds;
  if (!containsBounds(sceneBounds, candidateBounds)) {
    issues.push({
      code: 'out-of-bounds',
      message: `${candidate.name} must stay inside the editable park boundary.`,
    });
  }

  const ignored = new Set([candidate.id, ...(options.ignoreIds ?? [])]);
  const existingModules = scene.order.flatMap((id) => {
    const existing = scene.modules[id];
    return ignored.has(id) || !existing ? [] : [existing];
  });

  const definition = getModuleDefinition(candidate.kind);
  let supportId: string | undefined;
  if ((options.requireGround ?? true) && definition.placement.requiresGround) {
    const tolerance = options.groundTolerance ?? 0.04;
    const support = existingModules.find((module) => {
      const supportDefinition = getModuleDefinition(module.kind);
      return (
        supportDefinition.placement.supportsPlacement &&
        isSupportedBy(candidateBounds, computeWorldBounds(module), tolerance)
      );
    });
    if (support) supportId = support.id;
    else {
      issues.push({
        code: 'unsupported-ground',
        message: `${candidate.name} needs at least 10% of its footprint on a ground, path, or platform surface.`,
      });
    }
  }

  if ((options.checkOverlap ?? true) && definition.placement.collidable) {
    const overlapTolerance = options.overlapTolerance ?? 1e-5;
    for (const existing of existingModules) {
      if (!getModuleDefinition(existing.kind).placement.collidable) continue;
      if (intersectsBounds(candidateBounds, computeWorldBounds(existing), overlapTolerance)) {
        issues.push({
          code: 'overlap',
          relatedId: existing.id,
          message: `${candidate.name} overlaps ${existing.name}.`,
        });
      }
    }
  }

  const result: PlacementValidationResult = {
    valid: issues.length === 0,
    bounds: candidateBounds,
    issues,
  };
  if (supportId !== undefined) result.supportId = supportId;
  return result;
}

export function canPlaceModule(
  candidate: ModuleInstance,
  scene: SceneState,
  options: PlacementValidationOptions = {},
): boolean {
  return validatePlacement(candidate, scene, options).valid;
}

export interface SceneValidationIssue extends PlacementIssue {
  moduleId: string;
}

export function validateScene(
  scene: SceneState,
  options: PlacementValidationOptions = {},
): SceneValidationIssue[] {
  return scene.order.flatMap((id) => {
    const module = scene.modules[id];
    if (!module) return [];
    return validatePlacement(module, scene, options).issues.map((issue) => ({
      ...issue,
      moduleId: id,
    }));
  });
}
