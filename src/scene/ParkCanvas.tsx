import { ContactShadows, GizmoHelper, GizmoViewport, Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { Suspense, useEffect, useMemo } from 'react';

import {
  sunPositionFromRotation,
  type LevelDocument,
  type ParkEntity,
  type Transform,
  type Vec3,
} from '../domain';
import { DEFAULT_KEY_BINDINGS, type KeyBindings } from '../controls';
import { subscribeToWebGLContextLifecycle } from '../platform';
import type { EditorTool } from '../state';
import { compileLevelColliders, validateSpawnPoint } from '../play';
import { EntityMesh } from './EntityMesh';
import { ColliderDebug } from './ColliderDebug';
import { InstancedTrees } from './InstancedTrees';
import { PerformanceMonitor } from './PerformanceMonitor';
import { PlacementGhost } from './PlacementGhost';
import type { PerformanceSample } from './performanceMetrics';
import { PlayerRig } from './PlayerRig';
import { QUALITY_SETTINGS, type QualityPreset } from './quality';
import { SpawnMarker } from './SpawnMarker';
import { createTreeInstancePlan } from './treeInstancePlan';
import { disposeTreeRenderCache } from './treeRenderCache';

interface ParkCanvasProps {
  document: LevelDocument;
  selectedIds: ReadonlySet<string>;
  quality: QualityPreset;
  mode: 'edit' | 'play';
  showGrid: boolean;
  reducedMotion: boolean;
  onSelect: (id: string, additive: boolean) => void;
  onClearSelection: () => void;
  onRuntimeNotice?: (message: string) => void;
  cameraSensitivity?: number;
  cameraDistance?: number;
  cameraFov?: number;
  invertY?: boolean;
  bindings?: KeyBindings;
  primaryId: string | undefined;
  activeTool?: EditorTool;
  snapEnabled?: boolean;
  snapSize?: number;
  onTransform?: (id: string, transform: Transform) => void;
  resolveTransform?: (
    id: string,
    transform: Transform,
    snapActive: boolean,
  ) => { transform: Transform; valid: boolean; message?: string };
  onInvalidPlacement?: (message: string) => void;
  onContextLost: (() => void) | undefined;
  onContextRestored: (() => void) | undefined;
  performanceEnabled: boolean;
  onPerformanceSample: ((sample: PerformanceSample) => void) | undefined;
  onReady: (() => void) | undefined;
  editCameraPosition: readonly [number, number, number];
  onEditCameraChange: ((position: [number, number, number]) => void) | undefined;
  transformSpace: 'world' | 'local';
  transformAxes: Readonly<{ x: boolean; y: boolean; z: boolean }>;
  showColliderDebug: boolean;
  spawnEditing: boolean;
  onSpawnTransform: (position: LevelDocument['spawn']['position'], yaw: number) => void;
  placementPreview: ParkEntity | undefined;
  placementValid: boolean;
  onPlacementMove: ((point: Vec3) => void) | undefined;
  onPlacementCommit: ((point: Vec3) => void) | undefined;
}

function GraphicsLifecycle({
  onLost,
  onRestored,
}: {
  onLost: (() => void) | undefined;
  onRestored: (() => void) | undefined;
}) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(
    () =>
      subscribeToWebGLContextLifecycle(canvas, {
        onLost: () => onLost?.(),
        onRestored: () => onRestored?.(),
      }),
    [canvas, onLost, onRestored],
  );
  return null;
}

function ResourceLifecycle() {
  useEffect(() => {
    const dispose = () => disposeTreeRenderCache();
    window.addEventListener('pagehide', dispose);
    return () => window.removeEventListener('pagehide', dispose);
  }, []);
  return null;
}

function World({
  document,
  selectedIds,
  quality,
  mode,
  showGrid,
  reducedMotion,
  onSelect,
  onClearSelection,
  onRuntimeNotice,
  cameraSensitivity = 1,
  cameraDistance = 5.4,
  invertY = false,
  bindings = DEFAULT_KEY_BINDINGS,
  primaryId,
  activeTool = 'select',
  snapEnabled = true,
  snapSize = 0.5,
  onTransform,
  resolveTransform,
  onInvalidPlacement,
  performanceEnabled,
  onPerformanceSample,
  onEditCameraChange,
  transformSpace,
  transformAxes,
  showColliderDebug,
  spawnEditing,
  onSpawnTransform,
  placementPreview,
  placementValid,
  onPlacementMove,
  onPlacementCommit,
}: ParkCanvasProps) {
  const settings = QUALITY_SETTINGS[quality];
  const camera = useThree((state) => state.camera);
  const sunPosition = useMemo(
    () =>
      [...sunPositionFromRotation(document.environment.sun.rotation)] as [number, number, number],
    [document.environment.sun.rotation],
  );
  const editTarget = useMemo<[number, number, number]>(() => {
    const primary = document.entities.find((entity) => entity.id === primaryId);
    return primary
      ? [
          primary.transform.position.x,
          primary.transform.position.y + 0.8,
          primary.transform.position.z,
        ]
      : [0, 0.8, 0];
  }, [document.entities, primaryId]);
  const treeInstancePlan = useMemo(
    () => createTreeInstancePlan(document.entities, selectedIds),
    [document.entities, selectedIds],
  );
  const spawnValid = useMemo(
    () =>
      validateSpawnPoint(document.spawn.position, compileLevelColliders(document.entities)).valid,
    [document.entities, document.spawn.position],
  );
  return (
    <>
      <color attach="background" args={[document.environment.skyColor]} />
      {document.environment.fog.enabled && (
        <fog
          attach="fog"
          args={[
            document.environment.fog.color,
            document.environment.fog.near,
            document.environment.fog.far,
          ]}
        />
      )}
      <ambientLight intensity={document.environment.ambientIntensity} />
      <directionalLight
        castShadow={settings.shadows}
        color={document.environment.sun.color}
        intensity={document.environment.sun.intensity}
        position={sunPosition}
        shadow-mapSize-height={settings.shadowMapSize}
        shadow-mapSize-width={settings.shadowMapSize}
      />
      {mode === 'edit' && (
        <mesh
          name="editor-default-ground"
          position={[0, -0.035, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          onClick={(event) => {
            if (placementPreview) return;
            event.stopPropagation();
            onClearSelection();
          }}
        >
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color={document.environment.groundColor} roughness={0.94} />
        </mesh>
      )}
      <group
        onClick={(event) =>
          !placementPreview && event.eventObject === event.object && onClearSelection()
        }
      >
        {treeInstancePlan.batches.map((batch) => (
          <InstancedTrees
            key={batch.key}
            entities={batch.entities}
            interactive={mode === 'edit' && !placementPreview}
            onSelect={onSelect}
            quality={settings}
            species={batch.species}
          />
        ))}
        {document.entities.map((entity) =>
          treeInstancePlan.batchedEntityIds.has(entity.id) ? null : (
            <EntityMesh
              key={entity.id}
              entity={entity}
              interactive={mode === 'edit' && !placementPreview}
              renderMode={mode === 'edit' ? 'editor' : 'runtime'}
              onSelect={onSelect}
              primary={entity.id === primaryId}
              quality={settings}
              selected={selectedIds.has(entity.id)}
              activeTool={activeTool}
              snapEnabled={snapEnabled}
              snapSize={snapSize}
              transformAxes={transformAxes}
              transformSpace={transformSpace}
              onTransform={(id, transform) => onTransform?.(id, transform)}
              {...(resolveTransform ? { resolveTransform } : {})}
              {...(onInvalidPlacement ? { onInvalidPlacement } : {})}
            />
          ),
        )}
      </group>
      {mode === 'edit' && placementPreview && (
        <>
          <PlacementGhost entity={placementPreview} quality={settings} valid={placementValid} />
          <mesh
            name="editor-placement-surface"
            position={[0, 0.006, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerMove={(event: ThreeEvent<PointerEvent>) => {
              event.stopPropagation();
              onPlacementMove?.({ x: event.point.x, y: 0, z: event.point.z });
            }}
            onClick={(event: ThreeEvent<MouseEvent>) => {
              event.stopPropagation();
              onPlacementCommit?.({ x: event.point.x, y: 0, z: event.point.z });
            }}
          >
            <planeGeometry args={[100, 100]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} opacity={0} transparent />
          </mesh>
        </>
      )}
      {mode === 'edit' && showGrid && (
        <Grid
          args={[80, 80]}
          cellColor="#b6cec5"
          cellSize={0.5}
          cellThickness={0.6}
          fadeDistance={65}
          fadeStrength={1}
          infiniteGrid
          position={[0, 0.012, 0]}
          sectionColor="#78a999"
          sectionSize={2}
          sectionThickness={1.1}
        />
      )}
      {mode === 'edit' && showColliderDebug && <ColliderDebug entities={document.entities} />}
      {mode === 'edit' && spawnEditing && (
        <SpawnMarker
          activeTool={activeTool}
          onTransform={onSpawnTransform}
          snapEnabled={snapEnabled}
          snapSize={snapSize}
          spawn={document.spawn}
          valid={spawnValid}
        />
      )}
      {settings.contactShadows && (
        <ContactShadows
          blur={2.5}
          far={25}
          opacity={0.24}
          position={[0, 0.015, 0]}
          resolution={quality === 'high' ? 1024 : 512}
          scale={35}
        />
      )}
      {mode === 'edit' && (
        <>
          <OrbitControls
            dampingFactor={reducedMotion ? 1 : 0.08}
            enableDamping={!reducedMotion}
            makeDefault
            maxDistance={42}
            maxPolarAngle={Math.PI / 2.12}
            minDistance={5}
            onEnd={() =>
              onEditCameraChange?.([camera.position.x, camera.position.y, camera.position.z])
            }
            target={editTarget}
          />
          <GizmoHelper alignment="bottom-right" margin={[76, 76]}>
            <GizmoViewport axisColors={['#d94f5c', '#5d9137', '#3178b5']} labelColor="#fffdf8" />
          </GizmoHelper>
        </>
      )}
      {mode === 'play' && (
        <PlayerRig
          cameraDistance={cameraDistance}
          cameraSensitivity={cameraSensitivity}
          bindings={bindings}
          document={document}
          invertY={invertY}
          onNotice={onRuntimeNotice}
          reducedMotion={reducedMotion}
        />
      )}
      {performanceEnabled && onPerformanceSample && (
        <PerformanceMonitor onSample={onPerformanceSample} />
      )}
    </>
  );
}

export function ParkCanvas(props: ParkCanvasProps) {
  const settings = QUALITY_SETTINGS[props.quality];
  const orthographic = props.mode === 'edit';

  return (
    <Canvas
      key={props.mode}
      aria-label={props.mode === 'edit' ? '3D 공원 편집 화면' : '3D 공원 체험 화면'}
      camera={
        orthographic
          ? { position: [...props.editCameraPosition], zoom: 48, near: 0.1, far: 250 }
          : { position: [0, 5, 8], fov: props.cameraFov ?? 52, near: 0.1, far: 250 }
      }
      dpr={settings.dpr}
      flat
      gl={{ antialias: settings.antialias, alpha: false, powerPreference: 'high-performance' }}
      onCreated={() => props.onReady?.()}
      orthographic={orthographic}
      onPointerMissed={props.onClearSelection}
      shadows={settings.shadows}
    >
      <Suspense fallback={null}>
        <GraphicsLifecycle onLost={props.onContextLost} onRestored={props.onContextRestored} />
        <ResourceLifecycle />
        <World {...props} />
      </Suspense>
    </Canvas>
  );
}
