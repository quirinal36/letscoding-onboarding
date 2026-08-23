import { create } from 'zustand';

import { parkAudio } from '../audio';
import {
  createUUID,
  defaultAppearance,
  defaultParams,
  validateLevelDocument,
  type EntityType,
  type LevelDocument,
  type LevelEnvironment,
  type ParkEntity,
  type Transform,
  type UUID,
} from '../domain';
import type { QualityPreset } from '../scene';
import { classifyStorageError } from '../platform';
import {
  AutosaveController,
  IndexedDbStorageAdapter,
  LevelRepository,
  exportLevelToJson,
  importLevelFromJson,
  type LevelSummary,
  type ThumbnailMetadata,
  type AutosaveStatus,
  type CorruptLevelSummary,
} from '../storage';
import type { EditorTool } from '../state';
import { compileLevelColliders, validateSpawnPoint } from '../play';
import { DEFAULT_KEY_BINDINGS, type KeyBindings } from '../controls';
import { placementIssueMessage, resolveParkEntityPlacement } from './placement';
import { createStarterPark } from './starterPark';

const repository = new LevelRepository(new IndexedDbStorageAdapter());
const HISTORY_LIMIT = 100;
const SETTINGS_KEY = 'pastel-park-creator:settings-v1';

interface DocumentCommand {
  readonly label: string;
  readonly before: LevelDocument;
  readonly after: LevelDocument;
}

function storageFailureMessage(error: unknown, operation: string): string {
  const classified = classifyStorageError(error);
  switch (classified.kind) {
    case 'quota-exceeded':
      return `${operation}에 실패했습니다. 브라우저 저장 공간을 비운 뒤 다시 시도하고, 먼저 JSON 사본을 내보내 주세요.`;
    case 'permission-denied':
      return `${operation}에 실패했습니다. 이 사이트의 저장 권한을 허용한 뒤 다시 시도해 주세요.`;
    case 'unavailable':
      return `${operation}에 실패했습니다. 시크릿 모드를 종료하거나 브라우저 저장소를 다시 열어 주세요.`;
    case 'transient':
      return `${operation} 중 일시적인 저장 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.`;
    case 'invalid-data':
      return `${operation}할 데이터가 올바르지 않습니다. JSON 사본을 내보낸 뒤 문제 항목을 확인해 주세요.`;
    case 'incompatible-version':
      return `${operation}에 실패했습니다. 다른 탭을 닫고 페이지를 새로고침해 주세요.`;
    case 'unknown':
      return `${operation}에 실패했습니다. 현재 편집 내용은 메모리에 남아 있으니 JSON 사본을 내보내 주세요.`;
  }
}

const initialReducedMotion =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const defaultSettings: AppSettings = {
  quality: 'medium',
  reducedMotion: initialReducedMotion,
  cameraSensitivity: 1,
  cameraDistance: 5.4,
  cameraFov: 52,
  invertY: false,
  bindings: DEFAULT_KEY_BINDINGS,
};

function loadSettings(): AppSettings {
  if (typeof localStorage === 'undefined') return defaultSettings;
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
    if (typeof raw !== 'object' || raw === null) return defaultSettings;
    const value = raw as Record<string, unknown>;
    const quality = ['low', 'medium', 'high'].includes(String(value.quality))
      ? (value.quality as QualityPreset)
      : defaultSettings.quality;
    const bindingsValue =
      typeof value.bindings === 'object' && value.bindings !== null
        ? (value.bindings as Record<string, unknown>)
        : {};
    const bindings = Object.fromEntries(
      (Object.keys(DEFAULT_KEY_BINDINGS) as (keyof KeyBindings)[]).map((action) => [
        action,
        typeof bindingsValue[action] === 'string'
          ? bindingsValue[action]
          : DEFAULT_KEY_BINDINGS[action],
      ]),
    ) as unknown as KeyBindings;
    return {
      quality,
      reducedMotion:
        typeof value.reducedMotion === 'boolean'
          ? value.reducedMotion
          : defaultSettings.reducedMotion,
      cameraSensitivity:
        typeof value.cameraSensitivity === 'number' &&
        Number.isFinite(value.cameraSensitivity) &&
        value.cameraSensitivity >= 0.6 &&
        value.cameraSensitivity <= 1.6
          ? value.cameraSensitivity
          : defaultSettings.cameraSensitivity,
      cameraDistance:
        typeof value.cameraDistance === 'number' &&
        Number.isFinite(value.cameraDistance) &&
        value.cameraDistance >= 3.5 &&
        value.cameraDistance <= 8
          ? value.cameraDistance
          : defaultSettings.cameraDistance,
      cameraFov:
        typeof value.cameraFov === 'number' &&
        Number.isFinite(value.cameraFov) &&
        value.cameraFov >= 42 &&
        value.cameraFov <= 70
          ? value.cameraFov
          : defaultSettings.cameraFov,
      invertY: typeof value.invertY === 'boolean' ? value.invertY : defaultSettings.invertY,
      bindings,
    };
  } catch {
    return defaultSettings;
  }
}

function persistSettings(settings: AppSettings): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Project persistence remains independent from non-critical preferences.
  }
}

const initialTransform = (index: number): Transform => ({
  position: { x: (index % 4) * 1.5 - 2.25, y: 0.36, z: Math.floor(index / 4) * 1.5 - 1.5 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
});

function createEntity(type: EntityType, index: number): ParkEntity {
  const base = {
    id: createUUID(),
    type,
    name: `새 ${type}`,
    transform: initialTransform(index),
    params: defaultParams(type),
    appearance: defaultAppearance(type),
    order: index,
    visible: true,
    locked: false,
    collision: { enabled: true },
  };
  return base as ParkEntity;
}

function findOpenPlacement(
  entity: ParkEntity,
  document: LevelDocument,
  snapSize: number,
  objectSnapEnabled: boolean,
): ParkEntity | null {
  const step = Math.max(0.5, snapSize);
  const origin = entity.transform.position;
  for (let radius = 0; radius <= 40; radius += 1) {
    for (let x = -radius; x <= radius; x += 1) {
      for (let z = -radius; z <= radius; z += 1) {
        if (radius > 0 && Math.abs(x) !== radius && Math.abs(z) !== radius) continue;
        const transform: Transform = {
          ...entity.transform,
          position: { x: origin.x + x * step, y: origin.y, z: origin.z + z * step },
        };
        const placement = resolveParkEntityPlacement(entity, transform, document, {
          snapEnabled: true,
          gridSize: snapSize,
          objectSnapEnabled,
        });
        if (placement.valid) return { ...entity, transform: placement.transform } as ParkEntity;
      }
    }
  }
  return null;
}

function updateTimestamp(document: LevelDocument): LevelDocument {
  return {
    ...document,
    metadata: { ...document.metadata, updatedAt: new Date().toISOString() },
  };
}

function createImmutableRuntimeSnapshot(document: LevelDocument): LevelDocument {
  const snapshot = structuredClone(document);
  const freeze = (value: unknown): void => {
    if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return;
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  };
  freeze(snapshot);
  return snapshot;
}

function cloneAsNewProject(document: LevelDocument, name: string): LevelDocument {
  const now = new Date().toISOString();
  const idMap = new Map<UUID, UUID>();
  for (const entity of document.entities) idMap.set(entity.id, createUUID());
  return {
    ...structuredClone(document),
    metadata: {
      ...document.metadata,
      id: createUUID(),
      name,
      createdAt: now,
      updatedAt: now,
    },
    entities: document.entities.map((entity) => ({
      ...structuredClone(entity),
      id: idMap.get(entity.id)!,
      ...(entity.parentId ? { parentId: idMap.get(entity.parentId) } : {}),
    })) as ParkEntity[],
  };
}

export type AppScreen = 'gallery' | 'editor' | 'play';

export interface AppSettings {
  quality: QualityPreset;
  reducedMotion: boolean;
  cameraSensitivity: number;
  cameraDistance: number;
  cameraFov: number;
  invertY: boolean;
  bindings: KeyBindings;
}

interface ParkStore {
  initialized: boolean;
  busy: boolean;
  screen: AppScreen;
  document: LevelDocument;
  projects: readonly LevelSummary[];
  corruptProjects: readonly CorruptLevelSummary[];
  selectedIds: readonly UUID[];
  primaryId: UUID | undefined;
  activeTool: EditorTool;
  gridVisible: boolean;
  snapEnabled: boolean;
  objectSnapEnabled: boolean;
  snapSize: number;
  transformSpace: 'world' | 'local';
  transformAxes: Readonly<{ x: boolean; y: boolean; z: boolean }>;
  spawnEditing: boolean;
  pendingPlacement: ParkEntity | undefined;
  revision: number;
  savedRevision: number;
  saveStatus: 'clean' | 'dirty' | 'saving' | 'error';
  autosaveStatus: 'idle' | 'scheduled' | 'saving' | 'saved' | 'error';
  notice: string;
  error: string;
  undoStack: readonly DocumentCommand[];
  redoStack: readonly DocumentCommand[];
  settings: AppSettings;
  prePlaySelection: readonly UUID[];
  prePlayPrimary: UUID | undefined;
  runtimeDocument: LevelDocument | undefined;
  initialize: () => Promise<void>;
  showGallery: () => Promise<void>;
  createProject: (name?: string) => Promise<void>;
  openProject: (id: UUID) => Promise<void>;
  duplicateProject: (id: UUID) => Promise<void>;
  deleteProject: (id: UUID) => Promise<void>;
  exportCorruptProject: (key: string) => Promise<string | null>;
  renameProject: (name: string) => void;
  select: (id: string, additive?: boolean) => void;
  selectAll: () => void;
  clearSelection: () => void;
  setTool: (tool: EditorTool) => void;
  addEntity: (type: EntityType) => void;
  beginEntityPlacement: (type: EntityType) => void;
  placePendingEntity: (transform: Transform) => boolean;
  cancelEntityPlacement: () => void;
  duplicateSelection: () => void;
  deleteSelection: () => void;
  nudgeSelection: (axis: 'x' | 'y' | 'z', direction: -1 | 1, coarse?: boolean) => void;
  updateEntity: (
    id: UUID,
    updater: (entity: ParkEntity) => ParkEntity,
    notice?: string,
    historyGroup?: string,
  ) => void;
  updateEnvironment: (environment: Partial<LevelEnvironment>, historyGroup?: string) => void;
  updateSpawn: (axis: 'x' | 'y' | 'z' | 'yaw', value: number) => void;
  updateSpawnTransform: (position: Transform['position'], yaw: number) => void;
  setGridVisible: (visible: boolean) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setObjectSnapEnabled: (enabled: boolean) => void;
  setSnapSize: (size: number) => void;
  setTransformSpace: (space: 'world' | 'local') => void;
  toggleTransformAxis: (axis: 'x' | 'y' | 'z') => void;
  setSpawnEditing: (editing: boolean) => void;
  undo: () => void;
  redo: () => void;
  save: (thumbnail?: ThumbnailMetadata) => Promise<void>;
  importJson: (json: string) => Promise<boolean>;
  exportJson: () => string | null;
  enterPlay: () => void;
  exitPlay: () => void;
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  setBinding: (action: keyof KeyBindings, code: string) => void;
  resetBindings: () => void;
  setNotice: (notice: string) => void;
  clearMessages: () => void;
}

const autosave = new AutosaveController(repository, {
  delayMs: 900,
  onStatusChange: publishAutosaveStatus,
});

export const useParkStore = create<ParkStore>((set, get) => {
  let coalescedHistory:
    { readonly group: string; readonly revision: number; readonly changedAt: number } | undefined;

  const refreshProjects = async () => {
    const listed = await repository.list();
    set({ projects: listed.levels, corruptProjects: listed.skipped });
    if (listed.skipped.length) {
      set({ error: `손상되어 건너뛴 프로젝트가 ${listed.skipped.length}개 있습니다.` });
    }
  };

  const persistCurrentBeforeLeave = async () => {
    while (true) {
      await autosave.flush();
      const state = get();
      if (state.revision === state.savedRevision && state.saveStatus === 'clean') {
        autosave.cancel();
        return;
      }
      const projectId = state.document.metadata.id;
      const revision = state.revision;
      const thumbnail = state.projects.find((project) => project.id === projectId)?.thumbnail;
      await repository.save(state.document, {
        revision,
        ...(thumbnail ? { thumbnail } : {}),
      });
      const current = get();
      if (current.document.metadata.id !== projectId) continue;
      if (current.revision !== revision) continue;
      autosave.cancel();
      set({
        savedRevision: revision,
        saveStatus: 'clean',
        notice: '이동하기 전에 최신 편집 내용을 저장했습니다.',
      });
      return;
    }
  };

  const commit = (nextDocument: LevelDocument, notice: string, historyGroup?: string): boolean => {
    const state = get();
    const document = updateTimestamp(nextDocument);
    const validated = validateLevelDocument(document);
    if (!validated.ok) {
      set({
        error: `변경할 수 없습니다: ${validated.issues[0]?.message ?? '유효하지 않은 값입니다.'}`,
      });
      parkAudio.playEffect('warning');
      return false;
    }
    const revision = state.revision + 1;
    const now = Date.now();
    const coalesces =
      historyGroup !== undefined &&
      coalescedHistory?.group === historyGroup &&
      coalescedHistory.revision === state.revision &&
      now - coalescedHistory.changedAt <= 1_000;
    const ids = new Set(document.entities.map((entity) => entity.id));
    const selectedIds = state.selectedIds.filter((id) => ids.has(id));
    const previousCommand = state.undoStack.at(-1);
    const command: DocumentCommand = {
      label: notice,
      before: state.document,
      after: document,
    };
    const undoStack = coalesces
      ? previousCommand
        ? [...state.undoStack.slice(0, -1), { ...previousCommand, label: notice, after: document }]
        : [command]
      : [...state.undoStack, command].slice(-HISTORY_LIMIT);
    set({
      document,
      revision,
      saveStatus: 'dirty',
      notice,
      error: '',
      undoStack,
      redoStack: [],
      selectedIds,
      ...(state.primaryId && ids.has(state.primaryId) ? {} : { primaryId: undefined }),
    });
    coalescedHistory = historyGroup ? { group: historyGroup, revision, changedAt: now } : undefined;
    const scheduled = autosave.schedule(document, { revision });
    if (!scheduled.ok)
      set({ error: scheduled.issues[0]?.message ?? '자동 저장을 예약하지 못했습니다.' });
    return true;
  };

  return {
    initialized: false,
    busy: false,
    screen: 'editor',
    document: createStarterPark(),
    projects: [],
    corruptProjects: [],
    selectedIds: [],
    primaryId: undefined,
    activeTool: 'select',
    gridVisible: true,
    snapEnabled: true,
    objectSnapEnabled: true,
    snapSize: 0.5,
    transformSpace: 'world',
    transformAxes: { x: true, y: true, z: true },
    spawnEditing: false,
    pendingPlacement: undefined,
    revision: 0,
    savedRevision: 0,
    saveStatus: 'clean',
    autosaveStatus: 'idle',
    notice: '파스텔 공원을 불러왔습니다.',
    error: '',
    undoStack: [],
    redoStack: [],
    settings: loadSettings(),
    prePlaySelection: [],
    prePlayPrimary: undefined,
    runtimeDocument: undefined,

    initialize: async () => {
      if (get().initialized) return;
      set({ busy: true });
      try {
        const listed = await repository.list();
        if (listed.levels.length === 0) {
          const document = get().document;
          await repository.save(document, { revision: 0 });
          const refreshed = await repository.list();
          set({ projects: refreshed.levels, corruptProjects: refreshed.skipped });
        } else {
          set({ projects: listed.levels, corruptProjects: listed.skipped });
        }
        set({ initialized: true, busy: false });
      } catch (error) {
        set({
          initialized: true,
          busy: false,
          error: storageFailureMessage(error, '브라우저 저장소 열기'),
        });
        parkAudio.playEffect('warning');
      }
    },

    showGallery: async () => {
      set({ busy: true });
      try {
        await persistCurrentBeforeLeave();
        await refreshProjects();
        set({
          screen: 'gallery',
          selectedIds: [],
          primaryId: undefined,
          spawnEditing: false,
          pendingPlacement: undefined,
          busy: false,
        });
      } catch (error) {
        set({ busy: false, error: storageFailureMessage(error, '프로젝트 목록 불러오기') });
        parkAudio.playEffect('warning');
      }
    },

    createProject: async (name = '새 파스텔 공원') => {
      const document = createStarterPark(name);
      coalescedHistory = undefined;
      set({ busy: true });
      try {
        await repository.save(document, { revision: 0 });
        await refreshProjects();
        set({
          document,
          screen: 'editor',
          selectedIds: [],
          primaryId: undefined,
          spawnEditing: false,
          pendingPlacement: undefined,
          undoStack: [],
          redoStack: [],
          revision: 0,
          savedRevision: 0,
          saveStatus: 'clean',
          notice: '새 공원을 만들었습니다.',
          busy: false,
        });
      } catch (error) {
        set({ busy: false, error: storageFailureMessage(error, '새 공원 저장') });
        parkAudio.playEffect('warning');
      }
    },

    openProject: async (id) => {
      set({ busy: true });
      try {
        const result = await repository.load(id);
        if (result.status === 'loaded' || result.status === 'recovered') {
          coalescedHistory = undefined;
          set({
            document: result.record.document,
            revision: result.record.revision,
            savedRevision: result.status === 'loaded' ? result.record.revision : 0,
            screen: 'editor',
            selectedIds: [],
            primaryId: undefined,
            spawnEditing: false,
            pendingPlacement: undefined,
            undoStack: [],
            redoStack: [],
            saveStatus: result.status === 'recovered' ? 'dirty' : 'clean',
            notice:
              result.status === 'recovered'
                ? '더 최신인 자동 저장본을 복구했습니다. 확인 후 저장해 주세요.'
                : (result.warnings.find((warning) => warning.path.endsWith('/schemaVersion'))
                    ?.message ?? '공원을 열었습니다.'),
            error: '',
            busy: false,
          });
        } else {
          set({
            busy: false,
            error:
              result.status === 'corrupt'
                ? `프로젝트가 손상되었습니다: ${result.issues[0]?.message ?? '알 수 없는 오류'}`
                : '프로젝트를 찾을 수 없습니다.',
          });
          parkAudio.playEffect('warning');
        }
      } catch (error) {
        set({ busy: false, error: storageFailureMessage(error, '프로젝트 불러오기') });
        parkAudio.playEffect('warning');
      }
    },

    duplicateProject: async (id) => {
      try {
        const result = await repository.load(id);
        if (result.status !== 'loaded' && result.status !== 'recovered') {
          set({ error: '복제할 프로젝트를 불러오지 못했습니다.' });
          parkAudio.playEffect('warning');
          return;
        }
        const copy = cloneAsNewProject(
          result.record.document,
          `${result.record.document.metadata.name} 복사본`,
        );
        await repository.save(copy, { revision: 0 });
        await refreshProjects();
        set({ notice: '프로젝트를 복제했습니다.' });
        parkAudio.playEffect('place', '프로젝트 복제 완료');
      } catch (error) {
        set({ error: storageFailureMessage(error, '프로젝트 복제') });
        parkAudio.playEffect('warning');
      }
    },

    deleteProject: async (id) => {
      try {
        await repository.delete(id);
        await refreshProjects();
        set({ notice: '프로젝트를 삭제했습니다.' });
        parkAudio.playEffect('remove', '프로젝트 삭제 완료');
      } catch (error) {
        set({ error: storageFailureMessage(error, '프로젝트 삭제') });
        parkAudio.playEffect('warning');
      }
    },

    exportCorruptProject: async (key) => {
      try {
        const json = await repository.exportRaw(key);
        if (!json) set({ error: '보존된 원본 저장 레코드를 찾을 수 없습니다.' });
        return json;
      } catch (error) {
        set({ error: storageFailureMessage(error, '손상 프로젝트 원본 내보내기') });
        return null;
      }
    },

    renameProject: (name) => {
      const trimmed = name.trim();
      if (!trimmed || trimmed === get().document.metadata.name) return;
      commit(
        { ...get().document, metadata: { ...get().document.metadata, name: trimmed } },
        '공원 이름을 바꿨습니다.',
      );
    },

    select: (id, additive = false) => {
      const entity = get().document.entities.find((candidate) => candidate.id === id);
      if (!entity) return;
      if (additive) {
        const current = get().selectedIds;
        const selectedIds = current.includes(entity.id)
          ? current.filter((selected) => selected !== entity.id)
          : [...current, entity.id];
        set({
          selectedIds,
          primaryId: current.includes(entity.id) ? selectedIds.at(-1) : entity.id,
          spawnEditing: false,
          pendingPlacement: undefined,
          notice: selectedIds.length ? `${selectedIds.length}개 모듈 선택` : '선택 해제',
        });
      } else {
        set({
          selectedIds: [entity.id],
          primaryId: entity.id,
          spawnEditing: false,
          pendingPlacement: undefined,
          notice: `${entity.name} 선택`,
        });
      }
    },

    clearSelection: () => set({ selectedIds: [], primaryId: undefined, notice: '선택 해제' }),
    selectAll: () => {
      const selectedIds = get()
        .document.entities.filter((entity) => entity.visible)
        .map((entity) => entity.id);
      set({
        selectedIds,
        primaryId: selectedIds.at(-1),
        spawnEditing: false,
        pendingPlacement: undefined,
        notice: `${selectedIds.length}개 모듈 전체 선택`,
      });
    },
    setTool: (activeTool) => set({ activeTool, notice: `${activeTool} 도구` }),

    addEntity: (type) => {
      const state = get();
      const candidate = createEntity(type, state.document.entities.length);
      const entity = findOpenPlacement(
        candidate,
        state.document,
        state.snapSize,
        state.objectSnapEnabled,
      );
      if (!entity) {
        set({ error: '배치할 빈 공간을 찾지 못했습니다. 기존 모듈을 옮긴 뒤 다시 시도해 주세요.' });
        parkAudio.playEffect('warning');
        return;
      }
      if (
        !commit(
          { ...state.document, entities: [...state.document.entities, entity] },
          `${entity.name} 추가`,
        )
      )
        return;
      set({ selectedIds: [entity.id], primaryId: entity.id, activeTool: 'move' });
      parkAudio.playEffect('place');
    },

    beginEntityPlacement: (type) => {
      const state = get();
      const candidate = createEntity(type, state.document.entities.length);
      const placement = findOpenPlacement(
        candidate,
        state.document,
        state.snapSize,
        state.objectSnapEnabled,
      );
      if (!placement) {
        set({ error: '배치 미리보기를 놓을 빈 공간을 찾지 못했습니다.' });
        parkAudio.playEffect('warning');
        return;
      }
      set({
        pendingPlacement: placement,
        selectedIds: [],
        primaryId: undefined,
        spawnEditing: false,
        notice: '포인터로 위치를 정한 뒤 클릭하거나 “이 위치에 배치”를 눌러 주세요.',
        error: '',
      });
    },

    placePendingEntity: (transform) => {
      const state = get();
      if (!state.pendingPlacement) return false;
      const candidate = { ...state.pendingPlacement, transform } as ParkEntity;
      const placement = resolveParkEntityPlacement(candidate, transform, state.document, {
        snapEnabled: state.snapEnabled,
        gridSize: state.snapSize,
        objectSnapEnabled: state.objectSnapEnabled,
      });
      if (!placement.valid) {
        set({
          error: `배치할 수 없습니다: ${placementIssueMessage(placement.issues[0])}`,
        });
        parkAudio.playEffect('warning');
        return false;
      }
      const entity = {
        ...candidate,
        order: state.document.entities.length,
        transform: placement.transform,
      } as ParkEntity;
      if (
        !commit(
          { ...state.document, entities: [...state.document.entities, entity] },
          `${entity.name} 배치`,
        )
      ) {
        return false;
      }
      set({
        pendingPlacement: undefined,
        selectedIds: [entity.id],
        primaryId: entity.id,
        activeTool: 'move',
      });
      parkAudio.playEffect('place', `${entity.name} 배치 완료`);
      return true;
    },

    cancelEntityPlacement: () => {
      if (!get().pendingPlacement) return;
      set({ pendingPlacement: undefined, notice: '모듈 배치를 취소했습니다.', error: '' });
    },

    duplicateSelection: () => {
      const state = get();
      const selected = state.document.entities.filter(
        (entity) => state.selectedIds.includes(entity.id) && !entity.locked,
      );
      if (!selected.length) {
        if (state.selectedIds.length) {
          set({ notice: '잠긴 모듈은 복제할 수 없습니다.' });
          parkAudio.playEffect('warning');
        }
        return;
      }
      const copies: ParkEntity[] = [];
      for (const [index, entity] of selected.entries()) {
        const { parentId: omittedParentId, ...copy } = structuredClone(entity);
        void omittedParentId;
        const candidate = {
          ...copy,
          id: createUUID(),
          name: `${entity.name} 복사본`,
          order: state.document.entities.length + index,
          transform: {
            ...entity.transform,
            position: {
              ...entity.transform.position,
              x: entity.transform.position.x + state.snapSize,
              z: entity.transform.position.z + state.snapSize,
            },
          },
        } as ParkEntity;
        const documentWithCopies = {
          ...state.document,
          entities: [...state.document.entities, ...copies],
        };
        const placed = findOpenPlacement(
          candidate,
          documentWithCopies,
          state.snapSize,
          state.objectSnapEnabled,
        );
        if (placed) copies.push(placed);
      }
      if (!copies.length) {
        set({ error: '복제본을 놓을 빈 공간을 찾지 못했습니다.' });
        parkAudio.playEffect('warning');
        return;
      }
      if (
        !commit(
          { ...state.document, entities: [...state.document.entities, ...copies] },
          `${copies.length}개 모듈 복제`,
        )
      )
        return;
      set({ selectedIds: copies.map((entity) => entity.id), primaryId: copies.at(-1)?.id });
      parkAudio.playEffect('place', `${copies.length}개 모듈 복제 완료`);
    },

    deleteSelection: () => {
      const state = get();
      const selected = new Set(
        state.document.entities
          .filter((entity) => state.selectedIds.includes(entity.id) && !entity.locked)
          .map((entity) => entity.id),
      );
      if (!selected.size) {
        if (state.selectedIds.length) {
          set({ notice: '잠긴 모듈은 삭제할 수 없습니다.' });
          parkAudio.playEffect('warning');
        }
        return;
      }
      commit(
        {
          ...state.document,
          entities: state.document.entities.filter((entity) => !selected.has(entity.id)),
        },
        `${selected.size}개 모듈 삭제`,
      );
      set({ selectedIds: [], primaryId: undefined });
      parkAudio.playEffect('remove', `${selected.size}개 모듈 삭제 완료`);
    },

    nudgeSelection: (axis, direction, coarse = false) => {
      const state = get();
      const movable = state.document.entities.filter(
        (entity) => state.selectedIds.includes(entity.id) && !entity.locked,
      );
      if (!movable.length) return;
      const distance = state.snapSize * direction * (coarse ? 4 : 1);
      const movedById = new Map<UUID, ParkEntity>();
      for (const entity of movable) {
        const candidateTransform: Transform = {
          ...entity.transform,
          position: {
            ...entity.transform.position,
            [axis]: entity.transform.position[axis] + distance,
          },
        };
        const placement = resolveParkEntityPlacement(entity, candidateTransform, state.document, {
          snapEnabled: state.snapEnabled,
          gridSize: state.snapSize,
          objectSnapEnabled: state.objectSnapEnabled,
          ignoreIds: movable.map((item) => item.id),
        });
        if (!placement.valid) {
          set({ error: `이동할 수 없습니다: ${placementIssueMessage(placement.issues[0])}` });
          parkAudio.playEffect('warning');
          return;
        }
        movedById.set(entity.id, { ...entity, transform: placement.transform } as ParkEntity);
      }
      commit(
        {
          ...state.document,
          entities: state.document.entities.map((entity) => movedById.get(entity.id) ?? entity),
        },
        `${movable.length}개 모듈 키보드 이동`,
        `keyboard-nudge:${[...movedById.keys()].sort().join(',')}`,
      );
    },

    updateEntity: (id, updater, notice = '모듈 변경', historyGroup) => {
      const state = get();
      let blockedByLock = false;
      let blockedPlacement = '';
      const entities = state.document.entities.map((entity) => {
        if (entity.id !== id) return entity;
        const updated = updater(entity);
        if (entity.locked && updated.locked !== false) {
          blockedByLock = true;
          return entity;
        }
        if (updated.transform !== entity.transform || updated.params !== entity.params) {
          const placement = resolveParkEntityPlacement(updated, updated.transform, state.document, {
            snapEnabled: state.snapEnabled,
            gridSize: state.snapSize,
            objectSnapEnabled: state.objectSnapEnabled,
          });
          if (!placement.valid) {
            blockedPlacement = placementIssueMessage(placement.issues[0]);
            return entity;
          }
          return { ...updated, transform: placement.transform } as ParkEntity;
        }
        return updated;
      });
      if (blockedByLock) {
        set({ notice: '잠긴 모듈은 먼저 잠금을 해제해야 편집할 수 있습니다.' });
        parkAudio.playEffect('warning');
        return;
      }
      if (blockedPlacement) {
        set({ error: `배치할 수 없습니다: ${blockedPlacement}` });
        parkAudio.playEffect('warning');
        return;
      }
      commit({ ...state.document, entities }, notice, historyGroup);
    },

    updateEnvironment: (environment, historyGroup) => {
      commit(
        { ...get().document, environment: { ...get().document.environment, ...environment } },
        '환경 설정 변경',
        historyGroup,
      );
    },

    updateSpawn: (axis, value) => {
      const state = get();
      const spawn =
        axis === 'yaw'
          ? { ...state.document.spawn, yaw: value }
          : {
              ...state.document.spawn,
              position: { ...state.document.spawn.position, [axis]: value },
            };
      commit({ ...state.document, spawn }, '체험 시작 지점 변경', `spawn:${axis}`);
    },

    updateSpawnTransform: (position, yaw) => {
      const state = get();
      commit({ ...state.document, spawn: { position, yaw } }, '뷰포트에서 체험 시작 지점 변경');
    },

    setGridVisible: (gridVisible) => set({ gridVisible }),
    setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
    setObjectSnapEnabled: (objectSnapEnabled) => set({ objectSnapEnabled }),
    setSnapSize: (snapSize) => set({ snapSize: Math.min(4, Math.max(0.1, snapSize)) }),
    setTransformSpace: (transformSpace) => set({ transformSpace }),
    toggleTransformAxis: (axis) =>
      set((state) => ({
        transformAxes: {
          ...state.transformAxes,
          [axis]: !state.transformAxes[axis],
        },
      })),
    setSpawnEditing: (spawnEditing) => {
      set({
        spawnEditing,
        pendingPlacement: undefined,
        ...(spawnEditing ? { selectedIds: [], primaryId: undefined } : {}),
        notice: spawnEditing
          ? '뷰포트에서 시작 지점을 이동하거나 회전할 수 있습니다.'
          : '시작 지점 편집을 마쳤습니다.',
      });
    },

    undo: () => {
      const state = get();
      const command = state.undoStack.at(-1);
      if (!command) return;
      const previous = command.before;
      coalescedHistory = undefined;
      const previousIds = new Set(previous.entities.map((entity) => entity.id));
      const selectedIds = state.selectedIds.filter((id) => previousIds.has(id));
      set({
        document: previous,
        selectedIds,
        primaryId:
          state.primaryId && previousIds.has(state.primaryId)
            ? state.primaryId
            : selectedIds.at(-1),
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [command, ...state.redoStack].slice(0, HISTORY_LIMIT),
        revision: state.revision + 1,
        saveStatus: 'dirty',
        notice: '실행 취소',
      });
      autosave.schedule(previous, { revision: state.revision + 1 });
    },

    redo: () => {
      const state = get();
      const command = state.redoStack[0];
      if (!command) return;
      const next = command.after;
      coalescedHistory = undefined;
      const nextIds = new Set(next.entities.map((entity) => entity.id));
      const selectedIds = state.selectedIds.filter((id) => nextIds.has(id));
      set({
        document: next,
        selectedIds,
        primaryId:
          state.primaryId && nextIds.has(state.primaryId) ? state.primaryId : selectedIds.at(-1),
        undoStack: [...state.undoStack, command].slice(-HISTORY_LIMIT),
        redoStack: state.redoStack.slice(1),
        revision: state.revision + 1,
        saveStatus: 'dirty',
        notice: '다시 실행',
      });
      autosave.schedule(next, { revision: state.revision + 1 });
    },

    save: async (thumbnail) => {
      const state = get();
      const savingProjectId = state.document.metadata.id;
      const savingRevision = state.revision;
      set({ saveStatus: 'saving' });
      try {
        await repository.save(state.document, {
          revision: savingRevision,
          ...(thumbnail ? { thumbnail } : {}),
        });
        await refreshProjects();
        const current = get();
        if (
          current.document.metadata.id === savingProjectId &&
          current.revision === savingRevision
        ) {
          set({
            savedRevision: savingRevision,
            saveStatus: 'clean',
            notice: '안전하게 저장했습니다.',
          });
        } else if (current.document.metadata.id === savingProjectId) {
          set({
            savedRevision: savingRevision,
            saveStatus: 'dirty',
            notice: '저장 중 생긴 새 변경은 자동 저장 중입니다.',
          });
        }
        parkAudio.playEffect('save');
      } catch (error) {
        set({ saveStatus: 'error', error: storageFailureMessage(error, '공원 저장') });
        parkAudio.playEffect('warning');
      }
    },

    importJson: async (json) => {
      const imported = importLevelFromJson(json);
      if (!imported.ok) {
        set({ error: imported.issues[0]?.message ?? 'JSON 문서를 가져오지 못했습니다.' });
        return false;
      }
      const document = cloneAsNewProject(
        imported.document,
        `${imported.document.metadata.name} 가져옴`,
      );
      try {
        await repository.save(document, { revision: 0 });
        coalescedHistory = undefined;
        set({
          document,
          screen: 'editor',
          revision: 0,
          savedRevision: 0,
          selectedIds: [],
          primaryId: undefined,
          spawnEditing: false,
          pendingPlacement: undefined,
          undoStack: [],
          redoStack: [],
          saveStatus: 'clean',
          notice: imported.migrations.length
            ? '이전 문서를 변환해 가져왔습니다.'
            : '공원을 가져왔습니다.',
          error: '',
        });
        await refreshProjects();
        parkAudio.playEffect('place', '공원 가져오기 완료');
        return true;
      } catch (error) {
        set({ error: storageFailureMessage(error, '가져온 공원 저장') });
        parkAudio.playEffect('warning');
        return false;
      }
    },

    exportJson: () => {
      const result = exportLevelToJson(get().document);
      if (!result.ok) {
        set({ error: result.issues[0]?.message ?? '문서를 내보내지 못했습니다.' });
        return null;
      }
      set({ notice: 'JSON 내보내기 파일을 만들었습니다.' });
      return result.json;
    },

    enterPlay: () => {
      const state = get();
      if (!state.document.entities.length) {
        set({ error: '체험하려면 먼저 공원 모듈을 하나 이상 배치하세요.' });
        parkAudio.playEffect('warning');
        return;
      }
      const checked = validateLevelDocument(state.document);
      if (!checked.ok) {
        set({ error: `체험을 시작할 수 없습니다: ${checked.issues[0]?.message ?? '문서 오류'}` });
        parkAudio.playEffect('warning');
        return;
      }
      const runtimeDocument = createImmutableRuntimeSnapshot(checked.value);
      const spawn = validateSpawnPoint(
        runtimeDocument.spawn.position,
        compileLevelColliders(runtimeDocument.entities),
      );
      if (!spawn.valid) {
        set({ error: spawn.message });
        parkAudio.playEffect('warning');
        return;
      }
      set({
        screen: 'play',
        runtimeDocument,
        prePlaySelection: state.selectedIds,
        prePlayPrimary: state.primaryId,
        selectedIds: [],
        primaryId: undefined,
        spawnEditing: false,
        pendingPlacement: undefined,
        notice: '체험 모드 시작',
      });
      parkAudio.playEffect('mode-enter');
    },
    exitPlay: () =>
      set({
        screen: 'editor',
        runtimeDocument: undefined,
        selectedIds: get().prePlaySelection,
        primaryId: get().prePlayPrimary,
        notice: '편집 화면과 이전 선택으로 돌아왔습니다.',
      }),

    setSetting: (key, value) => {
      set((state) => {
        const settings = { ...state.settings, [key]: value };
        persistSettings(settings);
        return { settings };
      });
    },
    setBinding: (action, code) => {
      set((state) => {
        const settings = {
          ...state.settings,
          bindings: { ...state.settings.bindings, [action]: code },
        };
        persistSettings(settings);
        return { settings, notice: '조작 키를 변경했습니다.' };
      });
    },
    resetBindings: () => {
      set((state) => {
        const settings = { ...state.settings, bindings: DEFAULT_KEY_BINDINGS };
        persistSettings(settings);
        return { settings, notice: '기본 조작 키로 되돌렸습니다.' };
      });
    },
    setNotice: (notice) => set({ notice }),
    clearMessages: () => set({ notice: '', error: '' }),
  };
});

function publishAutosaveStatus(status: AutosaveStatus): void {
  useParkStore.setState({ autosaveStatus: status.state });
  if (status.state === 'error') {
    useParkStore.setState({
      error: storageFailureMessage(status.error, '자동 저장'),
      saveStatus: 'error',
    });
    parkAudio.playEffect('warning');
  }
}
