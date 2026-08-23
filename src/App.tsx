import { useEffect, useState } from 'react';

import { useParkStore } from './application';
import { parkAudio, useParkAudio } from './audio';
import { FOCUS_SELECTION_EVENT } from './controls';
import { resolveShortcut } from './editor';
import { EditorWorkspace } from './ui/EditorWorkspace';
import { ProjectGallery } from './ui/ProjectGallery';
import { SettingsDialog } from './ui/SettingsDialog';
import './styles/app.css';

const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLSelectElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLButtonElement ||
  target instanceof HTMLAnchorElement ||
  (target instanceof HTMLElement && target.isContentEditable);

export function App() {
  const initialize = useParkStore((state) => state.initialize);
  const initialized = useParkStore((state) => state.initialized);
  const screen = useParkStore((state) => state.screen);
  const busy = useParkStore((state) => state.busy);
  const notice = useParkStore((state) => state.notice);
  const error = useParkStore((state) => state.error);
  const setTool = useParkStore((state) => state.setTool);
  const save = useParkStore((state) => state.save);
  const undo = useParkStore((state) => state.undo);
  const redo = useParkStore((state) => state.redo);
  const duplicateSelection = useParkStore((state) => state.duplicateSelection);
  const deleteSelection = useParkStore((state) => state.deleteSelection);
  const clearSelection = useParkStore((state) => state.clearSelection);
  const selectAll = useParkStore((state) => state.selectAll);
  const nudgeSelection = useParkStore((state) => state.nudgeSelection);
  const pendingPlacement = useParkStore((state) => state.pendingPlacement);
  const cancelEntityPlacement = useParkStore((state) => state.cancelEntityPlacement);
  const exitPlay = useParkStore((state) => state.exitPlay);
  const audio = useParkAudio();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    const startAudio = () => {
      window.removeEventListener('pointerdown', startAudio, true);
      window.removeEventListener('keydown', startAudio, true);
      void parkAudio.startFromUserGesture();
    };
    window.addEventListener('pointerdown', startAudio, { capture: true, once: true });
    window.addEventListener('keydown', startAudio, { capture: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', startAudio, true);
      window.removeEventListener('keydown', startAudio, true);
    };
  }, []);

  useEffect(() => {
    const disposeAudio = () => void parkAudio.dispose();
    window.addEventListener('pagehide', disposeAudio);
    return () => window.removeEventListener('pagehide', disposeAudio);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (settingsOpen || busy) return;
      if (isEditableTarget(event.target)) return;
      const modifier = event.metaKey || event.ctrlKey;
      if (screen === 'play') {
        if (event.key === 'Escape') exitPlay();
        return;
      }
      if (screen !== 'editor') return;
      if (pendingPlacement) {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancelEntityPlacement();
        }
        return;
      }

      const shortcut = resolveShortcut(event);
      if (shortcut) {
        event.preventDefault();
        switch (shortcut.action) {
          case 'save':
            void save();
            break;
          case 'undo':
            undo();
            break;
          case 'redo':
            redo();
            break;
          case 'duplicate':
            duplicateSelection();
            break;
          case 'delete':
            deleteSelection();
            break;
          case 'selectAll':
            selectAll();
            break;
          case 'clearSelection':
            clearSelection();
            break;
          case 'focusSelection':
            window.dispatchEvent(new Event(FOCUS_SELECTION_EVENT));
            break;
          case 'toolSelect':
            setTool('select');
            break;
          case 'toolMove':
            setTool('move');
            break;
          case 'toolRotate':
            setTool('rotate');
            break;
          case 'toolScale':
            setTool('scale');
            break;
        }
      } else if (
        !modifier &&
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(
          event.code,
        )
      ) {
        event.preventDefault();
        if (event.code === 'ArrowLeft') nudgeSelection('x', -1, event.shiftKey);
        else if (event.code === 'ArrowRight') nudgeSelection('x', 1, event.shiftKey);
        else if (event.code === 'ArrowUp') nudgeSelection('z', -1, event.shiftKey);
        else if (event.code === 'ArrowDown') nudgeSelection('z', 1, event.shiftKey);
        else if (event.code === 'PageUp') nudgeSelection('y', 1, event.shiftKey);
        else nudgeSelection('y', -1, event.shiftKey);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clearSelection,
    cancelEntityPlacement,
    deleteSelection,
    duplicateSelection,
    exitPlay,
    redo,
    nudgeSelection,
    pendingPlacement,
    save,
    screen,
    busy,
    settingsOpen,
    setTool,
    selectAll,
    undo,
  ]);

  if (!initialized) {
    return (
      <main className="loading-screen" aria-busy="true">
        <span className="loading-blocks" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <h1>파스텔 공원을 준비하고 있어요</h1>
      </main>
    );
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        주요 콘텐츠로 건너뛰기
      </a>
      {screen === 'gallery' ? (
        <ProjectGallery />
      ) : (
        <EditorWorkspace onOpenSettings={() => setSettingsOpen(true)} />
      )}
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
      {(notice || error) && (
        <div className={`toast ${error ? 'toast-error' : ''}`} role={error ? 'alert' : 'status'}>
          <span aria-hidden="true">{error ? '!' : '✓'}</span>
          {error || notice}
        </div>
      )}
      {audio.lastCue && (
        <div className="audio-cue" key={audio.lastCue.sequence} aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{audio.lastCue.label}</span>
        </div>
      )}
    </>
  );
}
