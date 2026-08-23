import { useRef, type ChangeEvent } from 'react';

import {
  createImportPreview,
  createProjectThumbnail,
  downloadProjectJson,
  useParkStore,
} from '../application';
import { FOCUS_SELECTION_EVENT } from '../controls';
import type { EditorTool } from '../state';
import { Icon, type IconName } from './Icon';

const tools: { id: EditorTool; label: string; icon: IconName; key: string }[] = [
  { id: 'select', label: '선택', icon: 'focus', key: 'V' },
  { id: 'move', label: '이동', icon: 'move', key: 'G' },
  { id: 'rotate', label: '회전', icon: 'rotate', key: 'R' },
  { id: 'scale', label: '크기', icon: 'cube', key: 'S' },
];

interface TopBarProps {
  onOpenSettings: () => void;
}

export function TopBar({ onOpenSettings }: TopBarProps) {
  const document = useParkStore((state) => state.document);
  const activeTool = useParkStore((state) => state.activeTool);
  const setTool = useParkStore((state) => state.setTool);
  const showGallery = useParkStore((state) => state.showGallery);
  const save = useParkStore((state) => state.save);
  const saveStatus = useParkStore((state) => state.saveStatus);
  const renameProject = useParkStore((state) => state.renameProject);
  const undo = useParkStore((state) => state.undo);
  const redo = useParkStore((state) => state.redo);
  const undoCount = useParkStore((state) => state.undoStack.length);
  const redoCount = useParkStore((state) => state.redoStack.length);
  const primaryId = useParkStore((state) => state.primaryId);
  const exportJson = useParkStore((state) => state.exportJson);
  const importJson = useParkStore((state) => state.importJson);
  const enterPlay = useParkStore((state) => state.enterPlay);
  const fileInput = useRef<HTMLInputElement>(null);

  const saveWithPreview = async () => {
    await save(createProjectThumbnail(document));
  };

  const download = () => {
    const json = exportJson();
    if (!json) return;
    downloadProjectJson(json, document.metadata.name);
  };

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const json = await file.text();
    const preview = createImportPreview(json);
    if (!preview.ok) await importJson(json);
    else if (window.confirm(preview.confirmation)) await importJson(json);
    event.target.value = '';
  };

  return (
    <header className="topbar" aria-label="편집기 도구 모음">
      <div className="brand-cluster">
        <button
          className="brand-mark"
          type="button"
          onClick={() => void showGallery()}
          aria-label="프로젝트 갤러리 열기"
        >
          <span />
          <span />
          <span />
        </button>
        <input
          key={`${document.metadata.id}-${document.metadata.name}`}
          aria-label="공원 이름"
          className="project-name"
          defaultValue={document.metadata.name}
          maxLength={80}
          onBlur={(event) => renameProject(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </div>

      <div className="toolbar-group" role="toolbar" aria-label="변형 도구">
        {tools.map((tool) => (
          <button
            key={tool.id}
            aria-keyshortcuts={tool.key}
            aria-label={`${tool.label} 도구 (${tool.key})`}
            aria-pressed={activeTool === tool.id}
            className="tool-button"
            data-active={activeTool === tool.id}
            type="button"
            onClick={() => setTool(tool.id)}
          >
            <Icon name={tool.icon} />
            <span className="tooltip">
              {tool.label} · {tool.key}
            </span>
          </button>
        ))}
        <span className="toolbar-divider" aria-hidden="true" />
        <button
          className="tool-button"
          disabled={!undoCount}
          type="button"
          aria-label="실행 취소"
          onClick={undo}
        >
          <Icon name="undo" />
        </button>
        <button
          className="tool-button"
          disabled={!redoCount}
          type="button"
          aria-label="다시 실행"
          onClick={redo}
        >
          <Icon name="redo" />
        </button>
        <button
          aria-keyshortcuts="F"
          aria-label="선택에 초점 맞추기 (F)"
          className="tool-button"
          disabled={!primaryId}
          type="button"
          onClick={() => window.dispatchEvent(new Event(FOCUS_SELECTION_EVENT))}
        >
          <Icon name="focus" />
        </button>
      </div>

      <div className="topbar-actions">
        <input
          ref={fileInput}
          hidden
          tabIndex={-1}
          aria-label="JSON 파일 선택"
          type="file"
          accept="application/json,.json"
          onChange={(event) => void loadFile(event)}
        />
        <button
          className="icon-action"
          type="button"
          onClick={() => fileInput.current?.click()}
          aria-label="JSON 가져오기"
        >
          <Icon name="import" />
        </button>
        <button className="icon-action" type="button" onClick={download} aria-label="JSON 내보내기">
          <Icon name="export" />
        </button>
        <button
          className="icon-action"
          type="button"
          onClick={onOpenSettings}
          aria-label="설정 열기"
        >
          <Icon name="settings" />
        </button>
        <button
          className="save-button"
          data-status={saveStatus}
          disabled={saveStatus === 'saving'}
          type="button"
          onClick={() => void saveWithPreview()}
        >
          <Icon name="save" />
          {saveStatus === 'saving' ? '저장 중' : saveStatus === 'clean' ? '저장됨' : '저장'}
        </button>
        <button className="play-button" type="button" onClick={enterPlay}>
          <Icon name="play" />
          체험하기
        </button>
      </div>
    </header>
  );
}
