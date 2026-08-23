import { lazy, Suspense, useEffect, useMemo, useState } from 'react';

import {
  placementIssueMessage,
  resolveParkEntityPlacement,
  downloadProjectJson,
  useParkStore,
} from '../application';
import { FOCUS_SELECTION_EVENT } from '../controls';
import { asUUID, type ParkEntity, type Transform, type Vec3 } from '../domain';
import { detectWebGL2Support, type WebGL2SupportResult } from '../platform';
import { formatPerformanceBytes, type PerformanceSample } from '../scene/performanceMetrics';
import { GraphicsRecovery } from './GraphicsRecovery';
import { Icon } from './Icon';
import { Inspector } from './Inspector';
import { LeftPanel } from './LeftPanel';
import { PlayHud } from './PlayHud';
import { TopBar } from './TopBar';

interface EditorWorkspaceProps {
  onOpenSettings: () => void;
}

const ParkCanvas = lazy(() =>
  import('../scene/ParkCanvas').then((module) => ({ default: module.ParkCanvas })),
);

export function EditorWorkspace({ onOpenSettings }: EditorWorkspaceProps) {
  const document = useParkStore((state) => state.document);
  const runtimeDocument = useParkStore((state) => state.runtimeDocument);
  const screen = useParkStore((state) => state.screen);
  const busy = useParkStore((state) => state.busy);
  const selectedIds = useParkStore((state) => state.selectedIds);
  const primaryId = useParkStore((state) => state.primaryId);
  const activeTool = useParkStore((state) => state.activeTool);
  const gridVisible = useParkStore((state) => state.gridVisible);
  const snapEnabled = useParkStore((state) => state.snapEnabled);
  const objectSnapEnabled = useParkStore((state) => state.objectSnapEnabled);
  const snapSize = useParkStore((state) => state.snapSize);
  const transformSpace = useParkStore((state) => state.transformSpace);
  const transformAxes = useParkStore((state) => state.transformAxes);
  const spawnEditing = useParkStore((state) => state.spawnEditing);
  const pendingPlacement = useParkStore((state) => state.pendingPlacement);
  const setGridVisible = useParkStore((state) => state.setGridVisible);
  const setSnapEnabled = useParkStore((state) => state.setSnapEnabled);
  const setObjectSnapEnabled = useParkStore((state) => state.setObjectSnapEnabled);
  const setSnapSize = useParkStore((state) => state.setSnapSize);
  const setTransformSpace = useParkStore((state) => state.setTransformSpace);
  const toggleTransformAxis = useParkStore((state) => state.toggleTransformAxis);
  const updateSpawnTransform = useParkStore((state) => state.updateSpawnTransform);
  const placePendingEntity = useParkStore((state) => state.placePendingEntity);
  const cancelEntityPlacement = useParkStore((state) => state.cancelEntityPlacement);
  const select = useParkStore((state) => state.select);
  const clearSelection = useParkStore((state) => state.clearSelection);
  const duplicateSelection = useParkStore((state) => state.duplicateSelection);
  const deleteSelection = useParkStore((state) => state.deleteSelection);
  const updateEntity = useParkStore((state) => state.updateEntity);
  const settings = useParkStore((state) => state.settings);
  const autosaveStatus = useParkStore((state) => state.autosaveStatus);
  const setNotice = useParkStore((state) => state.setNotice);
  const showGallery = useParkStore((state) => state.showGallery);
  const exportJson = useParkStore((state) => state.exportJson);
  const setSetting = useParkStore((state) => state.setSetting);
  const exitPlay = useParkStore((state) => state.exitPlay);
  const [performanceVisible, setPerformanceVisible] = useState(false);
  const [colliderDebug, setColliderDebug] = useState(false);
  const [performanceSample, setPerformanceSample] = useState<PerformanceSample | null>(null);
  const webglSupport = useMemo<WebGL2SupportResult>(
    () =>
      typeof WebGL2RenderingContext === 'undefined'
        ? {
            supported: false,
            reason: 'environment-unavailable',
            message: 'WebGL2 browser API is unavailable.',
          }
        : detectWebGL2Support({ contextAttributes: { antialias: false, alpha: false } }),
    [],
  );
  const [graphicsLost, setGraphicsLost] = useState(false);
  const [graphicsLossCount, setGraphicsLossCount] = useState(0);
  const [graphicsResetKey, setGraphicsResetKey] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [editCameraPosition, setEditCameraPosition] = useState<[number, number, number]>([
    12, 14, 12,
  ]);
  const [placementDraft, setPlacementDraft] = useState<
    { readonly id: string; readonly transform: Transform } | undefined
  >();
  const sceneDocument = screen === 'play' && runtimeDocument ? runtimeDocument : document;
  const selectionSet = useMemo(() => new Set<string>(selectedIds), [selectedIds]);
  const editableSelectionCount = document.entities.filter(
    (entity) => selectedIds.includes(entity.id) && !entity.locked,
  ).length;
  const activePlacementTransform =
    placementDraft && placementDraft.id === pendingPlacement?.id
      ? placementDraft.transform
      : pendingPlacement?.transform;
  const placementResolution = useMemo(
    () =>
      pendingPlacement && activePlacementTransform
        ? resolveParkEntityPlacement(pendingPlacement, activePlacementTransform, document, {
            snapEnabled,
            gridSize: snapSize,
            objectSnapEnabled,
          })
        : undefined,
    [
      activePlacementTransform,
      document,
      objectSnapEnabled,
      pendingPlacement,
      snapEnabled,
      snapSize,
    ],
  );
  const placementPreview =
    pendingPlacement && placementResolution
      ? ({ ...pendingPlacement, transform: placementResolution.transform } as ParkEntity)
      : undefined;

  useEffect(() => {
    const focusSelection = () => {
      const primary = document.entities.find((entity) => entity.id === primaryId);
      if (!primary) {
        setNotice('초점을 맞출 모듈을 먼저 선택해 주세요.');
        return;
      }
      const { position } = primary.transform;
      setEditCameraPosition([position.x + 6, position.y + 6, position.z + 6]);
      setNotice(`${primary.name}에 카메라 초점을 맞췄습니다.`);
    };
    window.addEventListener(FOCUS_SELECTION_EVENT, focusSelection);
    return () => window.removeEventListener(FOCUS_SELECTION_EVENT, focusSelection);
  }, [document.entities, primaryId, setNotice]);

  const onTransform = (id: string, transform: Transform) => {
    const uuid = asUUID(id);
    updateEntity(uuid, (entity) => ({ ...entity, transform }) as ParkEntity, 'Gizmo 변형 적용');
  };

  const resolveTransform = (id: string, transform: Transform, snapActive: boolean) => {
    const entity = document.entities.find((candidate) => candidate.id === id);
    if (!entity) return { transform, valid: false, message: '모듈을 찾을 수 없습니다.' };
    const resolution = resolveParkEntityPlacement(entity, transform, document, {
      snapEnabled: snapActive,
      gridSize: snapSize,
      objectSnapEnabled,
    });
    return {
      transform: resolution.transform,
      valid: resolution.valid,
      ...(!resolution.valid ? { message: placementIssueMessage(resolution.issues[0]) } : {}),
    };
  };

  const placementTransformAt = (point: Vec3): Transform | undefined => {
    if (!pendingPlacement) return undefined;
    const current =
      placementDraft?.id === pendingPlacement.id
        ? placementDraft.transform
        : pendingPlacement.transform;
    return {
      ...current,
      position: {
        x: point.x,
        y: pendingPlacement.transform.position.y,
        z: point.z,
      },
    };
  };

  const movePlacementPreview = (point: Vec3) => {
    const transform = placementTransformAt(point);
    if (transform && pendingPlacement) setPlacementDraft({ id: pendingPlacement.id, transform });
  };

  const commitPlacementAt = (point: Vec3) => {
    const transform = placementTransformAt(point);
    if (!transform || !pendingPlacement) return;
    const resolution = resolveParkEntityPlacement(pendingPlacement, transform, document, {
      snapEnabled,
      gridSize: snapSize,
      objectSnapEnabled,
    });
    if (!resolution.valid) {
      setNotice(`배치할 수 없습니다: ${placementIssueMessage(resolution.issues[0])}`);
      setPlacementDraft({ id: pendingPlacement.id, transform });
      return;
    }
    placePendingEntity(resolution.transform);
  };

  const exportRecoveryCopy = () => {
    const json = exportJson();
    if (json) downloadProjectJson(json, document.metadata.name);
  };

  const retryGraphicsInLow = () => {
    setSetting('quality', 'low');
    if (!webglSupport.supported) {
      window.location.reload();
      return;
    }
    setGraphicsLost(false);
    setSceneReady(false);
    setGraphicsResetKey((value) => value + 1);
    setNotice('Low 품질로 3D 화면을 새로 연결합니다.');
  };

  return (
    <main className="editor-shell" id="main-content" aria-busy={busy} inert={busy}>
      {screen === 'editor' && <TopBar onOpenSettings={onOpenSettings} />}
      <div className="workspace" data-mode={screen}>
        {screen === 'editor' && <LeftPanel />}
        <section className="viewport" aria-label="공원 3D 뷰포트">
          {webglSupport.supported ? (
            <>
              <Suspense fallback={null}>
                <ParkCanvas
                  key={`${screen}-${graphicsResetKey}`}
                  activeTool={activeTool}
                  bindings={settings.bindings}
                  cameraDistance={settings.cameraDistance}
                  cameraFov={settings.cameraFov}
                  cameraSensitivity={settings.cameraSensitivity}
                  document={sceneDocument}
                  editCameraPosition={editCameraPosition}
                  invertY={settings.invertY}
                  mode={screen === 'play' ? 'play' : 'edit'}
                  onClearSelection={clearSelection}
                  onContextLost={() => {
                    setGraphicsLost(true);
                    setGraphicsLossCount((value) => value + 1);
                    if (screen === 'play') exitPlay();
                    setNotice('3D 연결이 끊겼습니다. 자동 복구를 기다리고 있어요.');
                  }}
                  onContextRestored={() => {
                    setGraphicsLost(false);
                    setNotice('3D 화면이 복구되었습니다.');
                  }}
                  onEditCameraChange={setEditCameraPosition}
                  onPerformanceSample={setPerformanceSample}
                  onInvalidPlacement={(message) => setNotice(`배치할 수 없습니다: ${message}`)}
                  onPlacementCommit={commitPlacementAt}
                  onPlacementMove={movePlacementPreview}
                  onReady={() => setSceneReady(true)}
                  onRuntimeNotice={setNotice}
                  onSelect={select}
                  onTransform={onTransform}
                  resolveTransform={resolveTransform}
                  primaryId={primaryId}
                  performanceEnabled={performanceVisible}
                  placementPreview={placementPreview}
                  placementValid={placementResolution?.valid ?? false}
                  quality={settings.quality}
                  reducedMotion={settings.reducedMotion}
                  selectedIds={selectionSet}
                  showGrid={gridVisible}
                  showColliderDebug={colliderDebug}
                  snapEnabled={snapEnabled}
                  snapSize={snapSize}
                  spawnEditing={spawnEditing}
                  onSpawnTransform={updateSpawnTransform}
                  transformAxes={transformAxes}
                  transformSpace={transformSpace}
                />
              </Suspense>
              {graphicsLost && (
                <GraphicsRecovery
                  mode={graphicsLossCount >= 2 ? 'fatal' : 'lost'}
                  onExport={exportRecoveryCopy}
                  onLowRetry={retryGraphicsInLow}
                  onOpenGallery={() => void showGallery()}
                />
              )}
              {!sceneReady && (
                <div className="viewport-loading" role="status">
                  <span className="loading-blocks" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <strong>3D 작업대를 준비하고 있어요</strong>
                </div>
              )}
            </>
          ) : (
            <GraphicsRecovery
              detail={webglSupport.message}
              mode="unsupported"
              onExport={exportRecoveryCopy}
              onLowRetry={retryGraphicsInLow}
              onOpenGallery={() => void showGallery()}
            />
          )}
          {screen === 'editor' && (
            <div className="viewport-tools" role="toolbar" aria-label="선택 작업">
              <button
                type="button"
                disabled={!editableSelectionCount}
                onClick={duplicateSelection}
                aria-label="잠기지 않은 선택 복제"
              >
                <Icon name="duplicate" />
              </button>
              <button
                type="button"
                disabled={!editableSelectionCount}
                onClick={deleteSelection}
                aria-label="잠기지 않은 선택 삭제"
              >
                <Icon name="delete" />
              </button>
              <span />
              <button
                type="button"
                aria-pressed={gridVisible}
                data-active={gridVisible}
                onClick={() => setGridVisible(!gridVisible)}
                aria-label="그리드 표시"
              >
                <Icon name="grid" />
              </button>
              <button
                type="button"
                aria-pressed={snapEnabled}
                data-active={snapEnabled}
                onClick={() => setSnapEnabled(!snapEnabled)}
                aria-label="스냅 사용"
              >
                <Icon name="focus" />
              </button>
            </div>
          )}
          {screen === 'editor' && pendingPlacement && placementResolution && (
            <div
              className="placement-prompt"
              data-valid={placementResolution.valid}
              role="group"
              aria-label="모듈 배치 미리보기"
            >
              <span aria-live="polite">
                <strong>{pendingPlacement.name} 배치 미리보기</strong>
                <small>
                  {placementResolution.valid
                    ? placementResolution.guides.length
                      ? `${placementResolution.guides.length}개 스냅 가이드에 맞았습니다.`
                      : '이 위치에 배치할 수 있습니다.'
                    : placementIssueMessage(placementResolution.issues[0])}
                </small>
              </span>
              <button
                className="primary-button"
                disabled={!placementResolution.valid}
                type="button"
                onClick={() => placePendingEntity(placementResolution.transform)}
              >
                이 위치에 배치
              </button>
              <button className="secondary-button" type="button" onClick={cancelEntityPlacement}>
                취소
              </button>
            </div>
          )}
          {screen === 'editor' && performanceVisible && (
            <aside className="performance-overlay" aria-label="개발용 성능 정보">
              <strong>PERFORMANCE</strong>
              <span>
                entities <b>{document.entities.length}</b>
              </span>
              <span>
                fps <b>{performanceSample ? performanceSample.fps.toFixed(1) : '측정 중'}</b>
              </span>
              <span>
                avg frame{' '}
                <b>
                  {performanceSample ? `${performanceSample.averageFrameMs.toFixed(1)} ms` : '—'}
                </b>
              </span>
              <span>
                median frame{' '}
                <b>
                  {performanceSample ? `${performanceSample.medianFrameMs.toFixed(1)} ms` : '—'}
                </b>
              </span>
              <span>
                p95 frame{' '}
                <b>{performanceSample ? `${performanceSample.p95FrameMs.toFixed(1)} ms` : '—'}</b>
              </span>
              <span>
                calls <b>{performanceSample?.drawCalls ?? '—'}</b>
              </span>
              <span>
                triangles{' '}
                <b>{performanceSample ? performanceSample.triangles.toLocaleString() : '—'}</b>
              </span>
              <span>
                long frames <b>{performanceSample?.longFrames ?? '—'}</b>
              </span>
              <span>
                texture memory{' '}
                <b>
                  {performanceSample
                    ? formatPerformanceBytes(performanceSample.textureMemoryBytes)
                    : '측정 중'}
                </b>
              </span>
              <span>
                JS heap{' '}
                <b>
                  {performanceSample
                    ? formatPerformanceBytes(performanceSample.heapBytes)
                    : '측정 중'}
                </b>
              </span>
              <span>
                quality <b>{settings.quality}</b>
              </span>
              <span>
                budget <b>{document.entities.length <= 1000 ? 'OK' : 'OVER'}</b>
              </span>
              <button
                type="button"
                aria-pressed={colliderDebug}
                onClick={() => setColliderDebug(!colliderDebug)}
              >
                colliders {colliderDebug ? 'ON' : 'OFF'}
              </button>
            </aside>
          )}
          {screen === 'play' && <PlayHud />}
        </section>
        {screen === 'editor' && (
          <Inspector
            key={primaryId ?? (selectedIds.length > 1 ? 'multiple-selection' : 'environment')}
          />
        )}
      </div>
      {screen === 'editor' && (
        <footer className="statusbar">
          <div>
            <span className="status-dot" data-status={autosaveStatus} />
            {autosaveStatus === 'saving'
              ? '자동 저장 중'
              : autosaveStatus === 'scheduled'
                ? '변경 대기 중'
                : autosaveStatus === 'error'
                  ? '자동 저장 오류'
                  : autosaveStatus === 'saved'
                    ? '복구본 저장됨'
                    : '편집 가능'}
          </div>
          <div className="status-center">
            <label>
              <span>스냅</span>
              <select
                value={snapSize}
                disabled={!snapEnabled}
                onChange={(event) => setSnapSize(Number(event.target.value))}
              >
                <option value={0.25}>0.25 m</option>
                <option value={0.5}>0.5 m</option>
                <option value={1}>1 m</option>
                <option value={2}>2 m</option>
              </select>
            </label>
            <label>
              <span>좌표</span>
              <select
                value={transformSpace}
                onChange={(event) => setTransformSpace(event.target.value as 'world' | 'local')}
              >
                <option value="world">월드</option>
                <option value="local">로컬</option>
              </select>
            </label>
            <label className="status-toggle">
              <input
                type="checkbox"
                checked={objectSnapEnabled}
                disabled={!snapEnabled}
                onChange={(event) => setObjectSnapEnabled(event.target.checked)}
              />{' '}
              오브젝트 스냅
            </label>
            <span className="axis-toggles" aria-label="Gizmo 축 제한">
              {(['x', 'y', 'z'] as const).map((axis) => (
                <button
                  key={axis}
                  type="button"
                  aria-pressed={transformAxes[axis]}
                  onClick={() => toggleTransformAxis(axis)}
                >
                  {axis.toUpperCase()}
                </button>
              ))}
            </span>
            <span>{selectedIds.length ? `${selectedIds.length}개 선택` : '선택 없음'}</span>
          </div>
          <button
            type="button"
            aria-pressed={performanceVisible}
            onClick={() => setPerformanceVisible(!performanceVisible)}
          >
            성능
          </button>
        </footer>
      )}
      <div className="mobile-editor-message" role="note">
        <Icon name="cube" size={32} />
        <strong>넓은 화면에서 공원을 만들어 주세요</strong>
        <p>
          모바일에서는 프로젝트 열람만 지원하며 편집기는 900px 이상의 화면에 최적화되어 있습니다.
        </p>
      </div>
    </main>
  );
}
