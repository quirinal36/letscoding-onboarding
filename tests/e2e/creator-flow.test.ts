import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createStarterPark, useParkStore } from '../../src/application';
import { createEmptyLevelDocument } from '../../src/domain';
import { LevelRepository } from '../../src/storage';

const initialState = useParkStore.getInitialState();

describe('Creator MVP headless end-to-end flow', () => {
  beforeEach(() => {
    useParkStore.setState({ ...initialState, initialized: false }, true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates, edits, undoes, saves, reloads, exports, and imports a park', async () => {
    await useParkStore.getState().initialize();
    const originalCount = useParkStore.getState().document.entities.length;

    useParkStore.getState().addEntity('path');
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 1);
    useParkStore.getState().undo();
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount);
    useParkStore.getState().redo();
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 1);

    const savedId = useParkStore.getState().document.metadata.id;
    await useParkStore.getState().save();
    expect(useParkStore.getState().saveStatus).toBe('clean');

    useParkStore.setState({ document: createStarterPark('메모리 대체본') });
    await useParkStore.getState().openProject(savedId);
    expect(useParkStore.getState().document.metadata.id).toBe(savedId);
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 1);

    const exported = useParkStore.getState().exportJson();
    expect(exported).not.toBeNull();
    expect(await useParkStore.getState().importJson(exported!)).toBe(true);
    expect(useParkStore.getState().document.metadata.id).not.toBe(savedId);
    expect(useParkStore.getState().document.metadata.name).toMatch(/가져옴/u);
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 1);
  });

  it('preserves the current document and exposes an error when imported JSON is corrupt', async () => {
    const currentDocument = useParkStore.getState().document;
    const currentRevision = useParkStore.getState().revision;

    await expect(useParkStore.getState().importJson('{"schemaVersion":')).resolves.toBe(false);

    const state = useParkStore.getState();
    expect(state.document).toBe(currentDocument);
    expect(state.revision).toBe(currentRevision);
    expect(state.error).not.toBe('');
  });

  it('keeps the in-memory document exportable after the repository rejects a manual save', async () => {
    const currentDocument = useParkStore.getState().document;
    vi.spyOn(LevelRepository.prototype, 'save').mockRejectedValueOnce(
      new Error('simulated persistent storage failure'),
    );

    await useParkStore.getState().save();

    const failedState = useParkStore.getState();
    expect(failedState.saveStatus).toBe('error');
    expect(failedState.error).toMatch(/JSON 사본을 내보내/u);
    expect(failedState.document).toBe(currentDocument);

    const exported = failedState.exportJson();
    expect(exported).not.toBeNull();
    expect(JSON.parse(exported!)).toEqual(currentDocument);
  });

  it('blocks Play mode when the project has no park modules', () => {
    const emptyDocument = createEmptyLevelDocument({ name: '빈 공원' });
    useParkStore.setState({
      document: emptyDocument,
      screen: 'editor',
      runtimeDocument: undefined,
      error: '',
    });

    useParkStore.getState().enterPlay();

    const state = useParkStore.getState();
    expect(state.screen).toBe('editor');
    expect(state.runtimeDocument).toBeUndefined();
    expect(state.document).toBe(emptyDocument);
    expect(state.error).toMatch(/공원 모듈을 하나 이상 배치/u);
  });
});
