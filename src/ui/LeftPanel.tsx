import { useMemo, useState, type KeyboardEvent } from 'react';

import { useParkStore } from '../application';
import type { EntityType } from '../domain';
import { Icon, type IconName } from './Icon';

const modules: {
  type: EntityType;
  label: string;
  icon: IconName;
  color: string;
  category: string;
}[] = [
  { type: 'ground', label: '잔디 타일', icon: 'grid', color: 'var(--leaf)', category: '바닥' },
  { type: 'path', label: '산책로', icon: 'path', color: 'var(--butter)', category: '바닥' },
  { type: 'platform', label: '플랫폼', icon: 'cube', color: 'var(--lavender)', category: '구조' },
  { type: 'slope', label: '램프', icon: 'layers', color: 'var(--coral)', category: '구조' },
  { type: 'railing', label: '난간', icon: 'layers', color: 'var(--mint)', category: '구조' },
  { type: 'plant', label: '식재', icon: 'tree', color: 'var(--leaf)', category: '자연' },
  { type: 'light', label: '조명', icon: 'lamp', color: 'var(--butter)', category: '시설' },
  { type: 'seating', label: '벤치', icon: 'bench', color: 'var(--coral)', category: '시설' },
  { type: 'decoration', label: '플랜터', icon: 'leaf', color: 'var(--mint)', category: '시설' },
];

const entityTypeLabels: Record<EntityType, string> = Object.fromEntries(
  modules.map((module) => [module.type, module.label]),
) as Record<EntityType, string>;

export function LeftPanel() {
  const [tab, setTab] = useState<'modules' | 'scene'>('modules');
  const [query, setQuery] = useState('');
  const beginEntityPlacement = useParkStore((state) => state.beginEntityPlacement);
  const document = useParkStore((state) => state.document);
  const selectedIds = useParkStore((state) => state.selectedIds);
  const select = useParkStore((state) => state.select);
  const filtered = useMemo(
    () =>
      document.entities.filter((entity) =>
        `${entity.name} ${entity.type}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
      ),
    [document.entities, query],
  );
  const moveTabFocus = (event: KeyboardEvent<HTMLButtonElement>, current: 'modules' | 'scene') => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === 'Home'
        ? 'modules'
        : event.key === 'End'
          ? 'scene'
          : current === 'modules'
            ? 'scene'
            : 'modules';
    setTab(next);
    globalThis.document.getElementById(`${next === 'modules' ? 'module' : 'scene'}-tab`)?.focus();
  };

  return (
    <aside className="left-panel" aria-label="공원 모듈 및 장면 트리">
      <div className="panel-tabs" role="tablist" aria-label="왼쪽 패널">
        <button
          aria-controls="module-panel"
          aria-selected={tab === 'modules'}
          className="panel-tab"
          id="module-tab"
          role="tab"
          tabIndex={tab === 'modules' ? 0 : -1}
          type="button"
          onKeyDown={(event) => moveTabFocus(event, 'modules')}
          onClick={() => setTab('modules')}
        >
          <Icon name="cube" size={18} /> 모듈
        </button>
        <button
          aria-controls="scene-panel"
          aria-selected={tab === 'scene'}
          className="panel-tab"
          id="scene-tab"
          role="tab"
          tabIndex={tab === 'scene' ? 0 : -1}
          type="button"
          onKeyDown={(event) => moveTabFocus(event, 'scene')}
          onClick={() => setTab('scene')}
        >
          <Icon name="layers" size={18} /> 장면
        </button>
      </div>

      {tab === 'modules' ? (
        <div
          id="module-panel"
          role="tabpanel"
          aria-labelledby="module-tab"
          className="panel-scroll"
        >
          <div className="panel-heading">
            <div>
              <span className="eyebrow">PASTEL TOY KIT</span>
              <h2>공원 모듈</h2>
            </div>
            <span className="count-badge">{modules.length}</span>
          </div>
          <p className="panel-help">카드를 고른 뒤 작업대에서 미리보기를 확인하고 배치합니다.</p>
          <div className="module-grid">
            {modules.map((module) => (
              <button
                key={module.type}
                aria-label={`${module.label} 추가, ${module.category}`}
                className="module-card"
                type="button"
                onClick={() => beginEntityPlacement(module.type)}
              >
                <span
                  className="module-preview"
                  style={{ '--module-color': module.color } as React.CSSProperties}
                >
                  <Icon name={module.icon} size={28} />
                </span>
                <strong>{module.label}</strong>
                <small>{module.category}</small>
                <span className="module-add" aria-hidden="true">
                  <Icon name="add" size={15} />
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div id="scene-panel" role="tabpanel" aria-labelledby="scene-tab" className="panel-scroll">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SCENE TREE</span>
              <h2>장면 트리</h2>
            </div>
            <span className="count-badge">{document.entities.length}</span>
          </div>
          <label className="search-field">
            <span className="sr-only">장면 검색</span>
            <Icon name="focus" size={17} />
            <input
              value={query}
              placeholder="이름 또는 종류 검색"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <ul className="scene-list" aria-label="공원 모듈 목록">
            {filtered.map((entity) => (
              <li key={entity.id}>
                <button
                  aria-label={`${entity.name}, ${entityTypeLabels[entity.type]}, ${
                    selectedIds.includes(entity.id) ? '선택됨' : '선택 안 됨'
                  }${entity.locked ? ', 잠김' : ''}`}
                  aria-pressed={selectedIds.includes(entity.id)}
                  className="scene-row"
                  data-selected={selectedIds.includes(entity.id)}
                  type="button"
                  onClick={(event) =>
                    select(entity.id, event.shiftKey || event.metaKey || event.ctrlKey)
                  }
                >
                  <span className={`entity-dot entity-${entity.type}`} aria-hidden="true" />
                  <span>
                    <strong>{entity.name}</strong>
                    <small>{entity.type}</small>
                  </span>
                  <span className="scene-state-mark" aria-hidden="true">
                    {selectedIds.includes(entity.id) ? '✓' : entity.locked ? '⌁' : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!filtered.length && <p className="empty-panel">검색 결과가 없습니다.</p>}
        </div>
      )}
    </aside>
  );
}
