import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe, { type AxeResults, type RunOptions } from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../../src/App';
import { useParkStore } from '../../src/application';
import { createEnvironmentPreset } from '../../src/domain';
import { LevelRepository } from '../../src/storage';

vi.mock('../../src/scene', () => ({
  ParkCanvas: () => <div aria-label="3D 공원 테스트 화면" role="img" />,
}));

vi.mock('../../src/scene/ParkCanvas', () => ({
  ParkCanvas: () => <div aria-label="3D 공원 테스트 화면" role="img" />,
}));

vi.mock('../../src/platform', async (importOriginal) => {
  const actual = (await importOriginal()) as object;
  return {
    ...actual,
    detectWebGL2Support: () => ({ supported: true }),
  };
});

const initialState = useParkStore.getInitialState();

const wcagAaOptions: RunOptions = {
  runOnly: {
    type: 'tag',
    values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'],
  },
  // jsdom does not calculate layout or rendered colors. Contrast remains a required manual/browser check.
  rules: {
    'color-contrast': { enabled: false },
  },
};

const formatAxeViolations = (results: AxeResults): string =>
  results.violations
    .map(
      (violation) =>
        `${violation.id} (${violation.impact ?? 'impact unknown'}): ${violation.help}\n${violation.nodes
          .map((node) => `  ${node.target.join(' > ')}: ${node.failureSummary ?? ''}`)
          .join('\n')}`,
    )
    .join('\n\n');

async function expectNoWcagAaViolations(root: Element): Promise<void> {
  const results = await axe.run(root, wcagAaOptions);
  expect(results.violations, formatAxeViolations(results)).toEqual([]);
}

function showEditor(): void {
  useParkStore.setState(
    {
      ...initialState,
      initialized: true,
      screen: 'editor',
    },
    true,
  );
}

async function placeFromPalette(
  user: ReturnType<typeof userEvent.setup>,
  accessibleName: string,
): Promise<void> {
  await user.click(screen.getByRole('button', { name: accessibleName }));
  await user.click(screen.getByRole('button', { name: '이 위치에 배치' }));
}

describe('Pastel Park Creator UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('WebGL2RenderingContext', class {});
    showEditor();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows a loading state and then enters the editor', async () => {
    useParkStore.setState(
      {
        ...initialState,
        initialized: false,
      },
      true,
    );

    render(<App />);

    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    expect(
      screen.getByRole('heading', { name: '파스텔 공원을 준비하고 있어요' }),
    ).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: '공원 모듈' })).toBeInTheDocument();
    expect(screen.queryByText('파스텔 공원을 준비하고 있어요')).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');
  });

  it('adds a module and selects another module through the keyboard-accessible scene tree', async () => {
    const user = userEvent.setup();
    render(<App />);
    const originalCount = useParkStore.getState().document.entities.length;

    const addBench = screen.getByRole('button', { name: '벤치 추가, 시설' });
    addBench.focus();
    await user.keyboard('{Enter}');

    expect(useParkStore.getState().document.entities).toHaveLength(originalCount);
    expect(screen.getByText('새 seating 배치 미리보기')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '이 위치에 배치' }));

    expect(useParkStore.getState().document.entities, useParkStore.getState().error).toHaveLength(
      originalCount + 1,
    );
    expect(useParkStore.getState().document.entities.at(-1)?.type).toBe('seating');
    expect(screen.getByRole('heading', { name: '새 seating' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '이동 도구 (G)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const sceneTab = screen.getByRole('tab', { name: /장면/u });
    sceneTab.focus();
    await user.keyboard('{Enter}');
    expect(sceneTab).toHaveAttribute('aria-selected', 'true');

    const sceneTree = screen.getByRole('list', { name: '공원 모듈 목록' });
    const existingBench = within(sceneTree).getByRole('button', {
      name: '코랄 벤치, 벤치, 선택 안 됨',
    });
    existingBench.focus();
    await user.keyboard('{Enter}');

    expect(existingBench).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: '코랄 벤치' })).toBeInTheDocument();
    expect(useParkStore.getState().primaryId).toBe(
      useParkStore.getState().document.entities.find((entity) => entity.name === '코랄 벤치')?.id,
    );

    existingBench.blur();
    await user.keyboard('f');
    expect(screen.getByText('코랄 벤치에 카메라 초점을 맞췄습니다.')).toBeInTheDocument();
  });

  it('previews a palette module without mutating the document and cancels with Escape', async () => {
    const user = userEvent.setup();
    render(<App />);
    const original = useParkStore.getState().document;
    const moduleButton = screen.getByRole('button', { name: '조명 추가, 시설' });

    await user.click(moduleButton);
    expect(useParkStore.getState().document).toBe(original);
    expect(useParkStore.getState().pendingPlacement?.type).toBe('light');
    expect(screen.getByText('새 light 배치 미리보기')).toBeInTheDocument();

    moduleButton.blur();
    await user.keyboard('{Escape}');
    expect(useParkStore.getState().pendingPlacement).toBeUndefined();
    expect(useParkStore.getState().document).toBe(original);
    expect(screen.queryByText('새 light 배치 미리보기')).not.toBeInTheDocument();
  });

  it('does not clear selection when a gizmo has already consumed Escape', () => {
    const editable = useParkStore.getState().document.entities.find((entity) => !entity.locked)!;
    useParkStore.getState().select(editable.id);
    render(<App />);

    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    escape.preventDefault();
    act(() => window.dispatchEvent(escape));

    expect(useParkStore.getState().selectedIds).toEqual([editable.id]);
  });

  it('supports undo, save, and delete keyboard shortcuts without hijacking text inputs', async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => {});
    useParkStore.setState({ save });
    render(<App />);
    const originalCount = useParkStore.getState().document.entities.length;
    const addPlant = screen.getByRole('button', { name: '식재 추가, 자연' });
    const placePlant = async () => {
      await user.click(addPlant);
      await user.click(screen.getByRole('button', { name: '이 위치에 배치' }));
    };

    await placePlant();
    expect(useParkStore.getState().document.entities, useParkStore.getState().error).toHaveLength(
      originalCount + 1,
    );
    addPlant.blur();
    await user.keyboard('{Control>}z{/Control}');
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount);
    expect(useParkStore.getState().selectedIds).toHaveLength(0);
    expect(useParkStore.getState().primaryId).toBeUndefined();
    expect(screen.getByRole('button', { name: '잠기지 않은 선택 삭제' })).toBeDisabled();

    await user.keyboard('{Control>}s{/Control}');
    expect(save).toHaveBeenCalledTimes(1);

    await placePlant();
    expect(useParkStore.getState().selectedIds).toHaveLength(1);
    addPlant.blur();
    await user.keyboard('{Delete}');
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount);
    expect(useParkStore.getState().selectedIds).toHaveLength(0);

    await placePlant();
    const projectName = screen.getByRole('textbox', { name: '공원 이름' });
    projectName.focus();
    fireEvent.keyDown(projectName, { key: 'Delete', code: 'Delete' });
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 1);
  });

  it('coalesces continuous Inspector typing into one undo entry', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: /장면/u }));
    const bench = within(screen.getByRole('list', { name: '공원 모듈 목록' })).getByRole('button', {
      name: '코랄 벤치, 벤치, 선택 안 됨',
    });
    await user.click(bench);
    const name = screen.getByRole('textbox', { name: '이름' });
    name.focus();

    fireEvent.change(name, { target: { value: '코랄' } });
    fireEvent.change(name, { target: { value: '코랄 벤' } });
    fireEvent.change(name, { target: { value: '코랄 벤치 새 이름' } });

    expect(useParkStore.getState().undoStack).toHaveLength(1);
    name.blur();
    await user.keyboard('{Control>}z{/Control}');
    expect(screen.getByRole('textbox', { name: '이름' })).toHaveValue('코랄 벤치');
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(screen.getByRole('textbox', { name: '이름' })).toHaveValue('코랄 벤치 새 이름');
  });

  it('explains invalid Inspector ranges inline and exposes the default ground color', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: /장면/u }));
    await user.click(
      within(screen.getByRole('list', { name: '공원 모듈 목록' })).getByRole('button', {
        name: '코랄 벤치, 벤치, 선택 안 됨',
      }),
    );

    const seats = screen.getByRole('spinbutton', { name: '좌석 수' });
    fireEvent.change(seats, { target: { value: '0' } });
    expect(seats).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('1 이상 12 이하로 입력해 주세요.')).toBeInTheDocument();
    expect(
      useParkStore.getState().document.entities.find((entity) => entity.type === 'seating')?.params,
    ).toMatchObject({ seats: 3 });

    act(() => useParkStore.getState().updateEnvironment({ ambientIntensity: 1.1 }));
    expect(screen.queryByText('1 이상 12 이하로 입력해 주세요.')).not.toBeInTheDocument();
    fireEvent.change(seats, { target: { value: '0' } });
    expect(screen.getByText('1 이상 12 이하로 입력해 주세요.')).toBeInTheDocument();
    act(() => useParkStore.getState().undo());
    expect(screen.queryByText('1 이상 12 이하로 입력해 주세요.')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: '재질' }), 'metal');
    const selectedAppearance = useParkStore
      .getState()
      .document.entities.find((entity) => entity.type === 'seating')?.appearance;
    expect(selectedAppearance).toMatchObject({
      material: 'metal',
      metalness: 0.72,
      roughness: 0.38,
    });

    act(() => useParkStore.getState().clearSelection());
    await user.click(screen.getByRole('button', { name: '라벤더 저녁' }));
    expect(useParkStore.getState().document.environment).toEqual(
      createEnvironmentPreset('lavender-evening'),
    );
    const groundColor = screen.getByLabelText('기본 지면색');
    fireEvent.change(groundColor, { target: { value: '#88cc99' } });
    expect(useParkStore.getState().document.environment.groundColor).toBe('#88cc99');

    const spawnX = screen.getByRole('spinbutton', { name: '시작 지점 X' });
    const originalSpawnX = useParkStore.getState().document.spawn.position.x;
    fireEvent.change(spawnX, { target: { value: '' } });
    expect(spawnX).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('유효한 숫자를 입력해 주세요.');
    expect(useParkStore.getState().document.spawn.position.x).toBe(originalSpawnX);

    fireEvent.change(spawnX, { target: { value: '10001' } });
    expect(screen.getByRole('alert')).toHaveTextContent('-10000 이상 10000 이하로 입력해 주세요.');
    expect(useParkStore.getState().document.spawn.position.x).toBe(originalSpawnX);

    await user.click(
      within(screen.getByRole('list', { name: '공원 모듈 목록' })).getByRole('button', {
        name: '코랄 벤치, 벤치, 선택 안 됨',
      }),
    );
    expect(screen.queryByText('1 이상 12 이하로 입력해 주세요.')).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: '좌석 수' })).toHaveAttribute(
      'aria-invalid',
      'false',
    );
  });

  it('reconciles additive selection and protects locked modules from editing commands', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: /장면/u }));

    const sceneTree = screen.getByRole('list', { name: '공원 모듈 목록' });
    const bench = within(sceneTree).getByRole('button', {
      name: '코랄 벤치, 벤치, 선택 안 됨',
    });
    await user.click(bench);
    fireEvent.click(bench, { shiftKey: true });

    expect(useParkStore.getState().selectedIds).toHaveLength(0);
    expect(useParkStore.getState().primaryId).toBeUndefined();
    expect(screen.getByRole('heading', { name: '공원 환경' })).toBeInTheDocument();

    const ground = within(sceneTree).getByRole('button', {
      name: '민트 잔디 베이스, 잔디 타일, 선택 안 됨, 잠김',
    });
    await user.click(ground);
    const originalCount = useParkStore.getState().document.entities.length;
    const originalName = useParkStore.getState().document.entities[0]?.name;

    expect(screen.getByRole('button', { name: '잠기지 않은 선택 삭제' })).toBeDisabled();
    ground.blur();
    await user.keyboard('{Delete}');
    await user.keyboard('{Control>}d{/Control}');
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount);

    fireEvent.change(screen.getByRole('textbox', { name: '이름' }), {
      target: { value: '잠금 우회 이름' },
    });
    expect(useParkStore.getState().document.entities[0]?.name).toBe(originalName);
  });

  it('keeps the document dirty when another edit lands during an in-flight save', async () => {
    const user = userEvent.setup();
    let releaseSave = (): void => {};
    let markSaveStarted = (): void => {};
    const saveBarrier = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });
    const saveStarted = new Promise<void>((resolve) => {
      markSaveStarted = resolve;
    });
    const originalSave = LevelRepository.prototype.save;
    vi.spyOn(LevelRepository.prototype, 'save').mockImplementation(async function (
      this: LevelRepository,
      document,
      options,
    ) {
      markSaveStarted();
      await saveBarrier;
      return originalSave.call(this, document, options);
    });
    render(<App />);

    await placeFromPalette(user, '산책로 추가, 바닥');
    const savingRevision = useParkStore.getState().revision;
    let savePromise: Promise<void> | undefined;
    act(() => {
      savePromise = useParkStore.getState().save();
    });
    await saveStarted;
    expect(useParkStore.getState().saveStatus).toBe('saving');

    await placeFromPalette(user, '식재 추가, 자연');
    expect(useParkStore.getState().revision).toBe(savingRevision + 1);
    releaseSave();
    await act(async () => savePromise);

    expect(useParkStore.getState().savedRevision).toBe(savingRevision);
    expect(useParkStore.getState().saveStatus).toBe('dirty');
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();
  });

  it('persists a pending edit before visiting the gallery and reopening the project', async () => {
    const user = userEvent.setup();
    render(<App />);
    const originalCount = useParkStore.getState().document.entities.length;
    const projectName = useParkStore.getState().document.metadata.name;

    await placeFromPalette(user, '산책로 추가, 바닥');
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 1);

    await user.click(screen.getByRole('button', { name: '프로젝트 갤러리 열기' }));
    expect(await screen.findByRole('heading', { name: '나의 공원' })).toBeInTheDocument();

    await user.click(
      await screen.findByRole('button', {
        name: `${projectName}, ${originalCount + 1}개 모듈, 프로젝트 열기`,
      }),
    );

    expect(await screen.findByRole('heading', { name: '공원 모듈' })).toBeInTheDocument();
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 1);
    expect(useParkStore.getState().document.entities.at(-1)?.type).toBe('path');
  });

  it('persists an edit made while the gallery transition save is in flight', async () => {
    const user = userEvent.setup();
    let releaseSave = (): void => {};
    let markSaveStarted = (): void => {};
    const saveBarrier = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });
    const saveStarted = new Promise<void>((resolve) => {
      markSaveStarted = resolve;
    });
    const originalSave = LevelRepository.prototype.save;
    vi.spyOn(LevelRepository.prototype, 'save').mockImplementation(async function (
      this: LevelRepository,
      document,
      options,
    ) {
      markSaveStarted();
      await saveBarrier;
      return originalSave.call(this, document, options);
    });
    render(<App />);
    const originalCount = useParkStore.getState().document.entities.length;
    const projectName = useParkStore.getState().document.metadata.name;

    await placeFromPalette(user, '산책로 추가, 바닥');
    await user.click(screen.getByRole('button', { name: '프로젝트 갤러리 열기' }));
    await saveStarted;

    await placeFromPalette(user, '식재 추가, 자연');
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 2);
    act(() => releaseSave());

    expect(await screen.findByRole('heading', { name: '나의 공원' })).toBeInTheDocument();
    await user.click(
      await screen.findByRole('button', {
        name: `${projectName}, ${originalCount + 2}개 모듈, 프로젝트 열기`,
      }),
    );

    expect(await screen.findByRole('heading', { name: '공원 모듈' })).toBeInTheDocument();
    expect(useParkStore.getState().document.entities).toHaveLength(originalCount + 2);
    expect(
      useParkStore
        .getState()
        .document.entities.slice(-2)
        .map((entity) => entity.type),
    ).toEqual(['path', 'plant']);
  });

  it('updates quality, reduced motion, and a play key binding in the settings dialog', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '설정 열기' }));
    const dialog = screen.getByRole('dialog', { name: '편집기 설정' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    const highQuality = within(dialog).getByRole('radio', { name: /높음/u });
    await user.click(highQuality);
    expect(highQuality).toBeChecked();
    expect(useParkStore.getState().settings.quality).toBe('high');

    const reducedMotion = within(dialog).getByRole('checkbox', { name: /모션 줄이기/u });
    await user.click(reducedMotion);
    expect(reducedMotion).toBeChecked();
    expect(useParkStore.getState().settings.reducedMotion).toBe(true);

    const forwardBinding = within(dialog).getByRole('button', { name: '앞으로 이동 키: W' });
    await user.click(forwardBinding);
    expect(forwardBinding).toHaveTextContent('키 입력…');
    fireEvent.keyDown(forwardBinding, { key: 'i', code: 'KeyI' });
    expect(useParkStore.getState().settings.bindings.forward).toBe('KeyI');
    expect(within(dialog).getByRole('button', { name: '앞으로 이동 키: I' })).toBeInTheDocument();
  });

  it('contains modal focus, blocks editor shortcuts, and restores the settings trigger', async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => {});
    useParkStore.setState({ save });
    render(<App />);

    await placeFromPalette(user, '식재 추가, 자연');
    const entityCount = useParkStore.getState().document.entities.length;
    const selectedIds = useParkStore.getState().selectedIds;
    const settingsTrigger = screen.getByRole('button', { name: '설정 열기' });
    await user.click(settingsTrigger);

    const dialog = screen.getByRole('dialog', { name: '편집기 설정' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    const closeButton = within(dialog).getByRole('button', { name: '설정 닫기' });
    closeButton.focus();
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    const doneButton = within(dialog).getByRole('button', { name: '완료' });
    doneButton.focus();
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);

    closeButton.focus();
    await user.keyboard('{Delete}');
    await user.keyboard('{Control>}s{/Control}');
    expect(useParkStore.getState().document.entities).toHaveLength(entityCount);
    expect(useParkStore.getState().selectedIds).toEqual(selectedIds);
    expect(save).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '편집기 설정' })).not.toBeInTheDocument();
    expect(settingsTrigger).toHaveFocus();
    expect(useParkStore.getState().selectedIds).toEqual(selectedIds);
  });

  it('exposes distinct accessible actions for every project-gallery operation', () => {
    const project = initialState.document;
    useParkStore.setState({
      initialized: true,
      screen: 'gallery',
      projects: [
        {
          id: project.metadata.id,
          name: '봄빛 공원',
          schemaVersion: project.schemaVersion,
          updatedAt: '2026-08-23T05:00:00.000Z',
          savedAt: '2026-08-23T05:00:00.000Z',
          revision: 3,
          entityCount: project.entities.length,
        },
      ],
    });

    render(<App />);

    expect(screen.getByRole('heading', { name: '나의 공원' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'JSON 가져오기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '새 공원 만들기' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: `봄빛 공원, ${project.entities.length}개 모듈, 프로젝트 열기`,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '봄빛 공원 복제' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '봄빛 공원 삭제' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '새 공원 만들기, 파스텔 모듈로 시작' }),
    ).toBeInTheDocument();
  });

  it('has no automatically detectable WCAG A/AA violations in the editor', async () => {
    const { container } = render(<App />);

    expect(await screen.findByRole('heading', { name: '공원 모듈' })).toBeInTheDocument();
    await expectNoWcagAaViolations(container);
  });

  it('has no automatically detectable WCAG A/AA violations in the project gallery', async () => {
    const project = initialState.document;
    useParkStore.setState({
      initialized: true,
      screen: 'gallery',
      projects: [
        {
          id: project.metadata.id,
          name: '접근성 확인 공원',
          schemaVersion: project.schemaVersion,
          updatedAt: '2026-08-23T05:00:00.000Z',
          savedAt: '2026-08-23T05:00:00.000Z',
          revision: 1,
          entityCount: project.entities.length,
        },
      ],
    });
    const { container } = render(<App />);

    expect(screen.getByRole('heading', { name: '나의 공원' })).toBeInTheDocument();
    await expectNoWcagAaViolations(container);
  });

  it('has no automatically detectable WCAG A/AA violations in settings', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: '설정 열기' }));
    expect(screen.getByRole('dialog', { name: '편집기 설정' })).toBeInTheDocument();

    await expectNoWcagAaViolations(container);
  });
});
