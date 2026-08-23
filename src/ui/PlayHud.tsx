import { useParkStore } from '../application';
import { keyLabel } from '../controls';
import { Icon } from './Icon';

export function PlayHud() {
  const exitPlay = useParkStore((state) => state.exitPlay);
  const bindings = useParkStore((state) => state.settings.bindings);
  const reset = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: bindings.reset }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: bindings.reset }));
  };

  return (
    <div className="play-hud">
      <div className="play-badge">
        <span className="pulse-dot" /> 체험 모드
      </div>
      <div className="play-controls" aria-label="체험 조작 안내">
        <span>
          <kbd>{keyLabel(bindings.forward)}</kbd>
          <kbd>{keyLabel(bindings.left)}</kbd>
          <kbd>{keyLabel(bindings.backward)}</kbd>
          <kbd>{keyLabel(bindings.right)}</kbd> 이동
        </span>
        <span>
          <kbd>{keyLabel(bindings.turnLeft)}</kbd>
          <kbd>{keyLabel(bindings.turnRight)}</kbd> 회전
        </span>
        <span>
          <kbd>{keyLabel(bindings.jump)}</kbd> 점프
        </span>
      </div>
      <div className="play-actions">
        <button className="secondary-button" type="button" onClick={reset}>
          <Icon name="reset" /> 시작 지점
        </button>
        <button className="stop-button" type="button" onClick={exitPlay}>
          <Icon name="stop" /> 편집으로
        </button>
      </div>
    </div>
  );
}
