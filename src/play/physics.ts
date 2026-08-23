export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Aabb {
  id: string;
  min: Vec3;
  max: Vec3;
  walkable?: boolean;
  /**
   * Optional narrow-phase proxy. The AABB remains the broad-phase envelope,
   * while a vertical cylinder avoids square invisible corners around round
   * props such as tree trunks.
   */
  shape?:
    | { readonly kind: 'box' }
    | {
        readonly kind: 'vertical-cylinder';
        readonly centerX: number;
        readonly centerZ: number;
        readonly radius: number;
      };
}

export interface MovementInput {
  forward: number;
  right: number;
  turn: number;
  jump: boolean;
  sprint: boolean;
}

export interface PlayerState {
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  grounded: boolean;
  idleSeconds: number;
  blockedSeconds: number;
}

export interface ControllerConfig {
  acceleration: number;
  deceleration: number;
  maxSpeed: number;
  sprintMultiplier: number;
  turnSpeed: number;
  jumpVelocity: number;
  gravity: number;
  radius: number;
  height: number;
}

export const DEFAULT_CONTROLLER_CONFIG: ControllerConfig = {
  acceleration: 18,
  deceleration: 24,
  maxSpeed: 4.8,
  sprintMultiplier: 1.35,
  turnSpeed: 2.6,
  jumpVelocity: 6.4,
  gravity: 18,
  radius: 0.32,
  height: 1.4,
};

export const CONTROLLER_COLLISION_EPSILON_METERS = 0.0001;

export interface ControllerEnvironment {
  /** `null` means that only compiled level surfaces can ground the player. */
  readonly implicitFloorY: number | null;
}

export const LEVEL_SURFACE_ENVIRONMENT: ControllerEnvironment = { implicitFloorY: null };
export const TEST_GROUND_PLANE_ENVIRONMENT: ControllerEnvironment = { implicitFloorY: 0 };

const approach = (value: number, target: number, delta: number): number => {
  if (value < target) return Math.min(value + delta, target);
  if (value > target) return Math.max(value - delta, target);
  return value;
};

const playerBounds = (position: Vec3, config: ControllerConfig): Aabb => ({
  id: 'player',
  min: { x: position.x - config.radius, y: position.y, z: position.z - config.radius },
  max: {
    x: position.x + config.radius,
    y: position.y + config.height,
    z: position.z + config.radius,
  },
});

const rangesOverlap = (minimumA: number, maximumA: number, minimumB: number, maximumB: number) =>
  minimumA < maximumB && maximumA > minimumB;

/** Renderer-neutral broad + narrow phase used by both runtime and spike tests. */
export function intersectsCollider(a: Readonly<Aabb>, b: Readonly<Aabb>): boolean {
  if (
    !rangesOverlap(a.min.x, a.max.x, b.min.x, b.max.x) ||
    !rangesOverlap(a.min.y, a.max.y, b.min.y, b.max.y) ||
    !rangesOverlap(a.min.z, a.max.z, b.min.z, b.max.z)
  ) {
    return false;
  }

  if (b.shape?.kind !== 'vertical-cylinder') return true;

  const closestX = Math.min(Math.max(b.shape.centerX, a.min.x), a.max.x);
  const closestZ = Math.min(Math.max(b.shape.centerZ, a.min.z), a.max.z);
  return Math.hypot(closestX - b.shape.centerX, closestZ - b.shape.centerZ) < b.shape.radius;
}

function resolveAxis(
  position: Vec3,
  previous: Vec3,
  velocity: Vec3,
  axis: keyof Vec3,
  colliders: readonly Aabb[],
  config: ControllerConfig,
): { position: Vec3; velocity: Vec3; grounded: boolean } {
  const nextPosition = { ...position };
  const nextVelocity = { ...velocity };
  let grounded = false;

  for (const collider of colliders) {
    if (!intersectsCollider(playerBounds(nextPosition, config), collider)) continue;

    // The controller still resolves in a deterministic X -> Z -> Y order, but
    // a short binary sweep places the player at contact instead of leaving a
    // visible one-fixed-step gap in front of the obstacle.
    let safe = previous[axis];
    let blocked = nextPosition[axis];
    for (let iteration = 0; iteration < 16; iteration += 1) {
      const candidate = (safe + blocked) / 2;
      const candidatePosition = { ...nextPosition, [axis]: candidate };
      if (intersectsCollider(playerBounds(candidatePosition, config), collider)) {
        blocked = candidate;
      } else {
        safe = candidate;
      }
    }
    nextPosition[axis] = safe;
    nextVelocity[axis] = 0;
    if (axis === 'y' && position.y <= previous.y) grounded = true;
  }

  return { position: nextPosition, velocity: nextVelocity, grounded };
}

export function stepController(
  state: Readonly<PlayerState>,
  input: Readonly<MovementInput>,
  colliders: readonly Aabb[],
  deltaSeconds: number,
  config: ControllerConfig = DEFAULT_CONTROLLER_CONFIG,
  environment: ControllerEnvironment = LEVEL_SURFACE_ENVIRONMENT,
): PlayerState {
  const delta = Math.min(Math.max(deltaSeconds, 0), 1 / 15);
  const yaw = state.yaw - input.turn * config.turnSpeed * delta;
  const inputLength = Math.hypot(input.forward, input.right);
  const normalizedForward = inputLength > 1 ? input.forward / inputLength : input.forward;
  const normalizedRight = inputLength > 1 ? input.right / inputLength : input.right;
  const speed = config.maxSpeed * (input.sprint ? config.sprintMultiplier : 1);
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const desiredX = (sin * normalizedForward + cos * normalizedRight) * speed;
  const desiredZ = (-cos * normalizedForward + sin * normalizedRight) * speed;
  const changingDirection = inputLength > 0.01;
  const horizontalRate = changingDirection ? config.acceleration : config.deceleration;
  let velocity: Vec3 = {
    x: approach(state.velocity.x, desiredX, horizontalRate * delta),
    y: state.velocity.y - config.gravity * delta,
    z: approach(state.velocity.z, desiredZ, horizontalRate * delta),
  };

  if (input.jump && state.grounded) velocity.y = config.jumpVelocity;

  let position = { ...state.position };
  let grounded = false;
  for (const axis of ['x', 'z', 'y'] as const) {
    const previous = { ...position };
    position[axis] += velocity[axis] * delta;
    const resolution = resolveAxis(position, previous, velocity, axis, colliders, config);
    position = resolution.position;
    velocity = resolution.velocity;
    grounded ||= resolution.grounded;
  }

  if (environment.implicitFloorY !== null && position.y <= environment.implicitFloorY) {
    position.y = environment.implicitFloorY;
    velocity.y = Math.max(0, velocity.y);
    grounded = true;
  }

  const horizontalSpeed = Math.hypot(velocity.x, velocity.z);
  const horizontalTravel = Math.hypot(position.x - state.position.x, position.z - state.position.z);
  return {
    position,
    velocity,
    yaw,
    grounded,
    idleSeconds: horizontalSpeed < 0.03 ? state.idleSeconds + delta : 0,
    blockedSeconds:
      inputLength > 0.01 && horizontalTravel < CONTROLLER_COLLISION_EPSILON_METERS
        ? state.blockedSeconds + delta
        : 0,
  };
}

export class FixedStepRunner {
  private accumulator = 0;

  public constructor(
    private readonly stepSeconds = 1 / 60,
    private readonly maxSubsteps = 5,
  ) {}

  public run(frameSeconds: number, step: (fixedDelta: number) => void): number {
    this.accumulator += Math.min(Math.max(frameSeconds, 0), this.stepSeconds * this.maxSubsteps);
    let steps = 0;
    while (this.accumulator >= this.stepSeconds && steps < this.maxSubsteps) {
      step(this.stepSeconds);
      this.accumulator -= this.stepSeconds;
      steps += 1;
    }
    return steps;
  }

  public reset(): void {
    this.accumulator = 0;
  }
}

export function createPlayerState(position: Vec3, yaw = 0): PlayerState {
  return {
    position: { ...position },
    velocity: { x: 0, y: 0, z: 0 },
    yaw,
    grounded: true,
    idleSeconds: 0,
    blockedSeconds: 0,
  };
}

export interface WalkableSurfaceSettlement {
  readonly maximumStepHeight: number;
  readonly groundSnapBand: number;
}

export const DEFAULT_SURFACE_SETTLEMENT: WalkableSurfaceSettlement = {
  maximumStepHeight: 0.48,
  groundSnapBand: 0.22,
};

/**
 * Applies the controller's explicit ground-snap/autostep contract after a
 * horizontal kinematic step. Keeping this pure makes slopes reproducible
 * without a renderer or physics-engine runtime.
 */
export function settleOnWalkableSurface(
  state: Readonly<PlayerState>,
  previousY: number,
  surfaceY: number | null,
  settlement: WalkableSurfaceSettlement = DEFAULT_SURFACE_SETTLEMENT,
): PlayerState {
  if (
    surfaceY === null ||
    surfaceY - previousY > settlement.maximumStepHeight ||
    state.position.y > surfaceY + settlement.groundSnapBand ||
    state.velocity.y > 0
  ) {
    return state;
  }

  return {
    ...state,
    position: { ...state.position, y: surfaceY },
    velocity: { ...state.velocity, y: 0 },
    grounded: true,
  };
}
