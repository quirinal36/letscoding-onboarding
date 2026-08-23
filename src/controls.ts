export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  turnLeft: string;
  turnRight: string;
  jump: string;
  reset: string;
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  turnLeft: 'KeyQ',
  turnRight: 'KeyE',
  jump: 'Space',
  reset: 'KeyR',
};

/** Shared by the keyboard command and the visible toolbar affordance. */
export const FOCUS_SELECTION_EVENT = 'pastel-park:focus-selection' as const;

export const keyLabel = (code: string): string => {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code
    .replace('Arrow', '방향키 ')
    .replace('Space', '스페이스')
    .replace('ShiftLeft', '왼쪽 Shift');
};
