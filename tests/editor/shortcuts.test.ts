import { describe, expect, it } from 'vitest';

import {
  createShortcutMap,
  findShortcutConflicts,
  keyboardEventToChord,
  resolveShortcut,
} from '../../src/editor';

describe('editor shortcuts', () => {
  it('normalizes Ctrl and Command to the platform-neutral Mod key', () => {
    expect(keyboardEventToChord({ key: 'z', ctrlKey: true })).toBe('Mod+Z');
    expect(keyboardEventToChord({ key: 'z', metaKey: true, shiftKey: true })).toBe('Mod+Shift+Z');
  });

  it('maps the save, history, selection, focus, and actual editor tool actions', () => {
    expect(resolveShortcut({ key: 's', ctrlKey: true })?.action).toBe('save');
    expect(resolveShortcut({ key: 'z', metaKey: true })?.action).toBe('undo');
    expect(resolveShortcut({ key: 'z', metaKey: true, shiftKey: true })?.action).toBe('redo');
    expect(resolveShortcut({ key: 'd', ctrlKey: true })?.action).toBe('duplicate');
    expect(resolveShortcut({ key: 'Delete' })?.action).toBe('delete');
    expect(resolveShortcut({ key: 'a', ctrlKey: true })?.action).toBe('selectAll');
    expect(resolveShortcut({ key: 'f' })?.action).toBe('focusSelection');
    expect(resolveShortcut({ key: 'v' })?.action).toBe('toolSelect');
    expect(resolveShortcut({ key: 'g' })?.action).toBe('toolMove');
    expect(resolveShortcut({ key: 'r' })?.action).toBe('toolRotate');
    expect(resolveShortcut({ key: 's' })?.action).toBe('toolScale');
  });

  it('supports overrides and reports conflicts', () => {
    const shortcuts = createShortcutMap({ redo: ['Mod+Z'] });
    expect(findShortcutConflicts(shortcuts)).toContainEqual({
      chord: 'Mod+Z',
      actions: ['undo', 'redo'],
    });
  });
});
