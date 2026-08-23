import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../../src/App';
import { createStarterPark, useParkStore } from '../../src/application';
import type { LevelDocument } from '../../src/domain';
import {
  compileLevelColliders,
  createPlayerState,
  createRuntimeSession,
  needsRecovery,
  safeResetPosition,
  sampleColliderSurface,
  settleOnWalkableSurface,
  stepController,
} from '../../src/play';

interface TestCanvasProps {
  readonly document: LevelDocument;
  readonly editCameraPosition: readonly [number, number, number];
  readonly mode: 'edit' | 'play';
  readonly onEditCameraChange?: (position: [number, number, number]) => void;
}

const { parkCanvasRender } = vi.hoisted(() => ({
  parkCanvasRender: vi.fn(),
}));

vi.mock('../../src/scene/ParkCanvas', () => ({
  ParkCanvas: (props: TestCanvasProps) => {
    parkCanvasRender(props);
    return (
      <div
        aria-label={props.mode === 'edit' ? '테스트 편집 장면' : '테스트 플레이 장면'}
        data-camera={props.editCameraPosition.join(',')}
      >
        {props.mode === 'edit' && (
          <button type="button" onClick={() => props.onEditCameraChange?.([4, 8, 12])}>
            테스트 편집 카메라 이동
          </button>
        )}
      </div>
    );
  },
}));

vi.mock('../../src/platform', async (importOriginal) => {
  const actual = (await importOriginal()) as object;
  return {
    ...actual,
    detectWebGL2Support: () => ({ supported: true }),
  };
});

const initialState = useParkStore.getInitialState();

function expectDeepFrozen(value: unknown): void {
  if (typeof value !== 'object' || value === null) return;
  expect(Object.isFrozen(value)).toBe(true);
  for (const child of Object.values(value)) expectDeepFrozen(child);
}

describe('Edit to Play transition end-to-end boundary', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('WebGL2RenderingContext', class {});
    parkCanvasRender.mockClear();
    useParkStore.setState(
      {
        ...initialState,
        document: createStarterPark('플레이 전환 검증 공원'),
        initialized: true,
        screen: 'editor',
      },
      true,
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('falls and requests recovery after crossing the finite compiled park edge', () => {
    const document = createStarterPark('유한 경계 검증 공원');
    const before = JSON.stringify(document);
    const colliders = compileLevelColliders(document.entities);
    const surfaceAt = (x: number, z: number): number | null => {
      let highest: number | null = null;
      for (const collider of colliders) {
        const height = sampleColliderSurface(collider, x, z);
        if (height !== null) highest = highest === null ? height : Math.max(highest, height);
      }
      return highest;
    };
    const start = { x: 8.8, y: surfaceAt(8.8, 6.8)!, z: 6.8 };
    let player = createPlayerState(start);
    let recovery: ReturnType<typeof needsRecovery> = null;

    for (let step = 0; step < 240 && recovery === null; step += 1) {
      const previousY = player.position.y;
      player = stepController(
        player,
        { forward: 0, right: 1, turn: 0, jump: false, sprint: false },
        [],
        1 / 60,
      );
      player = settleOnWalkableSurface(
        player,
        previousY,
        surfaceAt(player.position.x, player.position.z),
      );
      recovery = needsRecovery(player);
    }

    expect(player.position.x).toBeGreaterThan(9);
    expect(player.position.y).toBeLessThan(-8);
    expect(recovery).toBe('fall');
    expect(JSON.stringify(document)).toBe(before);
  });

  it('keeps runtime changes isolated, restores edit context, and allows an undoable saved edit', async () => {
    const user = userEvent.setup();
    const editableEntity = useParkStore
      .getState()
      .document.entities.find((entity) => !entity.locked)!;
    useParkStore.getState().select(editableEntity.id);
    useParkStore.getState().setTool('rotate');

    render(<App />);

    await user.click(await screen.findByRole('button', { name: '테스트 편집 카메라 이동' }));
    expect(screen.getByLabelText('테스트 편집 장면')).toHaveAttribute('data-camera', '4,8,12');

    const editorDocument = useParkStore.getState().document;
    const editorJson = JSON.stringify(editorDocument);
    const editorRevision = useParkStore.getState().revision;
    const editorUndoCount = useParkStore.getState().undoStack.length;

    await user.click(screen.getByRole('button', { name: '체험하기' }));

    const playing = useParkStore.getState();
    const runtimeDocument = playing.runtimeDocument;
    expect(playing.screen, playing.error).toBe('play');
    expect(runtimeDocument).toBeDefined();
    if (!runtimeDocument) throw new Error('Play did not create a runtime document.');
    expect(runtimeDocument).not.toBe(editorDocument);
    expect(runtimeDocument).toEqual(editorDocument);
    expectDeepFrozen(runtimeDocument);
    expect(playing.document).toBe(editorDocument);
    expect(playing.revision).toBe(editorRevision);
    expect(playing.undoStack).toHaveLength(editorUndoCount);
    expect(playing.selectedIds).toEqual([]);
    expect(playing.primaryId).toBeUndefined();
    expect(playing.activeTool).toBe('rotate');
    expect(await screen.findByLabelText('테스트 플레이 장면')).toBeInTheDocument();
    const playCanvasProps = parkCanvasRender.mock.calls.find(
      (call) => (call[0] as TestCanvasProps | undefined)?.mode === 'play',
    )?.[0] as TestCanvasProps | undefined;
    expect(playCanvasProps?.document).toBe(runtimeDocument);

    const resetEvents: string[] = [];
    const captureReset = (event: KeyboardEvent) => resetEvents.push(event.code);
    window.addEventListener('keydown', captureReset);
    await user.click(screen.getByRole('button', { name: '시작 지점' }));
    window.removeEventListener('keydown', captureReset);
    expect(resetEvents).toEqual([playing.settings.bindings.reset]);

    const colliders = compileLevelColliders(runtimeDocument.entities);
    const runtimeSession = createRuntimeSession(
      runtimeDocument,
      createPlayerState(runtimeDocument.spawn.position),
      colliders,
    );
    runtimeSession.player = stepController(
      runtimeSession.player,
      { forward: 1, right: 0, turn: 0, jump: false, sprint: true },
      runtimeSession.colliders,
      1 / 60,
    );
    runtimeSession.player = {
      ...runtimeSession.player,
      position: { ...runtimeSession.player.position, y: -20 },
      velocity: { x: 2, y: -12, z: -3 },
      grounded: false,
    };
    expect(needsRecovery(runtimeSession.player)).toBe('fall');

    runtimeSession.player = createPlayerState(
      safeResetPosition(runtimeDocument.spawn.position, runtimeSession.colliders),
      (runtimeDocument.spawn.yaw * Math.PI) / 180,
    );
    expect(needsRecovery(runtimeSession.player)).toBeNull();
    expect(runtimeSession.player.velocity).toEqual({ x: 0, y: 0, z: 0 });
    expect(JSON.stringify(useParkStore.getState().document)).toBe(editorJson);
    expect(runtimeDocument).toEqual(editorDocument);

    await user.click(screen.getByRole('button', { name: '편집으로' }));

    const restored = useParkStore.getState();
    expect(restored.screen).toBe('editor');
    expect(restored.runtimeDocument).toBeUndefined();
    expect(restored.document).toBe(editorDocument);
    expect(restored.selectedIds).toEqual([editableEntity.id]);
    expect(restored.primaryId).toBe(editableEntity.id);
    expect(restored.activeTool).toBe('rotate');
    expect(await screen.findByLabelText('테스트 편집 장면')).toHaveAttribute(
      'data-camera',
      '4,8,12',
    );

    const editedName = `${editableEntity.name} 재편집`;
    useParkStore
      .getState()
      .updateEntity(
        editableEntity.id,
        (entity) => ({ ...entity, name: editedName }),
        '플레이 복귀 후 이름 변경',
      );
    expect(
      useParkStore.getState().document.entities.find((entity) => entity.id === editableEntity.id)
        ?.name,
    ).toBe(editedName);
    expect(useParkStore.getState().undoStack).toHaveLength(editorUndoCount + 1);

    useParkStore.getState().undo();
    expect(
      useParkStore.getState().document.entities.find((entity) => entity.id === editableEntity.id)
        ?.name,
    ).toBe(editableEntity.name);
    useParkStore.getState().redo();
    expect(
      useParkStore.getState().document.entities.find((entity) => entity.id === editableEntity.id)
        ?.name,
    ).toBe(editedName);

    await useParkStore.getState().save();
    expect(useParkStore.getState().saveStatus).toBe('clean');
    expect(useParkStore.getState().savedRevision).toBe(useParkStore.getState().revision);
    expect(JSON.parse(useParkStore.getState().exportJson()!).entities).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: editableEntity.id, name: editedName }),
      ]),
    );
  });
});
