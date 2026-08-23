import { useRef, type ChangeEvent } from 'react';

import { createImportPreview, downloadJsonFile, useParkStore } from '../application';
import type { UUID } from '../domain';
import { Icon } from './Icon';

const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ProjectGallery() {
  const projects = useParkStore((state) => state.projects);
  const corruptProjects = useParkStore((state) => state.corruptProjects);
  const busy = useParkStore((state) => state.busy);
  const createProject = useParkStore((state) => state.createProject);
  const openProject = useParkStore((state) => state.openProject);
  const duplicateProject = useParkStore((state) => state.duplicateProject);
  const deleteProject = useParkStore((state) => state.deleteProject);
  const exportCorruptProject = useParkStore((state) => state.exportCorruptProject);
  const importJson = useParkStore((state) => state.importJson);
  const fileInput = useRef<HTMLInputElement>(null);

  const confirmDelete = async (id: UUID, name: string) => {
    if (window.confirm(`“${name}” 프로젝트를 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)) {
      await deleteProject(id);
    }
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

  const downloadCorruptProject = async (key: string) => {
    const json = await exportCorruptProject(key);
    if (json) downloadJsonFile(json, `pastel-park-recovery-${key}.json`);
  };

  return (
    <main className="gallery-screen" id="main-content" aria-busy={busy}>
      <header className="gallery-header">
        <div className="gallery-brand">
          <span className="brand-mark static" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <div>
            <span className="eyebrow">PASTEL TOY KIT</span>
            <h1>나의 공원</h1>
          </div>
        </div>
        <div className="gallery-actions">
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
            className="secondary-button"
            type="button"
            onClick={() => fileInput.current?.click()}
          >
            <Icon name="import" /> JSON 가져오기
          </button>
          <button
            className="primary-button"
            disabled={busy}
            type="button"
            onClick={() => void createProject()}
          >
            <Icon name="add" /> 새 공원 만들기
          </button>
        </div>
      </header>

      <section className="gallery-content" aria-labelledby="projects-heading">
        <div className="gallery-intro">
          <div>
            <span className="eyebrow">LOCAL PROJECTS</span>
            <h2 id="projects-heading">이어서 만들기</h2>
          </div>
          <p>모든 프로젝트는 이 브라우저에 안전하게 저장됩니다.</p>
        </div>
        <div className="project-grid">
          {!projects.length && !corruptProjects.length && !busy && (
            <p className="gallery-empty" role="status">
              저장된 공원이 아직 없습니다. 새 파스텔 공원을 만들어 보세요.
            </p>
          )}
          {busy && (
            <p className="gallery-loading" role="status">
              프로젝트를 불러오는 중입니다…
            </p>
          )}
          {projects.map((project, index) => (
            <article className="project-card" key={project.id}>
              <button
                className="project-open"
                type="button"
                aria-label={`${project.name}, ${project.entityCount}개 모듈, 프로젝트 열기`}
                onClick={() => void openProject(project.id)}
              >
                <span className={`project-preview preview-${index % 4}`}>
                  {project.thumbnail?.dataUrl ? (
                    <img src={project.thumbnail.dataUrl} alt="" />
                  ) : (
                    <span className="mini-park" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <b />
                      <b />
                      <em />
                    </span>
                  )}
                </span>
                <span className="project-info">
                  <strong>{project.name}</strong>
                  <small>
                    v{project.schemaVersion} · {project.entityCount}개 모듈 ·{' '}
                    {dateFormatter.format(new Date(project.updatedAt))}
                  </small>
                </span>
              </button>
              <div className="project-card-actions">
                <button
                  type="button"
                  onClick={() => void duplicateProject(project.id)}
                  aria-label={`${project.name} 복제`}
                >
                  <Icon name="duplicate" size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDelete(project.id, project.name)}
                  aria-label={`${project.name} 삭제`}
                >
                  <Icon name="delete" size={18} />
                </button>
              </div>
            </article>
          ))}
          {corruptProjects.map((project) => (
            <article className="project-card corrupt-project-card" key={`corrupt-${project.key}`}>
              <div
                className="project-open"
                role="group"
                aria-label={`손상 프로젝트 ${project.key}`}
              >
                <span className="project-preview preview-corrupt" aria-hidden="true">
                  <Icon name="reset" size={30} />
                </span>
                <span className="project-info">
                  <strong>복구가 필요한 프로젝트</strong>
                  <small>{project.issues[0]?.message ?? '저장 레코드를 읽을 수 없습니다.'}</small>
                </span>
              </div>
              <div className="project-card-actions">
                <button
                  type="button"
                  onClick={() => void downloadCorruptProject(project.key)}
                  aria-label={`손상 프로젝트 ${project.key} 원본 JSON 내보내기`}
                >
                  <Icon name="export" size={18} />
                </button>
              </div>
            </article>
          ))}
          <button
            className="new-project-card"
            type="button"
            aria-label="새 공원 만들기, 파스텔 모듈로 시작"
            onClick={() => void createProject()}
          >
            <span>
              <Icon name="add" size={28} />
            </span>
            <strong>새 공원</strong>
            <small>파스텔 모듈로 시작하기</small>
          </button>
        </div>
      </section>
    </main>
  );
}
