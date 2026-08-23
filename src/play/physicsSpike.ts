import { asUUID, defaultAppearance, type SlopeEntity } from '../domain';
import { compileEntityCollider, sampleColliderSurface } from './levelColliders';
import {
  DEFAULT_CONTROLLER_CONFIG,
  FixedStepRunner,
  TEST_GROUND_PLANE_ENVIRONMENT,
  createPlayerState,
  settleOnWalkableSurface,
  stepController,
  type Aabb,
  type MovementInput,
  type PlayerState,
} from './physics';

export const GENERIC_ENGINE_BASELINE = Object.freeze({
  packageName: '@dimforge/rapier3d-compat',
  version: '0.20.0',
  license: 'Apache-2.0',
  packageTarballBytes: 3_316_431,
  packageUnpackedBytes: 10_170_768,
  wasmBytes: 2_021_200,
  installedAtRuntime: false,
  verificationCommand: 'npm pack @dimforge/rapier3d-compat@0.20.0 --dry-run --json',
  semantics: 'fixed-step capsule shape-cast, autostep and ground-snap analytic oracle',
});

export const PHYSICS_APPROACH_COMPARISON = Object.freeze([
  {
    criterion: 'license-and-supply-chain',
    genericEngine: 'Apache-2.0 package plus JavaScript/WASM artifact review',
    customKinematic: 'repository code; no new runtime package',
    decision: 'custom',
  },
  {
    criterion: 'shipping-size',
    genericEngine: 'candidate distribution includes a 2,021,200-byte raw WASM artifact',
    customKinematic: '0-byte third-party runtime increment',
    decision: 'custom',
  },
  {
    criterion: 'determinism',
    genericEngine: 'requires solver/config/platform controls in addition to a fixed step',
    customKinematic: 'fixed X/Z/Y order and one player state make the tested surface small',
    decision: 'custom',
  },
  {
    criterion: 'performance-scope',
    genericEngine: 'broad phase, contact solver and dynamic-body systems remain available',
    customKinematic: 'static indexed candidates and one controller are sufficient for MVP',
    decision: 'custom',
  },
  {
    criterion: 'debuggability',
    genericEngine: 'engine contact/query diagnostics require an adapter',
    customKinematic: 'collider, surface plane, contact and fixed-step state are direct data',
    decision: 'custom',
  },
] as const);

export type PhysicsSpikeScenario = 'slope-surface' | 'curved-obstacle' | 'long-frame-boundary';

export interface PhysicsSpikeEvidence {
  readonly scenario: PhysicsSpikeScenario;
  readonly customValue: number;
  readonly genericEngineBaseline: number;
  readonly absoluteError: number;
  readonly tolerance: number;
  readonly passed: boolean;
  readonly unit: 'm' | 'substeps';
}

const FIXED_STEP_SECONDS = 1 / 60;
const CONTACT_TOLERANCE_METERS = 0.0001;
const SURFACE_TOLERANCE_METERS = 0.02;

const forward: MovementInput = {
  forward: 1,
  right: 0,
  turn: 0,
  jump: false,
  sprint: false,
};

const right: MovementInput = { ...forward, forward: 0, right: 1 };

function result(
  scenario: PhysicsSpikeScenario,
  customValue: number,
  genericEngineBaseline: number,
  tolerance: number,
  unit: PhysicsSpikeEvidence['unit'],
): PhysicsSpikeEvidence {
  const absoluteError = Math.abs(customValue - genericEngineBaseline);
  return {
    scenario,
    customValue,
    genericEngineBaseline,
    absoluteError,
    tolerance,
    passed: absoluteError <= tolerance,
    unit,
  };
}

function slopeFixture(): SlopeEntity {
  return {
    id: asUUID('00000000-0000-4000-8000-000000000022'),
    type: 'slope',
    name: 'physics-spike-slope',
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    params: { width: 2, length: 4, rise: 1 },
    appearance: defaultAppearance('slope'),
    order: 0,
    visible: true,
    locked: false,
    collision: { enabled: true },
  };
}

function genericSlopeShapeCastHeight(z: number): number {
  const { length, rise } = slopeFixture().params;
  const angle = Math.atan2(rise, length);
  const halfThickness = 0.22 / 2;
  const projectedCenterOffset = halfThickness * Math.sin(angle);
  const localZ = z - projectedCenterOffset;
  return halfThickness * Math.cos(angle) + ((length / 2 - localZ) / length) * rise;
}

function slopeEvidence(): PhysicsSpikeEvidence {
  const collider = compileEntityCollider(slopeFixture());
  if (!collider) throw new Error('Physics spike slope fixture did not compile.');
  const startZ = 1.8;
  const startY = sampleColliderSurface(collider, 0, startZ);
  if (startY === null) throw new Error('Physics spike slope start is outside its surface.');
  let state = createPlayerState({ x: 0, y: startY, z: startZ });

  for (let step = 0; step < 45; step += 1) {
    const previousY = state.position.y;
    state = stepController(state, forward, [], FIXED_STEP_SECONDS);
    state = settleOnWalkableSurface(
      state,
      previousY,
      sampleColliderSurface(collider, state.position.x, state.position.z),
    );
  }

  return result(
    'slope-surface',
    state.position.y,
    genericSlopeShapeCastHeight(state.position.z),
    SURFACE_TOLERANCE_METERS,
    'm',
  );
}

function curvedObstacleEvidence(): PhysicsSpikeEvidence {
  const obstacleRadius = 0.5;
  const obstacle: Aabb = {
    id: 'round-tree-proxy',
    min: { x: -obstacleRadius, y: 0, z: -obstacleRadius },
    max: { x: obstacleRadius, y: 2, z: obstacleRadius },
    shape: { kind: 'vertical-cylinder', centerX: 0, centerZ: 0, radius: obstacleRadius },
  };
  const pathZ = 0.4;
  let state: PlayerState = createPlayerState({ x: -2, y: 0, z: pathZ });
  for (let step = 0; step < 90; step += 1) {
    state = stepController(
      state,
      right,
      [obstacle],
      FIXED_STEP_SECONDS,
      DEFAULT_CONTROLLER_CONFIG,
      TEST_GROUND_PLANE_ENVIRONMENT,
    );
  }

  const nearestPlayerEdgeZ = Math.max(0, pathZ - DEFAULT_CONTROLLER_CONFIG.radius);
  const shapeCastReachX = Math.sqrt(obstacleRadius ** 2 - nearestPlayerEdgeZ ** 2);
  const exactContactX = -shapeCastReachX - DEFAULT_CONTROLLER_CONFIG.radius;
  return result('curved-obstacle', state.position.x, exactContactX, CONTACT_TOLERANCE_METERS, 'm');
}

function longFrameEvidence(): PhysicsSpikeEvidence {
  const runner = new FixedStepRunner(FIXED_STEP_SECONDS, 5);
  let customSubsteps = 0;
  runner.run(10, () => {
    customSubsteps += 1;
  });
  return result('long-frame-boundary', customSubsteps, 5, 0, 'substeps');
}

/** Runs without DOM, WebGL, WASM, timers or random input. */
export function runPhysicsSpikeEvidence(): readonly PhysicsSpikeEvidence[] {
  return [slopeEvidence(), curvedObstacleEvidence(), longFrameEvidence()];
}
