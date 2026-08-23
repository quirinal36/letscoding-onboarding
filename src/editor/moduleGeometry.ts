import { validateModuleParameters } from './catalog';
import type { ParameterValidationIssue } from './catalog';
import type { Bounds3, ModuleKind, ModuleParameters, Vector3 } from './types';

const GEOMETRY_EPSILON = 1e-6;

/**
 * Renderer-neutral, indexed triangle mesh produced by a catalog module.
 *
 * Positions and normals contain three scalars per vertex, UVs contain two,
 * and indices are counter-clockwise when viewed from the front of a face.
 * Keeping this contract independent of Three lets persistence/editor tests
 * verify generated geometry without creating a WebGL context.
 */
export interface ModuleGeometry {
  readonly positions: readonly number[];
  readonly normals: readonly number[];
  readonly uvs: readonly number[];
  readonly indices: readonly number[];
  readonly bounds: Bounds3;
}

export interface ModuleSelectionProxy {
  readonly center: Vector3;
  readonly size: Vector3;
  readonly bounds: Bounds3;
}

export interface ModuleGeometryContract {
  readonly kind: ModuleKind;
  readonly geometry: ModuleGeometry;
  readonly selectionProxy: ModuleSelectionProxy;
}

export type ModuleGeometryBuildResult =
  | { readonly ok: true; readonly value: ModuleGeometryContract }
  | { readonly ok: false; readonly issues: readonly ParameterValidationIssue[] };

export type GeometryValidationIssueCode =
  | 'invalid-attribute-length'
  | 'non-finite-position'
  | 'non-finite-normal'
  | 'invalid-normal-length'
  | 'non-finite-uv'
  | 'uv-out-of-range'
  | 'invalid-index'
  | 'degenerate-triangle'
  | 'inconsistent-winding'
  | 'invalid-bounds'
  | 'bounds-mismatch';

export interface GeometryValidationIssue {
  readonly code: GeometryValidationIssueCode;
  readonly message: string;
  readonly offset?: number;
}

interface MutableGeometry {
  positions: number[];
  normals: number[];
  uvs: number[];
  indices: number[];
}

const vector = (x: number, y: number, z: number): Vector3 => ({ x, y, z });

const subtract = (a: Vector3, b: Vector3): Vector3 => vector(a.x - b.x, a.y - b.y, a.z - b.z);

const cross = (a: Vector3, b: Vector3): Vector3 =>
  vector(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);

const dot = (a: Vector3, b: Vector3): number => a.x * b.x + a.y * b.y + a.z * b.z;

const length = (value: Vector3): number => Math.hypot(value.x, value.y, value.z);

const normalize = (value: Vector3): Vector3 => {
  const magnitude = length(value);
  return magnitude > GEOMETRY_EPSILON
    ? vector(value.x / magnitude, value.y / magnitude, value.z / magnitude)
    : vector(0, 0, 0);
};

const cloneBounds = (value: Bounds3): Bounds3 => ({
  min: { ...value.min },
  max: { ...value.max },
});

function appendFace(
  geometry: MutableGeometry,
  vertices: readonly Vector3[],
  expectedOutside: Vector3,
): void {
  if (vertices.length < 3) return;

  const ordered = [...vertices];
  const firstNormal = cross(subtract(ordered[1]!, ordered[0]!), subtract(ordered[2]!, ordered[0]!));
  if (dot(firstNormal, expectedOutside) < 0) ordered.reverse();

  const normal = normalize(
    cross(subtract(ordered[1]!, ordered[0]!), subtract(ordered[2]!, ordered[0]!)),
  );
  const baseIndex = geometry.positions.length / 3;
  const uvs =
    ordered.length === 3
      ? ([
          [0, 0],
          [1, 0],
          [1, 1],
        ] as const)
      : ([
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ] as const);

  ordered.forEach((position, index) => {
    geometry.positions.push(position.x, position.y, position.z);
    geometry.normals.push(normal.x, normal.y, normal.z);
    const uv = uvs[index] ?? uvs.at(-1)!;
    geometry.uvs.push(uv[0], uv[1]);
  });

  for (let index = 1; index < ordered.length - 1; index += 1) {
    geometry.indices.push(baseIndex, baseIndex + index, baseIndex + index + 1);
  }
}

function appendBox(geometry: MutableGeometry, bounds: Bounds3): void {
  const { min, max } = bounds;

  appendFace(
    geometry,
    [
      vector(max.x, min.y, max.z),
      vector(max.x, min.y, min.z),
      vector(max.x, max.y, min.z),
      vector(max.x, max.y, max.z),
    ],
    vector(1, 0, 0),
  );
  appendFace(
    geometry,
    [
      vector(min.x, min.y, min.z),
      vector(min.x, min.y, max.z),
      vector(min.x, max.y, max.z),
      vector(min.x, max.y, min.z),
    ],
    vector(-1, 0, 0),
  );
  appendFace(
    geometry,
    [
      vector(min.x, max.y, max.z),
      vector(max.x, max.y, max.z),
      vector(max.x, max.y, min.z),
      vector(min.x, max.y, min.z),
    ],
    vector(0, 1, 0),
  );
  appendFace(
    geometry,
    [
      vector(min.x, min.y, min.z),
      vector(max.x, min.y, min.z),
      vector(max.x, min.y, max.z),
      vector(min.x, min.y, max.z),
    ],
    vector(0, -1, 0),
  );
  appendFace(
    geometry,
    [
      vector(min.x, min.y, max.z),
      vector(max.x, min.y, max.z),
      vector(max.x, max.y, max.z),
      vector(min.x, max.y, max.z),
    ],
    vector(0, 0, 1),
  );
  appendFace(
    geometry,
    [
      vector(max.x, min.y, min.z),
      vector(min.x, min.y, min.z),
      vector(min.x, max.y, min.z),
      vector(max.x, max.y, min.z),
    ],
    vector(0, 0, -1),
  );
}

function appendRamp(
  geometry: MutableGeometry,
  width: number,
  lengthValue: number,
  rise: number,
  thickness: number,
): void {
  const x = width / 2;
  const z = lengthValue / 2;
  const top = rise + thickness;
  const vertices = [
    vector(-x, 0, -z),
    vector(x, 0, -z),
    vector(-x, 0, z),
    vector(x, 0, z),
    vector(-x, top, z),
    vector(x, top, z),
  ] as const;

  appendFace(geometry, [vertices[0], vertices[2], vertices[4]], vector(-1, 0, 0));
  appendFace(geometry, [vertices[1], vertices[5], vertices[3]], vector(1, 0, 0));
  appendFace(geometry, [vertices[0], vertices[1], vertices[3], vertices[2]], vector(0, -1, 0));
  appendFace(geometry, [vertices[2], vertices[3], vertices[5], vertices[4]], vector(0, 0, 1));
  appendFace(
    geometry,
    [vertices[0], vertices[4], vertices[5], vertices[1]],
    vector(0, lengthValue, -top),
  );
}

const boxBounds = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
): Bounds3 => ({ min: vector(minX, minY, minZ), max: vector(maxX, maxY, maxZ) });

const numeric = (params: ModuleParameters, key: string): number => params[key] as number;

function appendModuleParts(
  geometry: MutableGeometry,
  kind: ModuleKind,
  params: ModuleParameters,
): void {
  switch (kind) {
    case 'ground': {
      const width = numeric(params, 'width');
      const depth = numeric(params, 'depth');
      const thickness = numeric(params, 'thickness');
      appendBox(geometry, boxBounds(-width / 2, -thickness, -depth / 2, width / 2, 0, depth / 2));
      break;
    }
    case 'path': {
      const width = numeric(params, 'width');
      const lengthValue = numeric(params, 'length');
      const height = numeric(params, 'height');
      appendBox(
        geometry,
        boxBounds(-width / 2, 0, -lengthValue / 2, width / 2, height, lengthValue / 2),
      );
      break;
    }
    case 'platform': {
      const width = numeric(params, 'width');
      const depth = numeric(params, 'depth');
      const height = numeric(params, 'height');
      appendBox(geometry, boxBounds(-width / 2, 0, -depth / 2, width / 2, height, depth / 2));
      break;
    }
    case 'ramp':
      appendRamp(
        geometry,
        numeric(params, 'width'),
        numeric(params, 'length'),
        numeric(params, 'rise'),
        numeric(params, 'thickness'),
      );
      break;
    case 'rail': {
      const totalLength = numeric(params, 'length');
      const height = numeric(params, 'height');
      const thickness = numeric(params, 'thickness');
      const spacing = numeric(params, 'postSpacing');
      const posts = Math.max(2, Math.ceil(totalLength / spacing) + 1);
      const travel = Math.max(0, totalLength - thickness);
      for (let index = 0; index < posts; index += 1) {
        const centerX = -travel / 2 + (index / (posts - 1)) * travel;
        appendBox(
          geometry,
          boxBounds(
            centerX - thickness / 2,
            0,
            -thickness / 2,
            centerX + thickness / 2,
            height,
            thickness / 2,
          ),
        );
      }
      for (const centerY of [height * 0.58, height - thickness / 2]) {
        appendBox(
          geometry,
          boxBounds(
            -totalLength / 2,
            centerY - thickness / 2,
            -thickness / 2,
            totalLength / 2,
            centerY + thickness / 2,
            thickness / 2,
          ),
        );
      }
      break;
    }
    case 'plant': {
      const height = numeric(params, 'height');
      const canopyRadius = numeric(params, 'canopyRadius');
      const trunkRadius = numeric(params, 'trunkRadius');
      const canopyBottom = Math.max(0, height - canopyRadius * 2);
      const trunkTop = Math.min(height, Math.max(trunkRadius * 2, height - canopyRadius));
      appendBox(
        geometry,
        boxBounds(-trunkRadius, 0, -trunkRadius, trunkRadius, trunkTop, trunkRadius),
      );
      appendBox(
        geometry,
        boxBounds(-canopyRadius, canopyBottom, -canopyRadius, canopyRadius, height, canopyRadius),
      );
      break;
    }
    case 'light': {
      const height = numeric(params, 'height');
      const shadeRadius = numeric(params, 'shadeRadius');
      const postRadius = numeric(params, 'postRadius');
      const shadeHeight = Math.min(height, Math.max(shadeRadius * 2, postRadius * 2));
      const shadeBottom = height - shadeHeight;
      if (shadeBottom > GEOMETRY_EPSILON) {
        appendBox(
          geometry,
          boxBounds(-postRadius, 0, -postRadius, postRadius, shadeBottom, postRadius),
        );
      }
      appendBox(
        geometry,
        boxBounds(-shadeRadius, shadeBottom, -shadeRadius, shadeRadius, height, shadeRadius),
      );
      break;
    }
    case 'bench': {
      const width = numeric(params, 'width');
      const depth = numeric(params, 'depth');
      const seatHeight = numeric(params, 'seatHeight');
      const backHeight = numeric(params, 'backHeight');
      const boardThickness = Math.min(0.16, seatHeight * 0.35);
      const legWidth = Math.min(0.14, width * 0.12);
      appendBox(
        geometry,
        boxBounds(
          -width / 2,
          seatHeight - boardThickness,
          -depth / 2,
          width / 2,
          seatHeight,
          depth / 2,
        ),
      );
      appendBox(
        geometry,
        boxBounds(
          -width / 2,
          seatHeight,
          depth / 2 - boardThickness,
          width / 2,
          backHeight,
          depth / 2,
        ),
      );
      for (const centerX of [-width * 0.35, width * 0.35]) {
        appendBox(
          geometry,
          boxBounds(
            centerX - legWidth / 2,
            0,
            -depth / 2,
            centerX + legWidth / 2,
            seatHeight - boardThickness,
            depth / 2,
          ),
        );
      }
      break;
    }
  }
}

export function computeGeometryBounds(positions: readonly number[]): Bounds3 | null {
  if (positions.length === 0 || positions.length % 3 !== 0) return null;
  const min = vector(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  const max = vector(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);

  for (let offset = 0; offset < positions.length; offset += 3) {
    const x = positions[offset]!;
    const y = positions[offset + 1]!;
    const z = positions[offset + 2]!;
    if (![x, y, z].every(Number.isFinite)) return null;
    min.x = Math.min(min.x, x);
    min.y = Math.min(min.y, y);
    min.z = Math.min(min.z, z);
    max.x = Math.max(max.x, x);
    max.y = Math.max(max.y, y);
    max.z = Math.max(max.z, z);
  }
  return { min, max };
}

function createSelectionProxy(bounds: Bounds3): ModuleSelectionProxy {
  return {
    bounds: cloneBounds(bounds),
    center: vector(
      (bounds.min.x + bounds.max.x) / 2,
      (bounds.min.y + bounds.max.y) / 2,
      (bounds.min.z + bounds.max.z) / 2,
    ),
    size: vector(
      bounds.max.x - bounds.min.x,
      bounds.max.y - bounds.min.y,
      bounds.max.z - bounds.min.z,
    ),
  };
}

/**
 * Builds a catalog module only after its parameters pass validation. Invalid
 * dimensions return the catalog's explicit issues and never reach arithmetic
 * that could emit NaN/Infinity vertex data.
 */
export function createModuleGeometry(
  kind: ModuleKind,
  params: ModuleParameters,
): ModuleGeometryBuildResult {
  const issues = validateModuleParameters(kind, params);
  const errors = issues.filter((issue) => issue.severity === 'error');
  if (errors.length > 0) return { ok: false, issues };

  const mutable: MutableGeometry = { positions: [], normals: [], uvs: [], indices: [] };
  appendModuleParts(mutable, kind, params);
  const bounds = computeGeometryBounds(mutable.positions);
  if (!bounds) {
    return {
      ok: false,
      issues: [
        {
          code: 'non-finite-parameter',
          parameter: '$geometry',
          message: `${kind} geometry did not produce finite bounds.`,
          severity: 'error',
        },
      ],
    };
  }

  const geometry: ModuleGeometry = {
    positions: mutable.positions,
    normals: mutable.normals,
    uvs: mutable.uvs,
    indices: mutable.indices,
    bounds,
  };
  return {
    ok: true,
    value: { kind, geometry, selectionProxy: createSelectionProxy(bounds) },
  };
}

const approximatelyEqual = (left: number, right: number): boolean =>
  Math.abs(left - right) <= GEOMETRY_EPSILON;

export function validateModuleGeometry(geometry: ModuleGeometry): GeometryValidationIssue[] {
  const issues: GeometryValidationIssue[] = [];
  const vertexCount = geometry.positions.length / 3;

  if (geometry.positions.length === 0 || geometry.positions.length % 3 !== 0) {
    issues.push({
      code: 'invalid-attribute-length',
      message: 'Positions must contain XYZ triples.',
    });
  }
  if (geometry.normals.length !== geometry.positions.length) {
    issues.push({
      code: 'invalid-attribute-length',
      message: 'Every vertex must have one XYZ normal.',
    });
  }
  if (geometry.uvs.length !== vertexCount * 2) {
    issues.push({
      code: 'invalid-attribute-length',
      message: 'Every vertex must have one UV pair.',
    });
  }
  if (geometry.indices.length === 0 || geometry.indices.length % 3 !== 0) {
    issues.push({
      code: 'invalid-attribute-length',
      message: 'Indices must contain triangle triples.',
    });
  }

  geometry.positions.forEach((value, offset) => {
    if (!Number.isFinite(value)) {
      issues.push({ code: 'non-finite-position', message: 'Position is not finite.', offset });
    }
  });

  for (let offset = 0; offset + 2 < geometry.normals.length; offset += 3) {
    const normal = vector(
      geometry.normals[offset]!,
      geometry.normals[offset + 1]!,
      geometry.normals[offset + 2]!,
    );
    if (![normal.x, normal.y, normal.z].every(Number.isFinite)) {
      issues.push({ code: 'non-finite-normal', message: 'Normal is not finite.', offset });
    } else if (!approximatelyEqual(length(normal), 1)) {
      issues.push({
        code: 'invalid-normal-length',
        message: 'Normal must be unit length.',
        offset,
      });
    }
  }

  geometry.uvs.forEach((value, offset) => {
    if (!Number.isFinite(value)) {
      issues.push({ code: 'non-finite-uv', message: 'UV is not finite.', offset });
    } else if (value < -GEOMETRY_EPSILON || value > 1 + GEOMETRY_EPSILON) {
      issues.push({
        code: 'uv-out-of-range',
        message: 'UV must be in the normalized 0..1 range.',
        offset,
      });
    }
  });

  for (let offset = 0; offset + 2 < geometry.indices.length; offset += 3) {
    const triangle = [
      geometry.indices[offset]!,
      geometry.indices[offset + 1]!,
      geometry.indices[offset + 2]!,
    ];
    if (
      triangle.some(
        (index) => !Number.isInteger(index) || index < 0 || index >= Math.floor(vertexCount),
      )
    ) {
      issues.push({
        code: 'invalid-index',
        message: 'Triangle references an invalid vertex.',
        offset,
      });
      continue;
    }

    const [aIndex, bIndex, cIndex] = triangle;
    const positionAt = (index: number): Vector3 =>
      vector(
        geometry.positions[index * 3]!,
        geometry.positions[index * 3 + 1]!,
        geometry.positions[index * 3 + 2]!,
      );
    const normalAt = (index: number): Vector3 =>
      vector(
        geometry.normals[index * 3]!,
        geometry.normals[index * 3 + 1]!,
        geometry.normals[index * 3 + 2]!,
      );
    const a = positionAt(aIndex!);
    const b = positionAt(bIndex!);
    const c = positionAt(cIndex!);
    const faceNormal = cross(subtract(b, a), subtract(c, a));
    if (length(faceNormal) <= GEOMETRY_EPSILON) {
      issues.push({
        code: 'degenerate-triangle',
        message: 'Triangle area must be positive.',
        offset,
      });
      continue;
    }
    const averageNormal = normalize(
      vector(
        normalAt(aIndex!).x + normalAt(bIndex!).x + normalAt(cIndex!).x,
        normalAt(aIndex!).y + normalAt(bIndex!).y + normalAt(cIndex!).y,
        normalAt(aIndex!).z + normalAt(bIndex!).z + normalAt(cIndex!).z,
      ),
    );
    if (dot(normalize(faceNormal), averageNormal) < 1 - GEOMETRY_EPSILON) {
      issues.push({
        code: 'inconsistent-winding',
        message: 'Triangle winding points away from its vertex normals.',
        offset,
      });
    }
  }

  const computedBounds = computeGeometryBounds(geometry.positions);
  if (!computedBounds) {
    issues.push({ code: 'invalid-bounds', message: 'Geometry cannot produce finite bounds.' });
  } else {
    for (const axis of ['x', 'y', 'z'] as const) {
      if (
        !Number.isFinite(geometry.bounds.min[axis]) ||
        !Number.isFinite(geometry.bounds.max[axis]) ||
        geometry.bounds.min[axis] >= geometry.bounds.max[axis]
      ) {
        issues.push({ code: 'invalid-bounds', message: `Bounds are invalid on ${axis}.` });
      } else if (
        !approximatelyEqual(computedBounds.min[axis], geometry.bounds.min[axis]) ||
        !approximatelyEqual(computedBounds.max[axis], geometry.bounds.max[axis])
      ) {
        issues.push({
          code: 'bounds-mismatch',
          message: `Bounds do not enclose geometry on ${axis}.`,
        });
      }
    }
  }

  return issues;
}
