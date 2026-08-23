import { TransformControls } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import { MathUtils, type Group } from 'three';

import type { SpawnPoint } from '../domain';
import type { EditorTool } from '../state';

interface SpawnMarkerProps {
  readonly spawn: SpawnPoint;
  readonly activeTool: EditorTool;
  readonly snapEnabled: boolean;
  readonly snapSize: number;
  readonly valid: boolean;
  readonly onTransform: (position: SpawnPoint['position'], yaw: number) => void;
}

export function SpawnMarker({
  spawn,
  activeTool,
  snapEnabled,
  snapSize,
  valid,
  onTransform,
}: SpawnMarkerProps) {
  const marker = useRef<Group>(null);
  const dragStart = useRef<SpawnPoint | null>(null);
  const rotate = activeTool === 'rotate';

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      const start = dragStart.current;
      if (event.key !== 'Escape' || !start || !marker.current) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      marker.current.position.set(start.position.x, start.position.y, start.position.z);
      marker.current.rotation.set(0, MathUtils.degToRad(start.yaw), 0);
      dragStart.current = null;
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, []);

  return (
    <TransformControls
      mode={rotate ? 'rotate' : 'translate'}
      rotationSnap={snapEnabled ? MathUtils.degToRad(15) : null}
      showX={!rotate}
      showY
      showZ={!rotate}
      translationSnap={snapEnabled ? snapSize : null}
      onMouseDown={() => {
        dragStart.current = {
          position: { ...spawn.position },
          yaw: spawn.yaw,
        };
      }}
      onMouseUp={() => {
        if (!dragStart.current || !marker.current) return;
        onTransform(
          {
            x: marker.current.position.x,
            y: marker.current.position.y,
            z: marker.current.position.z,
          },
          MathUtils.radToDeg(marker.current.rotation.y),
        );
        dragStart.current = null;
      }}
    >
      <group
        ref={marker}
        name="play-spawn-marker"
        position={[spawn.position.x, spawn.position.y, spawn.position.z]}
        rotation={[0, MathUtils.degToRad(spawn.yaw), 0]}
      >
        <mesh position={[0, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.06, 8, 24]} />
          <meshBasicMaterial color={valid ? '#178c68' : '#d9485f'} depthTest={false} />
        </mesh>
        <mesh position={[0, 0.22, -0.52]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.16, 0.42, 10]} />
          <meshBasicMaterial color={valid ? '#178c68' : '#d9485f'} depthTest={false} />
        </mesh>
      </group>
    </TransformControls>
  );
}
