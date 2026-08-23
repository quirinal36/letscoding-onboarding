import type { LevelDocument, ParkEntity, Transform } from '../domain';
import {
  createSceneState,
  snapTransform,
  validatePlacement,
  type ModuleInstance,
  type ModuleKind,
  type ModuleParameters,
  type PlacementIssue,
  type SnapGuide,
} from '../editor';

export interface ParkPlacementOptions {
  readonly snapEnabled: boolean;
  readonly gridSize: number;
  readonly objectSnapEnabled: boolean;
  readonly objectSnapDistance?: number;
  readonly ignoreIds?: readonly string[];
}

export interface ParkPlacementResolution {
  readonly transform: Transform;
  readonly valid: boolean;
  readonly issues: readonly PlacementIssue[];
  readonly guides: readonly SnapGuide[];
}

const moduleKind = (entity: ParkEntity): ModuleKind => {
  if (entity.type === 'slope') return 'ramp';
  if (entity.type === 'railing') return 'rail';
  if (entity.type === 'seating' || entity.type === 'decoration') return 'bench';
  return entity.type;
};

function moduleParams(entity: ParkEntity): ModuleParameters {
  switch (entity.type) {
    case 'ground':
      return {
        width: entity.params.width,
        depth: entity.params.depth,
        thickness: entity.params.height,
        cornerRadius: entity.params.cornerRadius,
      };
    case 'path':
      return {
        width: entity.params.width,
        length: entity.params.length,
        height: entity.params.thickness,
        cornerRadius: entity.params.cornerRadius,
      };
    case 'platform':
      return { ...entity.params };
    case 'slope':
      return { ...entity.params, thickness: 0.18 };
    case 'railing':
      return { ...entity.params, thickness: 0.12 };
    case 'plant': {
      const scale = entity.params.canopyScale;
      return { height: 2.2 * scale, canopyRadius: 0.7 * scale, trunkRadius: 0.12 * scale };
    }
    case 'light':
      return {
        height: entity.params.style === 'bollard' ? 0.8 : 2.6,
        shadeRadius: entity.params.style === 'bollard' ? 0.18 : 0.3,
        postRadius: 0.08,
        intensity: entity.params.intensity,
      };
    case 'seating': {
      const width =
        entity.params.style === 'stool' ? 0.7 : Math.max(1.4, entity.params.seats * 0.55);
      return { width, depth: 0.65, seatHeight: 0.48, backHeight: 0.9 };
    }
    case 'decoration':
      return { width: 1.2, depth: 0.8, seatHeight: 0.5, backHeight: 1.1 };
  }
}

function toModule(entity: ParkEntity, transform = entity.transform): ModuleInstance {
  const position =
    entity.type === 'ground'
      ? {
          ...transform.position,
          y: transform.position.y + entity.params.height * transform.scale.y,
        }
      : { ...transform.position };
  return {
    id: entity.id,
    kind: moduleKind(entity),
    name: entity.name,
    transform: {
      position,
      rotation: { ...transform.rotation },
      scale: { ...transform.scale },
    },
    params: moduleParams(entity),
    ...(entity.parentId ? { parentId: entity.parentId } : {}),
    metadata: { locked: entity.locked, hidden: !entity.visible },
  };
}

function fromModuleTransform(
  entity: ParkEntity,
  transform: ModuleInstance['transform'],
): Transform {
  return {
    position: {
      ...transform.position,
      ...(entity.type === 'ground'
        ? { y: transform.position.y - entity.params.height * transform.scale.y }
        : {}),
    },
    rotation: { ...transform.rotation },
    scale: { ...transform.scale },
  };
}

export function resolveParkEntityPlacement(
  entity: ParkEntity,
  candidateTransform: Transform,
  document: Pick<LevelDocument, 'entities'>,
  options: ParkPlacementOptions,
): ParkPlacementResolution {
  const modules = Object.fromEntries(
    document.entities.filter((item) => item.visible).map((item) => [item.id, toModule(item)]),
  );
  const scene = createSceneState({ modules, order: document.entities.map((item) => item.id) });
  const candidate = toModule(entity, candidateTransform);
  const snapped = snapTransform(candidate, scene, {
    grid: {
      enabled: options.snapEnabled,
      size: options.gridSize,
      axes: { x: true, y: false, z: true },
    },
    angle: {
      enabled: options.snapEnabled,
      increment: 15,
      axes: { x: true, y: true, z: true },
    },
    object: {
      enabled: options.snapEnabled && options.objectSnapEnabled,
      distance: options.objectSnapDistance ?? Math.min(0.25, options.gridSize / 2),
      axes: { x: true, y: true, z: true },
      ...(options.ignoreIds ? { ignoreIds: options.ignoreIds } : {}),
    },
  });
  const resolvedCandidate: ModuleInstance = { ...candidate, transform: snapped.transform };
  const validation = validatePlacement(resolvedCandidate, scene, {
    bounds: { min: { x: -50, y: -5, z: -50 }, max: { x: 50, y: 50, z: 50 } },
    groundTolerance: 0.08,
    overlapTolerance: 0.015,
    ...(options.ignoreIds ? { ignoreIds: options.ignoreIds } : {}),
  });
  return {
    transform: fromModuleTransform(entity, snapped.transform),
    valid: validation.valid,
    issues: validation.issues,
    guides: snapped.guides,
  };
}

export const placementIssueMessage = (issue: PlacementIssue | undefined): string => {
  if (!issue) return '이 위치에는 모듈을 놓을 수 없습니다.';
  switch (issue.code) {
    case 'invalid-dimensions':
      return '모듈 치수가 허용 범위를 벗어났습니다.';
    case 'invalid-transform':
      return '위치·회전·크기 값이 올바르지 않습니다.';
    case 'out-of-bounds':
      return '모듈을 공원 편집 경계 안에 놓아 주세요.';
    case 'overlap':
      return '다른 모듈과 겹칩니다.';
    case 'unsupported-ground':
      return '지면·길·플랫폼 위에 모듈을 놓아 주세요.';
  }
};
