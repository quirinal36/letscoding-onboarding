import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, Vector3, type Group } from 'three';

import type { LevelDocument } from '../domain';
import type { KeyBindings } from '../controls';
import {
  FixedStepRunner,
  IncrementalColliderCompiler,
  RESET_SURFACE_CLEARANCE_METERS,
  SpatialAabbIndex,
  clipCameraToObstacles,
  createPlayerState,
  DEFAULT_CONTROLLER_CONFIG,
  needsRecovery,
  sampleColliderSurface,
  settleOnWalkableSurface,
  stepController,
  type MovementInput,
  type PlayerState,
} from '../play';
import { MOA_CHARACTER } from './character';

interface PlayerRigProps {
  document: LevelDocument;
  reducedMotion: boolean;
  cameraSensitivity: number;
  cameraDistance: number;
  invertY: boolean;
  onNotice: ((message: string) => void) | undefined;
  bindings: KeyBindings;
}

const keys = new Set<string>();

function currentInput(bindings: KeyBindings, turnSensitivity: number): MovementInput {
  return {
    forward:
      Number(keys.has(bindings.forward) || keys.has('ArrowUp')) -
      Number(keys.has(bindings.backward) || keys.has('ArrowDown')),
    right: Number(keys.has(bindings.right)) - Number(keys.has(bindings.left)),
    turn:
      (Number(keys.has('ArrowRight') || keys.has(bindings.turnRight)) -
        Number(keys.has('ArrowLeft') || keys.has(bindings.turnLeft))) *
      turnSensitivity,
    jump: keys.has(bindings.jump),
    sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  };
}

export function PlayerRig({
  document,
  reducedMotion,
  cameraSensitivity,
  cameraDistance,
  invertY,
  onNotice,
  bindings,
}: PlayerRigProps) {
  const group = useRef<Group>(null);
  const avatar = useRef<Group>(null);
  const { camera } = useThree();
  const spawn = document.spawn;
  const runner = useMemo(() => new FixedStepRunner(1 / 60, 5), []);
  const compiler = useMemo(() => new IncrementalColliderCompiler(), []);
  const colliders = useMemo(
    () => compiler.compile(document.entities),
    [compiler, document.entities],
  );
  const obstacles = useMemo(() => colliders.filter((collider) => !collider.walkable), [colliders]);
  const obstacleIndex = useMemo(() => new SpatialAabbIndex(obstacles), [obstacles]);
  const walkableIndex = useMemo(
    () => new SpatialAabbIndex(colliders.filter((collider) => collider.walkable)),
    [colliders],
  );
  const surfaceAt = (x: number, z: number): number | null => {
    let highest: number | null = null;
    for (const collider of walkableIndex.queryRadius({ x, z }, 0.001)) {
      const sampled = sampleColliderSurface(collider, x, z);
      if (sampled !== null) highest = highest === null ? sampled : Math.max(highest, sampled);
    }
    return highest;
  };
  const initialSurface = surfaceAt(spawn.position.x, spawn.position.z);
  const player = useRef<PlayerState>(
    createPlayerState(
      {
        x: spawn.position.x,
        y:
          initialSurface === null
            ? spawn.position.y
            : initialSurface + RESET_SURFACE_CLEARANCE_METERS,
        z: spawn.position.z,
      },
      MathUtils.degToRad(spawn.yaw),
    ),
  );
  const desiredCamera = useMemo(() => new Vector3(), []);
  const desiredTarget = useMemo(() => new Vector3(), []);
  const resetRequested = useRef(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === bindings.reset) resetRequested.current = true;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code) &&
        !(event.target instanceof HTMLInputElement)
      ) {
        event.preventDefault();
      }
      keys.add(event.code);
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
    const onBlur = () => keys.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      keys.clear();
    };
  }, [bindings.reset]);

  const reset = (reason?: string) => {
    const surface = surfaceAt(spawn.position.x, spawn.position.z);
    const y = surface === null ? spawn.position.y : surface + RESET_SURFACE_CLEARANCE_METERS;
    player.current = createPlayerState(
      { x: spawn.position.x, y, z: spawn.position.z },
      MathUtils.degToRad(spawn.yaw),
    );
    runner.reset();
    if (reason) onNotice?.(reason);
  };

  useFrame((state, frameDelta) => {
    if (resetRequested.current) {
      resetRequested.current = false;
      reset('시작 지점으로 돌아왔습니다.');
    }
    runner.run(frameDelta, (fixedDelta) => {
      const previousY = player.current.position.y;
      const maximumSpeed = Math.max(
        Math.hypot(player.current.velocity.x, player.current.velocity.z),
        DEFAULT_CONTROLLER_CONFIG.maxSpeed * DEFAULT_CONTROLLER_CONFIG.sprintMultiplier,
      );
      const collisionReach = DEFAULT_CONTROLLER_CONFIG.radius + maximumSpeed * fixedDelta + 0.01;
      const nearbyObstacles = obstacleIndex.queryRadius(player.current.position, collisionReach);
      player.current = stepController(
        player.current,
        currentInput(bindings, cameraSensitivity),
        nearbyObstacles,
        fixedDelta,
      );
      const surface = surfaceAt(player.current.position.x, player.current.position.z);
      player.current = settleOnWalkableSurface(player.current, previousY, surface);
    });

    const recovery = needsRecovery(player.current);
    if (recovery)
      reset(
        recovery === 'fall'
          ? '공원 밖으로 떨어져 시작 지점으로 복구했습니다.'
          : '안전한 위치로 복구했습니다.',
      );

    if (group.current) {
      group.current.position.set(
        player.current.position.x,
        player.current.position.y,
        player.current.position.z,
      );
      group.current.rotation.y = player.current.yaw;
    }
    if (avatar.current) {
      avatar.current.position.y =
        reducedMotion || player.current.idleSeconds < 0.4
          ? 0
          : Math.sin(state.clock.elapsedTime * 2.2) * 0.018;
      avatar.current.rotation.z =
        reducedMotion || player.current.idleSeconds < 0.4
          ? 0
          : Math.sin(state.clock.elapsedTime * 1.1) * 0.012;
    }

    const distance = cameraDistance;
    desiredCamera.set(
      player.current.position.x - Math.sin(player.current.yaw) * distance,
      player.current.position.y + (invertY ? 2.3 : 3.2),
      player.current.position.z + Math.cos(player.current.yaw) * distance,
    );
    desiredTarget.set(
      player.current.position.x,
      player.current.position.y + 0.8,
      player.current.position.z,
    );
    const cameraCandidates = obstacleIndex.querySegment(desiredTarget, desiredCamera);
    const clippedCamera = clipCameraToObstacles(desiredTarget, desiredCamera, cameraCandidates);
    if (reducedMotion) camera.position.set(clippedCamera.x, clippedCamera.y, clippedCamera.z);
    else {
      desiredCamera.set(clippedCamera.x, clippedCamera.y, clippedCamera.z);
      camera.position.lerp(desiredCamera, 1 - Math.exp(-frameDelta * 8));
    }
    camera.lookAt(desiredTarget);
  });

  return (
    <group ref={group} name={`${MOA_CHARACTER.romanizedName}-player-rig`}>
      <group ref={avatar}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <capsuleGeometry args={[0.28, 0.62, 5, 10]} />
          <meshStandardMaterial color={MOA_CHARACTER.colors.body} roughness={0.72} />
        </mesh>
        <mesh position={[0, 1.24, 0]} castShadow>
          <sphereGeometry args={[0.28, 16, 12]} />
          <meshStandardMaterial color={MOA_CHARACTER.colors.head} roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.78, -0.26]} castShadow>
          <boxGeometry args={[0.34, 0.42, 0.12]} />
          <meshStandardMaterial color={MOA_CHARACTER.colors.backpack} roughness={0.7} />
        </mesh>
        <mesh position={[0.08, 1.55, 0]} rotation={[0, 0, -0.5]} castShadow>
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshStandardMaterial color={MOA_CHARACTER.colors.sprout} roughness={0.82} />
        </mesh>
      </group>
    </group>
  );
}
