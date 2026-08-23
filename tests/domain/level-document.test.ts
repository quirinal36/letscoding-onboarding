import { describe, expect, it } from 'vitest';
import {
  CURRENT_SCHEMA_VERSION,
  migrateLevelDocument,
  normalizeLevelDocument,
  validateLevelDocument,
} from '../../src/domain';
import {
  createEditorState,
  enterRuntime,
  markEditorSaved,
  updateEditorDocument,
} from '../../src/state';
import { GROUND_ID, LEVEL_ID, makeLevel } from './fixtures';

describe('LevelDocument', () => {
  it('validates and reconstructs canonical JSON', () => {
    const source = makeLevel();
    const result = validateLevelDocument(source);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).not.toBe(source);
    expect(result.value.environment.skyColor).toBe('#cfefff');
    expect(result.value.entities[0]?.appearance.color).toBe('#a8ddb5');
  });

  it('reports duplicate ids and dangling parents', () => {
    const source = makeLevel();
    const duplicate = {
      ...source.entities[0]!,
      parentId: '30000000-0000-4000-8000-000000000003',
    };
    const result = validateLevelDocument({
      ...source,
      entities: [...source.entities, duplicate],
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((item) => item.code)).toEqual(
      expect.arrayContaining(['duplicate_id', 'dangling_reference']),
    );
  });

  it('rejects an unknown entity type with a path-scoped validation issue', () => {
    const source = makeLevel();
    const result = validateLevelDocument({
      ...source,
      entities: [{ ...source.entities[0]!, type: 'unknown-module' }],
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toContainEqual(
      expect.objectContaining({ path: '/entities/0/type', code: 'invalid_value' }),
    );
  });

  it('normalizes ranges without mutating the typed input', () => {
    const source = makeLevel({
      spawn: { position: { x: 99_999, y: 1, z: 0 }, yaw: -30 },
    });
    const normalized = normalizeLevelDocument(source);

    expect(normalized.spawn.position.x).toBe(10_000);
    expect(normalized.spawn.yaw).toBe(330);
    expect(source.spawn.position.x).toBe(99_999);
  });

  it('migrates the prototype v0 aliases with a consecutive step', () => {
    const current = makeLevel();
    const entity = current.entities[0]!;
    const legacy = {
      id: LEVEL_ID,
      title: 'Legacy park',
      createdAt: current.metadata.createdAt,
      updatedAt: current.metadata.updatedAt,
      environment: current.environment,
      spawn: { position: current.spawn.position, rotation: { y: 90 } },
      entities: [
        {
          id: GROUND_ID,
          kind: 'ground',
          name: entity.name,
          position: entity.transform.position,
          params: entity.params,
          appearance: entity.appearance,
        },
      ],
    };
    const result = migrateLevelDocument(legacy);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.fromVersion).toBe(0);
    expect(result.toVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(result.applied).toEqual(['0-to-1-canonical-park-schema']);
    expect(result.value.metadata.name).toBe('Legacy park');
    expect(result.value.spawn.yaw).toBe(90);
  });

  it('refuses documents created by a newer schema', () => {
    const result = migrateLevelDocument({ ...makeLevel(), schemaVersion: 99 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]?.code).toBe('unsupported_version');
  });
});

describe('editor/runtime boundary', () => {
  it('keeps UI state out of the validated runtime snapshot', () => {
    const editor = createEditorState(makeLevel());
    const edited = updateEditorDocument(editor, {
      ...editor.document,
      metadata: { ...editor.document.metadata, name: 'Edited' },
    });
    const runtime = enterRuntime(edited, '2026-08-23T01:00:00.000Z');

    expect(runtime.ok).toBe(true);
    if (!runtime.ok) return;
    expect(runtime.state.level.sourceRevision).toBe(1);
    expect(runtime.state.level.documentId).toBe(LEVEL_ID);
    expect('selection' in runtime.state).toBe(false);
    expect(runtime.state.level.entities).not.toBe(edited.document.entities);
  });

  it('does not mark edits newer than the completed save as clean', () => {
    const editor = updateEditorDocument(createEditorState(makeLevel()), makeLevel());
    const secondEdit = updateEditorDocument(editor, makeLevel());
    const staleCompletion = markEditorSaved(secondEdit, 1);

    expect(staleCompletion.lastSavedRevision).toBe(1);
    expect(staleCompletion.saveStatus).toBe('dirty');
  });
});
