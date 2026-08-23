import { describe, expect, it } from 'vitest';

import {
  FixedStepRunner,
  TEST_GROUND_PLANE_ENVIRONMENT,
  createPlayerState,
  createRuntimeSession,
  needsRecovery,
  safeResetPosition,
  stepController,
  type MovementInput,
} from '../../src/play';

const forward: MovementInput = {
  forward: 1,
  right: 0,
  turn: 0,
  jump: false,
  sprint: false,
};

describe('fixed timestep controller', () => {
  it.each([30, 60, 120])('keeps deterministic travel at %i Hz render rate', (refreshRate) => {
    const runner = new FixedStepRunner();
    let state = createPlayerState({ x: 0, y: 0, z: 0 });
    const frames = refreshRate * 2;
    for (let frame = 0; frame < frames; frame += 1) {
      runner.run(1 / refreshRate, (delta) => {
        state = stepController(state, forward, [], delta, undefined, TEST_GROUND_PLANE_ENVIRONMENT);
      });
    }
    expect(state.position.z).toBeCloseTo(-9, 2);
  });

  it('jumps only while grounded and returns to the ground plane', () => {
    let state = createPlayerState({ x: 0, y: 0, z: 0 });
    state = stepController(
      state,
      { ...forward, forward: 0, jump: true },
      [],
      1 / 60,
      undefined,
      TEST_GROUND_PLANE_ENVIRONMENT,
    );
    expect(state.position.y).toBeGreaterThan(0);
    for (let step = 0; step < 120; step += 1) {
      state = stepController(
        state,
        { ...forward, forward: 0, jump: false },
        [],
        1 / 60,
        undefined,
        TEST_GROUND_PLANE_ENVIRONMENT,
      );
    }
    expect(state.position.y).toBe(0);
    expect(state.grounded).toBe(true);
  });
});

describe('runtime isolation and recovery', () => {
  it('clones the source document before play', () => {
    const document = { title: '원본', entities: [{ id: 'one' }] };
    const runtime = createRuntimeSession(document, createPlayerState({ x: 0, y: 0, z: 0 }), []);
    runtime.source.entities[0]!.id = 'runtime-only';
    expect(document.entities[0]!.id).toBe('one');
  });

  it('detects falling and resets on the highest safe surface', () => {
    const player = createPlayerState({ x: 0, y: -10, z: 0 });
    expect(needsRecovery(player)).toBe('fall');
    expect(
      safeResetPosition({ x: 0, y: 0, z: 0 }, [
        {
          id: 'platform',
          min: { x: -1, y: 0, z: -1 },
          max: { x: 1, y: 2, z: 1 },
          walkable: true,
        },
      ]),
    ).toEqual({ x: 0, y: 2.02, z: 0 });
  });

  it('falls after leaving compiled surfaces instead of landing on an infinite implicit floor', () => {
    let player = createPlayerState({ x: 0, y: 0.4, z: 0 });
    for (let step = 0; step < 90; step += 1) {
      player = stepController(player, { ...forward, forward: 0 }, [], 1 / 60);
    }
    expect(player.position.y).toBeLessThan(-8);
    expect(player.grounded).toBe(false);
    expect(needsRecovery(player)).toBe('fall');
  });

  it('detects a grounded player continuously pushing into a wall as stuck', () => {
    const wall = {
      id: 'wall',
      min: { x: 0.4, y: 0, z: -1 },
      max: { x: 0.6, y: 2, z: 1 },
    };
    let player = createPlayerState({ x: 0, y: 0, z: 0 });
    const pushRight = { ...forward, forward: 0, right: 1 };
    for (let step = 0; step < 780; step += 1) {
      player = stepController(
        player,
        pushRight,
        [wall],
        1 / 60,
        undefined,
        TEST_GROUND_PLANE_ENVIRONMENT,
      );
    }
    expect(player.grounded).toBe(true);
    expect(player.blockedSeconds).toBeGreaterThan(12);
    expect(needsRecovery(player)).toBe('stuck');
  });
});
