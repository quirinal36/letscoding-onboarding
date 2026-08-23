import { validateLevelDocument, type LevelDocument, type UUID } from '../domain';
import type { EditorSelection, EditorState, EnterRuntimeResult, RuntimeState } from './types';

const DEFAULT_VIEWPORT: EditorState['viewport'] = {
  cameraTarget: { x: 0, y: 0, z: 0 },
  distance: 18,
  yaw: 45,
  pitch: 42,
  gridVisible: true,
  snapEnabled: true,
  snapSize: 0.5,
};

export function createEditorState(document: LevelDocument): EditorState {
  return {
    mode: 'editor',
    document,
    revision: 0,
    lastSavedRevision: 0,
    selection: { ids: [] },
    activeTool: 'select',
    viewport: DEFAULT_VIEWPORT,
    history: { undoCount: 0, redoCount: 0 },
    saveStatus: 'clean',
    saveError: undefined,
  };
}

function reconcileSelection(selection: EditorSelection, document: LevelDocument): EditorSelection {
  const available = new Set(document.entities.map((entity) => entity.id));
  const ids = selection.ids.filter((id) => available.has(id));
  const primaryId = selection.primaryId;
  return {
    ids,
    ...(primaryId && available.has(primaryId) ? { primaryId } : {}),
  };
}

/** Pure document replacement used by reducers/stores after an edit command. */
export function updateEditorDocument(state: EditorState, document: LevelDocument): EditorState {
  return {
    ...state,
    document,
    revision: state.revision + 1,
    selection: reconcileSelection(state.selection, document),
    history: { undoCount: state.history.undoCount + 1, redoCount: 0 },
    saveStatus: 'dirty',
    saveError: undefined,
  };
}

export function selectEntities(
  state: EditorState,
  ids: readonly UUID[],
  primaryId?: UUID,
): EditorState {
  const selection = reconcileSelection(
    { ids: Array.from(new Set(ids)), ...(primaryId ? { primaryId } : {}) },
    state.document,
  );
  return { ...state, selection };
}

export function markEditorSaving(state: EditorState): EditorState {
  return { ...state, saveStatus: 'saving', saveError: undefined };
}

export function markEditorSaved(state: EditorState, revision = state.revision): EditorState {
  // A stale completion must not mark newer edits clean.
  return {
    ...state,
    lastSavedRevision: Math.max(state.lastSavedRevision, revision),
    saveStatus: revision >= state.revision ? 'clean' : 'dirty',
    saveError: undefined,
  };
}

export function markEditorSaveFailed(state: EditorState, error: unknown): EditorState {
  const message = error instanceof Error ? error.message : String(error);
  return { ...state, saveStatus: 'error', saveError: message };
}

/**
 * Validates and reconstructs the document before play. The resulting runtime
 * snapshot shares no entity/environment objects with mutable UI inputs.
 */
export function enterRuntime(
  editor: EditorState,
  startedAt = new Date().toISOString(),
): EnterRuntimeResult {
  const checked = validateLevelDocument(editor.document);
  if (!checked.ok) return { ok: false, issues: checked.issues };
  const document = checked.value;
  return {
    ok: true,
    state: {
      mode: 'runtime',
      level: {
        documentId: document.metadata.id,
        sourceRevision: editor.revision,
        environment: document.environment,
        spawn: document.spawn,
        entities: document.entities,
      },
      player: {
        position: document.spawn.position,
        yaw: document.spawn.yaw,
        velocity: { x: 0, y: 0, z: 0 },
        grounded: false,
      },
      startedAt,
      paused: false,
    },
  };
}

export function isEditorState(state: EditorState | RuntimeState): state is EditorState {
  return state.mode === 'editor';
}

export function isRuntimeState(state: EditorState | RuntimeState): state is RuntimeState {
  return state.mode === 'runtime';
}
