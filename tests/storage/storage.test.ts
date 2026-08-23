import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AutosaveController,
  IndexedDbStorageAdapter,
  LevelRepository,
  MemoryStorageAdapter,
  exportLevelToJson,
  importLevelFromJson,
} from '../../src/storage';
import { LEVEL_ID, makeLevel } from '../domain/fixtures';

describe('MemoryStorageAdapter', () => {
  it('uses structured-clone semantics', async () => {
    const adapter = new MemoryStorageAdapter();
    const source = { nested: { value: 1 } };
    await adapter.put('levels', 'one', source);
    source.nested.value = 2;
    const loaded = await adapter.get<typeof source>('levels', 'one');
    expect(loaded).toEqual({ nested: { value: 1 } });

    loaded!.nested.value = 3;
    expect(await adapter.get('levels', 'one')).toEqual({ nested: { value: 1 } });
  });

  it('applies cross-store mutations as one visible commit', async () => {
    const adapter = new MemoryStorageAdapter();
    await adapter.put('recovery', 'one', { draft: true });
    await adapter.applyAtomically([
      { type: 'put', store: 'levels', key: 'one', value: { saved: true } },
      { type: 'delete', store: 'recovery', key: 'one' },
    ]);
    expect(await adapter.get('levels', 'one')).toEqual({ saved: true });
    expect(await adapter.get('recovery', 'one')).toBeUndefined();
  });
});

describe('IndexedDbStorageAdapter', () => {
  it('implements the same key-value contract', async () => {
    const adapter = new IndexedDbStorageAdapter({
      databaseName: `test-${crypto.randomUUID()}`,
      factory: new IDBFactory(),
    });
    await adapter.put('levels', 'one', { value: 1 });
    expect(await adapter.get('levels', 'one')).toEqual({ value: 1 });
    expect(await adapter.list('levels')).toEqual([{ key: 'one', value: { value: 1 } }]);
    await adapter.delete('levels', 'one');
    expect(await adapter.get('levels', 'one')).toBeUndefined();
    adapter.close();
  });

  it('rolls back every store when an atomic mutation cannot be cloned', async () => {
    const adapter = new IndexedDbStorageAdapter({
      databaseName: `test-${crypto.randomUUID()}`,
      factory: new IDBFactory(),
    });
    await adapter.put('levels', 'one', { value: 'before' });
    await adapter.put('recovery', 'one', { draft: 'before' });

    await expect(
      adapter.applyAtomically([
        { type: 'put', store: 'levels', key: 'one', value: { value: 'after' } },
        { type: 'put', store: 'recovery', key: 'one', value: () => 'not cloneable' },
      ]),
    ).rejects.toBeDefined();

    expect(await adapter.get('levels', 'one')).toEqual({ value: 'before' });
    expect(await adapter.get('recovery', 'one')).toEqual({ draft: 'before' });
    adapter.close();
  });
});

describe('LevelRepository recovery', () => {
  it('prefers a newer autosave and can promote it', async () => {
    const repository = new LevelRepository(new MemoryStorageAdapter());
    const level = makeLevel();
    await repository.save(level, {
      revision: 1,
      savedAt: '2026-08-23T00:00:00.000Z',
    });
    const draft = {
      ...level,
      metadata: {
        ...level.metadata,
        name: 'Recovered park',
        updatedAt: '2026-08-23T00:02:00.000Z',
      },
    };
    await repository.saveDraft(draft, {
      revision: 2,
      savedAt: '2026-08-23T00:02:00.000Z',
    });

    const recovery = await repository.load(LEVEL_ID);
    expect(recovery.status).toBe('recovered');
    if (recovery.status !== 'recovered') return;
    expect(recovery.reason).toBe('newer-autosave');
    expect(recovery.record.document.metadata.name).toBe('Recovered park');

    const committed = await repository.commitRecovery(LEVEL_ID);
    expect(committed.status).toBe('loaded');
    expect((await repository.load(LEVEL_ID)).status).toBe('loaded');
  });

  it('returns an explicit missing result', async () => {
    const repository = new LevelRepository(new MemoryStorageAdapter());
    await expect(repository.load(LEVEL_ID)).resolves.toEqual({ status: 'missing' });
  });

  it('reports a stored schema migration without mutating the original record', async () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new LevelRepository(adapter);
    const legacyDocument = { ...makeLevel(), schemaVersion: 0 };
    await adapter.put('levels', LEVEL_ID, {
      recordVersion: 1,
      id: LEVEL_ID,
      document: legacyDocument,
      revision: 2,
      savedAt: '2026-08-23T00:00:00.000Z',
    });

    const loaded = await repository.load(LEVEL_ID);
    expect(loaded.status).toBe('loaded');
    if (loaded.status !== 'loaded') return;
    expect(loaded.record.document.schemaVersion).toBe(1);
    expect(loaded.warnings[0]?.message).toContain('v0에서 v1');
    const untouched = await adapter.get<{ document: { schemaVersion: number } }>(
      'levels',
      LEVEL_ID,
    );
    expect(untouched?.document.schemaVersion).toBe(0);
  });

  it('exports untouched corrupt primary and autosave records for recovery', async () => {
    const adapter = new MemoryStorageAdapter();
    const repository = new LevelRepository(adapter);
    await adapter.put('levels', LEVEL_ID, { broken: 'primary' });
    await adapter.put('recovery', LEVEL_ID, { broken: 'draft' });

    const json = await repository.exportRaw(LEVEL_ID, '2026-08-23T01:00:00.000Z');
    expect(JSON.parse(json!)).toEqual({
      format: 'pastel-park-raw-recovery-v1',
      key: LEVEL_ID,
      exportedAt: '2026-08-23T01:00:00.000Z',
      primary: { broken: 'primary' },
      autosave: { broken: 'draft' },
    });
    expect(await adapter.get('levels', LEVEL_ID)).toEqual({ broken: 'primary' });
    expect((await repository.load(LEVEL_ID)).status).toBe('corrupt');
  });
});

describe('safe JSON transfer', () => {
  it('round-trips a canonical level', () => {
    const exported = exportLevelToJson(makeLevel());
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;
    const imported = importLevelFromJson(exported.json);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.document.metadata.id).toBe(LEVEL_ID);
    expect(imported.document.environment.skyColor).toBe('#cfefff');
  });

  it('rejects unsafe object keys before migration', () => {
    const text = JSON.stringify(makeLevel()).replace('"metadata":{', '"metadata":{"__proto__":{},');
    const imported = importLevelFromJson(text);
    expect(imported.ok).toBe(false);
    if (imported.ok) return;
    expect(imported.issues.some((item) => item.code === 'unsafe_key')).toBe(true);
  });

  it('enforces UTF-8 byte limits', () => {
    const imported = importLevelFromJson('한글', { maxBytes: 5 });
    expect(imported.ok).toBe(false);
    if (imported.ok) return;
    expect(imported.issues[0]?.code).toBe('limit_exceeded');
  });
});

describe('AutosaveController', () => {
  afterEach(() => vi.useRealTimers());

  it('debounces edits into a recovery draft', async () => {
    vi.useFakeTimers();
    const repository = new LevelRepository(new MemoryStorageAdapter());
    const statuses: string[] = [];
    const autosave = new AutosaveController(repository, {
      delayMs: 500,
      now: () => '2026-08-23T00:05:00.000Z',
      onStatusChange: (status) => statuses.push(status.state),
    });
    expect(autosave.schedule(makeLevel(), { revision: 3 }).ok).toBe(true);
    await vi.advanceTimersByTimeAsync(500);

    const loaded = await repository.load(LEVEL_ID);
    expect(loaded.status).toBe('recovered');
    expect(statuses).toEqual(['scheduled', 'saving', 'saved']);
    autosave.dispose();
  });
});
