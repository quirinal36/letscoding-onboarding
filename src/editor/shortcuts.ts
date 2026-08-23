export type EditorAction =
  | 'save'
  | 'undo'
  | 'redo'
  | 'duplicate'
  | 'delete'
  | 'selectAll'
  | 'clearSelection'
  | 'focusSelection'
  | 'toolSelect'
  | 'toolMove'
  | 'toolRotate'
  | 'toolScale';

export type ShortcutMap = Readonly<Record<EditorAction, readonly string[]>>;

export const DEFAULT_SHORTCUTS: ShortcutMap = Object.freeze({
  save: Object.freeze(['Mod+S']),
  undo: Object.freeze(['Mod+Z']),
  redo: Object.freeze(['Mod+Shift+Z', 'Mod+Y']),
  duplicate: Object.freeze(['Mod+D']),
  delete: Object.freeze(['Delete', 'Backspace']),
  selectAll: Object.freeze(['Mod+A']),
  clearSelection: Object.freeze(['Escape']),
  focusSelection: Object.freeze(['F']),
  toolSelect: Object.freeze(['V']),
  toolMove: Object.freeze(['G']),
  toolRotate: Object.freeze(['R']),
  toolScale: Object.freeze(['S']),
});

export interface KeyboardShortcutEvent {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
}

export interface ResolvedShortcut {
  action: EditorAction;
  chord: string;
}

const KEY_ALIASES: Readonly<Record<string, string>> = {
  ' ': 'Space',
  esc: 'Escape',
  del: 'Delete',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
};

function normalizeKey(key: string): string | null {
  const lower = key.toLocaleLowerCase();
  if (['control', 'meta', 'alt', 'shift'].includes(lower)) return null;
  if (KEY_ALIASES[lower]) return KEY_ALIASES[lower];
  if (key.length === 1) return key.toLocaleUpperCase();
  return key[0]?.toLocaleUpperCase() + key.slice(1);
}

export function keyboardEventToChord(event: KeyboardShortcutEvent): string | null {
  const key = normalizeKey(event.key);
  if (!key) return null;
  const parts: string[] = [];
  if (event.ctrlKey || event.metaKey) parts.push('Mod');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  parts.push(key);
  return parts.join('+');
}

export function createShortcutMap(
  overrides: Partial<Record<EditorAction, readonly string[]>> = {},
): ShortcutMap {
  return Object.freeze({
    ...DEFAULT_SHORTCUTS,
    ...Object.fromEntries(
      Object.entries(overrides).map(([action, chords]) => [
        action,
        Object.freeze([...(chords ?? [])]),
      ]),
    ),
  }) as ShortcutMap;
}

export function resolveShortcut(
  event: KeyboardShortcutEvent,
  shortcuts: ShortcutMap = DEFAULT_SHORTCUTS,
): ResolvedShortcut | null {
  if (event.repeat) return null;
  const chord = keyboardEventToChord(event);
  if (!chord) return null;
  for (const [action, chords] of Object.entries(shortcuts) as [EditorAction, readonly string[]][]) {
    if (chords.includes(chord)) return { action, chord };
  }
  return null;
}

export interface ShortcutConflict {
  chord: string;
  actions: readonly EditorAction[];
}

export function findShortcutConflicts(shortcuts: ShortcutMap): ShortcutConflict[] {
  const actionsByChord = new Map<string, EditorAction[]>();
  for (const [action, chords] of Object.entries(shortcuts) as [EditorAction, readonly string[]][]) {
    for (const chord of chords) {
      const actions = actionsByChord.get(chord) ?? [];
      actions.push(action);
      actionsByChord.set(chord, actions);
    }
  }
  return [...actionsByChord.entries()]
    .filter(([, actions]) => actions.length > 1)
    .map(([chord, actions]) => ({ chord, actions }));
}
