import { describe, expect, it } from 'vitest';

import {
  BatchCommand,
  CommandHistory,
  CreateModuleCommand,
  DeleteModulesCommand,
  DuplicateModulesCommand,
  TransformModulesCommand,
  UpdateModuleCommand,
  createModuleInstance,
  createSceneState,
} from '../../src/editor';

describe('command history', () => {
  it('creates, undoes, and redoes modules', () => {
    const scene = createSceneState();
    const history = new CommandHistory();
    const bench = createModuleInstance({ id: 'bench', kind: 'bench' });

    history.execute(new CreateModuleCommand(bench), scene);
    expect(scene.order).toEqual(['bench']);
    history.undo(scene);
    expect(scene.order).toEqual([]);
    history.redo(scene);
    expect(scene.modules.bench?.kind).toBe('bench');
  });

  it('applies transforms and property updates as one atomic batch', () => {
    const bench = createModuleInstance({ id: 'bench', kind: 'bench' });
    const scene = createSceneState({ modules: { bench }, order: ['bench'] });
    const history = new CommandHistory();
    history.execute(
      new BatchCommand(
        [
          new TransformModulesCommand({ bench: { position: { x: 3, z: 2 } } }),
          new UpdateModuleCommand('bench', { name: 'Sunset Seat', params: { width: 2.4 } }),
        ],
        'Move and resize bench',
      ),
      scene,
    );
    expect(scene.modules.bench?.transform.position).toEqual({ x: 3, y: 0, z: 2 });
    expect(scene.modules.bench?.name).toBe('Sunset Seat');
    expect(scene.modules.bench?.params.width).toBe(2.4);

    history.undo(scene);
    expect(scene.modules.bench?.transform.position).toEqual({ x: 0, y: 0, z: 0 });
    expect(scene.modules.bench?.name).toBe('Toy Bench');
    expect(scene.modules.bench?.params.width).toBe(1.8);
  });

  it('duplicates a hierarchy with remapped parent ids', () => {
    const platform = createModuleInstance({ id: 'platform', kind: 'platform' });
    const rail = createModuleInstance({ id: 'rail', kind: 'rail', parentId: 'platform' });
    const scene = createSceneState({
      modules: { platform, rail },
      order: ['platform', 'rail'],
    });
    const command = new DuplicateModulesCommand(['platform']);
    new CommandHistory().execute(command, scene);
    expect(command.createdIds).toEqual(['platform-copy', 'rail-copy']);
    expect(scene.modules['rail-copy']?.parentId).toBe('platform-copy');
    expect(scene.modules['platform-copy']?.transform.position).toEqual({ x: 0.5, y: 0, z: 0.5 });
  });

  it('deletes descendants and restores exact hierarchy on undo', () => {
    const platform = createModuleInstance({ id: 'platform', kind: 'platform' });
    const rail = createModuleInstance({ id: 'rail', kind: 'rail', parentId: 'platform' });
    const scene = createSceneState({
      modules: { platform, rail },
      order: ['platform', 'rail'],
    });
    const history = new CommandHistory();
    history.execute(new DeleteModulesCommand(['platform']), scene);
    expect(scene.order).toEqual([]);
    history.undo(scene);
    expect(scene.order).toEqual(['platform', 'rail']);
    expect(scene.modules.rail?.parentId).toBe('platform');
  });

  it('rolls back a failed batch', () => {
    const scene = createSceneState();
    const bench = createModuleInstance({ id: 'same', kind: 'bench' });
    const batch = new BatchCommand([
      new CreateModuleCommand(bench),
      new CreateModuleCommand(bench),
    ]);
    expect(() => batch.execute(scene)).toThrow(/already exists/u);
    expect(scene.order).toEqual([]);
    expect(scene.modules.same).toBeUndefined();
  });

  it('does not partially mutate an update that fails validation', () => {
    const bench = createModuleInstance({ id: 'bench', kind: 'bench' });
    const scene = createSceneState({ modules: { bench }, order: ['bench'] });
    const command = new UpdateModuleCommand('bench', {
      name: 'Should not stick',
      parentId: 'missing',
    });
    expect(() => command.execute(scene)).toThrow(/does not exist/u);
    expect(scene.modules.bench?.name).toBe('Toy Bench');
  });

  it('clears redo when a new branch is executed', () => {
    const scene = createSceneState();
    const history = new CommandHistory();
    history.execute(
      new CreateModuleCommand(createModuleInstance({ id: 'a', kind: 'plant' })),
      scene,
    );
    history.undo(scene);
    expect(history.canRedo).toBe(true);
    history.execute(
      new CreateModuleCommand(createModuleInstance({ id: 'b', kind: 'light' })),
      scene,
    );
    expect(history.canRedo).toBe(false);
  });

  it('keeps command memory within the configured history bound', () => {
    const scene = createSceneState();
    const history = new CommandHistory({ maxEntries: 2 });

    for (const id of ['a', 'b', 'c']) {
      history.execute(new CreateModuleCommand(createModuleInstance({ id, kind: 'plant' })), scene);
    }

    expect(history.size).toBe(2);
    history.undo(scene);
    history.undo(scene);
    expect(scene.order).toEqual(['a']);
    expect(history.undo(scene)).toBeUndefined();
  });
});
