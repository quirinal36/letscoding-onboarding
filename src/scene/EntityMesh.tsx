import { Html, TransformControls } from '@react-three/drei';
import { type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MathUtils, type Group } from 'three';

import type { ParkEntity, Transform } from '../domain';
import type { EditorTool } from '../state';
import {
  getEntitySelectionProxy,
  renderEntityFromRegistry,
  type EntityRenderMode,
} from './entityRegistry';
import type { QualitySettings } from './quality';
import { applyPlacementPreview, type PlacementTransformResolver } from './transformPreview';

interface EntityMeshProps {
  entity: ParkEntity;
  selected: boolean;
  quality: QualitySettings;
  onSelect: (id: string, additive: boolean) => void;
  primary: boolean;
  activeTool: EditorTool;
  snapEnabled: boolean;
  snapSize: number;
  onTransform: (id: string, transform: Transform) => void;
  resolveTransform?: PlacementTransformResolver;
  onInvalidPlacement?: (message: string) => void;
  transformSpace: 'world' | 'local';
  transformAxes: Readonly<{ x: boolean; y: boolean; z: boolean }>;
  interactive: boolean;
  renderMode?: EntityRenderMode;
}

export function EntityMesh({
  entity,
  selected,
  quality,
  onSelect,
  primary,
  activeTool,
  snapEnabled,
  snapSize,
  onTransform,
  resolveTransform,
  onInvalidPlacement,
  transformSpace,
  transformAxes,
  interactive,
  renderMode,
}: EntityMeshProps) {
  const object = useRef<Group>(null);
  const dragStart = useRef<Transform | null>(null);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [temporarySnapOff, setTemporarySnapOff] = useState(false);
  const [placementPreview, setPlacementPreview] = useState<
    { valid: boolean; message?: string } | undefined
  >();
  const rotation = useMemo(() => entity.transform.rotation, [entity.transform.rotation]);
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(entity.id, event.shiftKey || event.metaKey || event.ctrlKey);
  };
  const proxy = useMemo(() => getEntitySelectionProxy(entity), [entity]);

  useEffect(() => {
    if (!primary || !interactive) return undefined;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Alt') setTemporarySnapOff(true);
      if (event.key === 'Escape' && dragStart.current && object.current) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const start = dragStart.current;
        object.current.position.set(start.position.x, start.position.y, start.position.z);
        object.current.rotation.set(
          MathUtils.degToRad(start.rotation.x),
          MathUtils.degToRad(start.rotation.y),
          MathUtils.degToRad(start.rotation.z),
        );
        object.current.scale.set(start.scale.x, start.scale.y, start.scale.z);
        dragStart.current = null;
        setDragging(false);
        setPlacementPreview(undefined);
      }
    };
    const restoreSnap = (event: KeyboardEvent) => {
      if (event.key === 'Alt') setTemporarySnapOff(false);
    };
    window.addEventListener('keydown', cancel);
    window.addEventListener('keyup', restoreSnap);
    return () => {
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('keyup', restoreSnap);
    };
  }, [interactive, primary]);

  const readTransform = (): Transform | undefined => {
    const current = object.current;
    if (!current) return undefined;
    return {
      position: { x: current.position.x, y: current.position.y, z: current.position.z },
      rotation: {
        x: MathUtils.radToDeg(current.rotation.x),
        y: MathUtils.radToDeg(current.rotation.y),
        z: MathUtils.radToDeg(current.rotation.z),
      },
      scale: {
        x: Math.max(0.1, current.scale.x),
        y: Math.max(0.1, current.scale.y),
        z: Math.max(0.1, current.scale.z),
      },
    };
  };

  const applyResolvedTransform = (transform: Transform) => {
    const current = object.current;
    if (!current) return;
    current.position.set(transform.position.x, transform.position.y, transform.position.z);
    current.rotation.set(
      MathUtils.degToRad(transform.rotation.x),
      MathUtils.degToRad(transform.rotation.y),
      MathUtils.degToRad(transform.rotation.z),
    );
    current.scale.set(transform.scale.x, transform.scale.y, transform.scale.z);
  };

  if (!entity.visible) return null;

  const content = (
    <group
      ref={object}
      name={entity.id}
      position={[
        entity.transform.position.x,
        entity.transform.position.y,
        entity.transform.position.z,
      ]}
      rotation={[
        MathUtils.degToRad(rotation.x),
        MathUtils.degToRad(rotation.y),
        MathUtils.degToRad(rotation.z),
      ]}
      scale={[entity.transform.scale.x, entity.transform.scale.y, entity.transform.scale.z]}
      {...(interactive ? { onClick: handleClick } : {})}
    >
      {interactive && (
        <mesh
          position={[0, proxy.y, 0]}
          onClick={handleClick}
          onPointerOut={() => setHovered(false)}
          onPointerOver={(event) => {
            event.stopPropagation();
            setHovered(true);
          }}
        >
          <boxGeometry args={proxy.size} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} opacity={0} transparent />
        </mesh>
      )}
      {dragging && placementPreview && (
        <>
          <mesh position={[0, proxy.y, 0]} renderOrder={20}>
            <boxGeometry args={proxy.size} />
            <meshBasicMaterial
              color={placementPreview.valid ? '#178c68' : '#d9485f'}
              depthTest={false}
              opacity={0.9}
              transparent
              wireframe
            />
          </mesh>
          {placementPreview.message && (
            <Html
              center
              position={[0, proxy.y + proxy.size[1] / 2 + 0.35, 0]}
              style={{ pointerEvents: 'none' }}
              zIndexRange={[30, 0]}
            >
              <output
                aria-live="polite"
                className={
                  placementPreview.valid
                    ? 'placement-helper placement-helper-valid'
                    : 'placement-helper placement-helper-invalid'
                }
              >
                {placementPreview.message}
              </output>
            </Html>
          )}
        </>
      )}
      {renderEntityFromRegistry(
        entity,
        renderMode ?? (interactive ? 'editor' : 'runtime'),
        selected || hovered,
        quality,
      )}
    </group>
  );

  const mode =
    activeTool === 'move'
      ? 'translate'
      : activeTool === 'rotate'
        ? 'rotate'
        : activeTool === 'scale'
          ? 'scale'
          : null;
  if (!primary || !mode || entity.locked) return content;

  return (
    <TransformControls
      mode={mode}
      space={transformSpace}
      showX={transformAxes.x}
      showY={transformAxes.y}
      showZ={transformAxes.z}
      rotationSnap={snapEnabled && !temporarySnapOff ? MathUtils.degToRad(15) : null}
      scaleSnap={snapEnabled && !temporarySnapOff ? 0.1 : null}
      translationSnap={snapEnabled && !temporarySnapOff ? snapSize : null}
      onMouseDown={() => {
        const current = object.current;
        if (!current) return;
        dragStart.current = {
          position: { x: current.position.x, y: current.position.y, z: current.position.z },
          rotation: {
            x: MathUtils.radToDeg(current.rotation.x),
            y: MathUtils.radToDeg(current.rotation.y),
            z: MathUtils.radToDeg(current.rotation.z),
          },
          scale: { x: current.scale.x, y: current.scale.y, z: current.scale.z },
        };
        setDragging(true);
        setPlacementPreview({ valid: true });
      }}
      onObjectChange={() => {
        if (!dragStart.current) return;
        const transform = readTransform();
        if (!transform || !resolveTransform) return;
        const resolved = applyPlacementPreview(
          entity.id,
          transform,
          snapEnabled && !temporarySnapOff,
          resolveTransform,
          applyResolvedTransform,
        );
        if (!resolved) return;
        setPlacementPreview({
          valid: resolved.valid,
          ...(resolved.message ? { message: resolved.message } : {}),
        });
      }}
      onMouseUp={() => {
        const start = dragStart.current;
        const transform = readTransform();
        if (!start || !transform) return;
        const resolved = resolveTransform?.(
          entity.id,
          transform,
          snapEnabled && !temporarySnapOff,
        ) ?? { transform, valid: true };
        if (!resolved.valid) {
          applyResolvedTransform(start);
          onInvalidPlacement?.(resolved.message ?? '이 위치에는 모듈을 놓을 수 없습니다.');
        } else {
          applyResolvedTransform(resolved.transform);
          onTransform(entity.id, resolved.transform);
        }
        dragStart.current = null;
        setDragging(false);
        setPlacementPreview(undefined);
      }}
    >
      {content}
    </TransformControls>
  );
}
