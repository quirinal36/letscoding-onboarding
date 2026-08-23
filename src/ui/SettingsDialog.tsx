import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';

import { useParkStore } from '../application';
import { AUDIO_CHANNELS, parkAudio, useParkAudio, type AudioChannel } from '../audio';
import { keyLabel, type KeyBindings } from '../controls';
import type { QualityPreset } from '../scene';

interface SettingsDialogProps {
  onClose: () => void;
}

const bindingLabels: Record<keyof KeyBindings, string> = {
  forward: '앞으로 이동',
  backward: '뒤로 이동',
  left: '왼쪽 이동',
  right: '오른쪽 이동',
  turnLeft: '왼쪽 회전',
  turnRight: '오른쪽 회전',
  jump: '점프',
  reset: '시작 지점 복귀',
};

const channelLabels: Record<AudioChannel, string> = {
  music: '음악',
  ambience: '공원 환경음',
  effects: '작업 효과음',
};

const audioStatusLabels = {
  locked: '첫 클릭 후 소리를 시작할 수 있어요.',
  starting: '오디오를 준비하고 있어요.',
  running: '오디오가 재생 중입니다.',
  suspended: '브라우저에서 오디오가 일시 중지되었습니다.',
  unavailable: '이 브라우저에서는 Web Audio를 사용할 수 없습니다.',
  error: '오디오를 시작하지 못했습니다.',
  disposed: '오디오가 종료되었습니다.',
} as const;

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const settings = useParkStore((state) => state.settings);
  const setSetting = useParkStore((state) => state.setSetting);
  const setBinding = useParkStore((state) => state.setBinding);
  const resetBindings = useParkStore((state) => state.resetBindings);
  const audio = useParkAudio();
  const [listening, setListening] = useState<keyof KeyBindings | null>(null);
  const dialog = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );

  useEffect(() => {
    const background = document.getElementById('main-content');
    const trigger = returnFocus.current;
    const previousAriaHidden = background?.getAttribute('aria-hidden');
    const wasInert = background?.hasAttribute('inert') ?? false;
    background?.setAttribute('aria-hidden', 'true');
    background?.setAttribute('inert', '');
    closeButton.current?.focus();

    return () => {
      if (previousAriaHidden === null) background?.removeAttribute('aria-hidden');
      else if (previousAriaHidden !== undefined)
        background?.setAttribute('aria-hidden', previousAriaHidden);
      if (!wasInert) background?.removeAttribute('inert');
      trigger?.focus();
    };
  }, []);

  const capture = (event: ReactKeyboardEvent<HTMLButtonElement>, action: keyof KeyBindings) => {
    if (!listening) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.code === 'Escape') {
      setListening(null);
      return;
    }
    setBinding(action, event.code);
    setListening(null);
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = Array.from(
      dialog.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    ).filter((element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true');
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        ref={dialog}
        className="settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onKeyDown={handleDialogKeyDown}
      >
        <header>
          <div>
            <span className="eyebrow">PREFERENCES</span>
            <h2 id="settings-title">편집기 설정</h2>
          </div>
          <button
            ref={closeButton}
            className="icon-action"
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
          >
            ×
          </button>
        </header>
        <div className="settings-scroll">
          <section>
            <h3>그래픽 품질</h3>
            <div className="quality-options">
              {(['low', 'medium', 'high'] as QualityPreset[]).map((quality) => (
                <label key={quality} data-active={settings.quality === quality}>
                  <input
                    type="radio"
                    name="quality"
                    checked={settings.quality === quality}
                    onChange={() => setSetting('quality', quality)}
                  />
                  <span>{quality === 'low' ? '낮음' : quality === 'medium' ? '중간' : '높음'}</span>
                  <small>
                    {quality === 'low'
                      ? '그림자 최소화'
                      : quality === 'medium'
                        ? '권장 설정'
                        : '고해상도 조명'}
                  </small>
                </label>
              ))}
            </div>
          </section>
          <section>
            <h3>카메라와 모션</h3>
            <label className="setting-row">
              <span>
                <strong>모션 줄이기</strong>
                <small>부드러운 카메라 보간과 UI 애니메이션을 끕니다.</small>
              </span>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(event) => setSetting('reducedMotion', event.target.checked)}
              />
            </label>
            <label className="setting-row">
              <span>
                <strong>세로축 반전</strong>
                <small>체험 카메라의 높이 방향을 반전합니다.</small>
              </span>
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(event) => setSetting('invertY', event.target.checked)}
              />
            </label>
            <label className="stacked-field">
              <span className="field-label">
                회전 감도 · {settings.cameraSensitivity.toFixed(1)}
              </span>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={settings.cameraSensitivity}
                onChange={(event) => setSetting('cameraSensitivity', event.target.valueAsNumber)}
              />
            </label>
            <label className="stacked-field">
              <span className="field-label">
                카메라 거리 · {settings.cameraDistance.toFixed(1)} m
              </span>
              <input
                type="range"
                min={3.5}
                max={8}
                step={0.1}
                value={settings.cameraDistance}
                onChange={(event) => setSetting('cameraDistance', event.target.valueAsNumber)}
              />
            </label>
            <label className="stacked-field">
              <span className="field-label">시야각 · {settings.cameraFov.toFixed(0)}°</span>
              <input
                type="range"
                min={42}
                max={70}
                step={1}
                value={settings.cameraFov}
                onChange={(event) => setSetting('cameraFov', event.target.valueAsNumber)}
              />
            </label>
          </section>
          <section>
            <div className="section-heading-inline">
              <h3>소리</h3>
              {audio.status !== 'running' && audio.status !== 'unavailable' && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => void parkAudio.startFromUserGesture()}
                >
                  소리 시작
                </button>
              )}
            </div>
            <p className="settings-help" role="status">
              {audioStatusLabels[audio.status]}
            </p>
            <div className="audio-channel-list">
              {AUDIO_CHANNELS.map((channel) => {
                const channelState = audio.channels[channel];
                return (
                  <div className="audio-channel-row" key={channel}>
                    <span>
                      <strong>{channelLabels[channel]}</strong>
                      <small>{Math.round(channelState.volume * 100)}%</small>
                    </span>
                    <input
                      aria-label={`${channelLabels[channel]} 음량`}
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={channelState.volume}
                      onChange={(event) => parkAudio.setVolume(channel, event.target.valueAsNumber)}
                    />
                    <button
                      type="button"
                      className="keycap audio-toggle"
                      aria-label={`${channelLabels[channel]} 음소거`}
                      aria-pressed={channelState.muted}
                      onClick={() => parkAudio.toggleMuted(channel)}
                    >
                      {channelState.muted ? '음소거됨' : '재생'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
          <section>
            <div className="section-heading-inline">
              <h3>체험 조작 키</h3>
              <button type="button" className="text-button" onClick={resetBindings}>
                기본값 복원
              </button>
            </div>
            <p className="settings-help">
              키 버튼을 누른 뒤 원하는 키를 입력하세요. Esc로 취소합니다.
            </p>
            <div className="binding-grid">
              {(Object.keys(bindingLabels) as (keyof KeyBindings)[]).map((action) => (
                <div className="binding-row" key={action}>
                  <span>{bindingLabels[action]}</span>
                  <button
                    className="keycap"
                    data-listening={listening === action}
                    type="button"
                    aria-label={`${bindingLabels[action]} 키: ${listening === action ? '새 키 입력 대기 중' : keyLabel(settings.bindings[action])}`}
                    onClick={() => setListening(action)}
                    onKeyDown={(event) => capture(event, action)}
                  >
                    {listening === action ? '키 입력…' : keyLabel(settings.bindings[action])}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
        <footer>
          <button className="primary-button" type="button" onClick={onClose}>
            완료
          </button>
        </footer>
      </section>
    </div>
  );
}
