import { useMemo, useState, type ChangeEvent } from 'react';

import { useParkStore } from '../application';
import {
  createEnvironmentPreset,
  LEVEL_LIMITS,
  type EntityAppearance,
  type ParkEntity,
  type UUID,
  type Vec3,
} from '../domain';
import { appearancePatchForMaterial } from '../scene/materialPresets';
import { Icon } from './Icon';

const materialLabels: Record<EntityAppearance['material'], string> = {
  matte: '매트',
  'soft-plastic': '소프트 플라스틱',
  wood: '나무',
  stone: '스톤',
  metal: '메탈',
  glass: '유리',
  emissive: '발광',
};

const environmentOptions = [
  { preset: 'pastel-day', label: '맑은 파스텔' },
  { preset: 'mint-morning', label: '민트 아침' },
  { preset: 'peach-sunset', label: '피치 노을' },
  { preset: 'lavender-evening', label: '라벤더 저녁' },
] as const;

interface ParameterRule {
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly unit?: string;
}

const parameterRules: Readonly<Record<string, ParameterRule>> = {
  width: { label: '너비', min: 0.1, max: 50, step: 0.1, unit: 'm' },
  depth: { label: '깊이', min: 0.1, max: 50, step: 0.1, unit: 'm' },
  height: { label: '높이', min: 0.05, max: 20, step: 0.05, unit: 'm' },
  length: { label: '길이', min: 0.1, max: 50, step: 0.1, unit: 'm' },
  thickness: { label: '두께', min: 0.02, max: 5, step: 0.02, unit: 'm' },
  cornerRadius: { label: '모서리 반경', min: 0, max: 5, step: 0.05, unit: 'm' },
  rise: { label: '상승 높이', min: 0.1, max: 10, step: 0.1, unit: 'm' },
  postSpacing: { label: '기둥 간격', min: 0.1, max: 10, step: 0.05, unit: 'm' },
  canopyScale: { label: '수관 크기', min: 0.2, max: 4, step: 0.1 },
  variation: { label: '변형 seed', min: 0, max: 999, step: 1 },
  intensity: { label: '빛 세기', min: 0, max: 20, step: 0.1 },
  range: { label: '빛 범위', min: 0.5, max: 50, step: 0.5, unit: 'm' },
  seats: { label: '좌석 수', min: 1, max: 12, step: 1 },
  variant: { label: '형태 변형', min: 0, max: 999, step: 1 },
};

const enumOptions: Readonly<Record<string, readonly { value: string; label: string }[]>> = {
  'plant:species': [
    { value: 'round-tree', label: '둥근 나무' },
    { value: 'cone-tree', label: '원뿔 나무' },
    { value: 'shrub', label: '관목' },
    { value: 'flower-cluster', label: '꽃 군집' },
    { value: 'grass-tuft', label: '풀 포기' },
  ],
  'light:style': [
    { value: 'lamp-post', label: '가로등' },
    { value: 'bollard', label: '볼라드 조명' },
    { value: 'string-light', label: '줄 조명' },
  ],
  'seating:style': [
    { value: 'bench', label: '벤치' },
    { value: 'picnic-table', label: '피크닉 테이블' },
    { value: 'stool', label: '스툴' },
  ],
  'decoration:style': [
    { value: 'fountain', label: '분수' },
    { value: 'sign', label: '안내판' },
    { value: 'bin', label: '휴지통' },
    { value: 'planter', label: '화분' },
    { value: 'arch', label: '아치' },
  ],
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="field-label">{children}</span>;
}

export function Inspector() {
  const document = useParkStore((state) => state.document);
  const revision = useParkStore((state) => state.revision);
  const primaryId = useParkStore((state) => state.primaryId);
  const selectedIds = useParkStore((state) => state.selectedIds);
  const snapEnabled = useParkStore((state) => state.snapEnabled);
  const snapSize = useParkStore((state) => state.snapSize);
  const updateEntity = useParkStore((state) => state.updateEntity);
  const updateEnvironment = useParkStore((state) => state.updateEnvironment);
  const updateSpawn = useParkStore((state) => state.updateSpawn);
  const spawnEditing = useParkStore((state) => state.spawnEditing);
  const setSpawnEditing = useParkStore((state) => state.setSpawnEditing);
  const [fieldErrorState, setFieldErrorState] = useState<{
    readonly revision: number;
    readonly messages: Record<string, string>;
  }>({ revision, messages: {} });
  const fieldErrors = fieldErrorState.revision === revision ? fieldErrorState.messages : {};
  const entity = useMemo(
    () => document.entities.find((candidate) => candidate.id === primaryId),
    [document.entities, primaryId],
  );

  const setFieldError = (key: string, message: string | undefined) =>
    setFieldErrorState((current) => {
      const messages = current.revision === revision ? current.messages : {};
      if (message) return { revision, messages: { ...messages, [key]: message } };
      if (!(key in messages)) return { revision, messages };
      const next = { ...messages };
      delete next[key];
      return { revision, messages: next };
    });

  const parameterError = (key: string, value: number): string | undefined => {
    const rule = parameterRules[key];
    if (!Number.isFinite(value)) return '유효한 숫자를 입력해 주세요.';
    if (!rule) return undefined;
    if (value < rule.min || value > rule.max) {
      return `${rule.min}${rule.unit ? ` ${rule.unit}` : ''} 이상 ${rule.max}${rule.unit ? ` ${rule.unit}` : ''} 이하로 입력해 주세요.`;
    }
    if (rule.step === 1 && !Number.isInteger(value)) return '정수를 입력해 주세요.';
    return undefined;
  };

  const spawnError = (axis: 'x' | 'y' | 'z' | 'yaw', value: number): string | undefined => {
    if (!Number.isFinite(value)) return '유효한 숫자를 입력해 주세요.';
    const limit = axis === 'yaw' ? 360_000 : LEVEL_LIMITS.maxCoordinate;
    if (value < -limit || value > limit) {
      return `${-limit} 이상 ${limit} 이하로 입력해 주세요.`;
    }
    return undefined;
  };

  const snap = (value: number) => (snapEnabled ? Math.round(value / snapSize) * snapSize : value);

  const updateVector = (
    id: UUID,
    section: 'position' | 'rotation' | 'scale',
    axis: keyof Vec3,
    value: number,
  ) => {
    if (!Number.isFinite(value)) return;
    updateEntity(
      id,
      (current) =>
        ({
          ...current,
          transform: {
            ...current.transform,
            [section]: {
              ...current.transform[section],
              [axis]: section === 'position' ? snap(value) : value,
            },
          },
        }) as ParkEntity,
      `${section} 변경`,
      `entity:${id}:transform:${section}:${axis}`,
    );
  };

  const patch = (id: UUID, values: Partial<ParkEntity>, historyGroup?: string) =>
    updateEntity(
      id,
      (current) => ({ ...current, ...values }) as ParkEntity,
      '모듈 변경',
      historyGroup,
    );

  const patchAppearance = (id: UUID, values: Partial<EntityAppearance>) =>
    updateEntity(
      id,
      (current) =>
        ({
          ...current,
          appearance: { ...current.appearance, ...values },
        }) as ParkEntity,
      '재질 변경',
      `entity:${id}:appearance:${Object.keys(values).sort().join(',')}`,
    );

  const patchParam = (id: UUID, key: string, value: number | string | boolean) =>
    updateEntity(
      id,
      (current) =>
        ({
          ...current,
          params: { ...current.params, [key]: value },
        }) as ParkEntity,
      `${key} 변경`,
      `entity:${id}:param:${key}`,
    );

  return (
    <aside className="inspector" aria-label="속성 검사기">
      <div className="inspector-title">
        <div>
          <span className="eyebrow">INSPECTOR</span>
          <h2>
            {entity
              ? entity.name
              : selectedIds.length > 1
                ? `${selectedIds.length}개 선택`
                : '공원 환경'}
          </h2>
        </div>
        <span className="inspector-icon">
          <Icon name={entity ? 'cube' : 'settings'} />
        </span>
      </div>

      {entity ? (
        <div className="inspector-scroll">
          <section className="inspector-section">
            <h3>기본 정보</h3>
            <label className="stacked-field">
              <FieldLabel>이름</FieldLabel>
              <input
                disabled={entity.locked}
                value={entity.name}
                maxLength={80}
                onChange={(event) =>
                  patch(entity.id, { name: event.target.value }, `entity:${entity.id}:name`)
                }
              />
            </label>
            <div className="toggle-row">
              <label>
                <input
                  disabled={entity.locked}
                  type="checkbox"
                  checked={entity.visible}
                  onChange={(event) => patch(entity.id, { visible: event.target.checked })}
                />{' '}
                표시
              </label>
              <label>
                <input
                  disabled={entity.locked}
                  type="checkbox"
                  checked={entity.collision?.enabled ?? true}
                  onChange={(event) =>
                    patch(entity.id, { collision: { enabled: event.target.checked } })
                  }
                />{' '}
                충돌
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={entity.locked}
                  onChange={(event) => patch(entity.id, { locked: event.target.checked })}
                />{' '}
                잠금
              </label>
            </div>
          </section>

          {entity.locked && (
            <p className="locked-notice" role="status">
              이 모듈은 잠겨 있습니다. 편집하려면 잠금을 해제하세요.
            </p>
          )}
          <fieldset className="inspector-fields" disabled={entity.locked}>
            {(['position', 'rotation', 'scale'] as const).map((section) => {
              const sectionErrors = (['x', 'y', 'z'] as const)
                .map((axis) => fieldErrors[`${entity.id}:transform:${section}:${axis}`])
                .filter((message): message is string => Boolean(message));
              return (
                <section className="inspector-section" key={section}>
                  <h3>
                    {section === 'position' ? '위치' : section === 'rotation' ? '회전' : '크기'}
                  </h3>
                  <div className="vector-grid">
                    {(['x', 'y', 'z'] as const).map((axis) => {
                      const errorKey = `${entity.id}:transform:${section}:${axis}`;
                      const error = fieldErrors[errorKey];
                      const errorId = `${entity.id}-${section}-${axis}-error`;
                      return (
                        <label key={axis} className={`axis-field axis-${axis}`}>
                          <span>{axis.toUpperCase()}</span>
                          <input
                            aria-describedby={error ? errorId : undefined}
                            aria-invalid={Boolean(error)}
                            aria-label={`${section} ${axis}`}
                            type="number"
                            step={
                              section === 'rotation'
                                ? 15
                                : section === 'scale'
                                  ? 0.1
                                  : snapEnabled
                                    ? snapSize
                                    : 0.1
                            }
                            min={section === 'scale' ? 0.1 : undefined}
                            value={Number(entity.transform[section][axis].toFixed(2))}
                            onChange={(event) => {
                              const value = event.target.valueAsNumber;
                              const errorMessage = !Number.isFinite(value)
                                ? '유효한 숫자를 입력해 주세요.'
                                : section === 'scale' && value < 0.1
                                  ? '크기는 0.1 이상이어야 합니다.'
                                  : undefined;
                              setFieldError(errorKey, errorMessage);
                              if (!errorMessage) updateVector(entity.id, section, axis, value);
                            }}
                          />
                          {error && (
                            <span className="sr-only" id={errorId}>
                              {error}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                  {sectionErrors.length > 0 && (
                    <small className="field-error" role="alert">
                      {sectionErrors[0]}
                    </small>
                  )}
                </section>
              );
            })}

            <section className="inspector-section">
              <h3>형상</h3>
              <div className="parameter-list">
                {Object.entries(entity.params).map(([key, value]) => {
                  const errorKey = `${entity.id}:param:${key}`;
                  const error = fieldErrors[errorKey];
                  const errorId = `${entity.id}-param-${key}-error`;
                  return (
                    <label className="parameter-field" key={key}>
                      <FieldLabel>
                        {parameterRules[key]?.label ?? key}
                        {parameterRules[key]?.unit ? ` (${parameterRules[key].unit})` : ''}
                      </FieldLabel>
                      {typeof value === 'boolean' ? (
                        <input
                          type="checkbox"
                          checked={value}
                          onChange={(event) => patchParam(entity.id, key, event.target.checked)}
                        />
                      ) : typeof value === 'number' ? (
                        <input
                          aria-describedby={error ? errorId : undefined}
                          aria-invalid={Boolean(error)}
                          aria-label={parameterRules[key]?.label ?? key}
                          type="number"
                          min={parameterRules[key]?.min ?? 0}
                          max={parameterRules[key]?.max}
                          step={parameterRules[key]?.step ?? 0.1}
                          value={value}
                          onChange={(event) => {
                            const next = event.target.valueAsNumber;
                            const nextError = parameterError(key, next);
                            setFieldError(errorKey, nextError);
                            if (!nextError) patchParam(entity.id, key, next);
                          }}
                        />
                      ) : enumOptions[`${entity.type}:${key}`] ? (
                        <select
                          value={value}
                          onChange={(event) => patchParam(entity.id, key, event.target.value)}
                        >
                          {enumOptions[`${entity.type}:${key}`]!.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          value={value}
                          onChange={(event) => patchParam(entity.id, key, event.target.value)}
                        />
                      )}
                      {error && (
                        <small className="field-error" id={errorId} role="alert">
                          {error}
                        </small>
                      )}
                    </label>
                  );
                })}
              </div>
            </section>

            <section className="inspector-section">
              <h3>표현</h3>
              <label className="parameter-field">
                <FieldLabel>색상</FieldLabel>
                <span className="color-control">
                  <input
                    type="color"
                    value={entity.appearance.color}
                    onChange={(event) => patchAppearance(entity.id, { color: event.target.value })}
                  />
                  <code>{entity.appearance.color.toUpperCase()}</code>
                </span>
              </label>
              <label className="parameter-field">
                <FieldLabel>재질</FieldLabel>
                <select
                  value={entity.appearance.material}
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    patchAppearance(
                      entity.id,
                      appearancePatchForMaterial(
                        event.target.value as EntityAppearance['material'],
                      ),
                    )
                  }
                >
                  {Object.entries(materialLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="parameter-field">
                <FieldLabel>거칠기</FieldLabel>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={entity.appearance.roughness}
                  onChange={(event) =>
                    patchAppearance(entity.id, { roughness: event.target.valueAsNumber })
                  }
                />
              </label>
            </section>
          </fieldset>
        </div>
      ) : (
        <div className="inspector-scroll">
          {selectedIds.length > 1 && (
            <p className="selection-summary">
              장면 트리나 3D 화면에서 한 모듈을 주 선택으로 지정하면 상세 속성을 편집할 수 있습니다.
            </p>
          )}
          <section className="inspector-section">
            <h3>환경 프리셋</h3>
            <div className="preset-grid">
              {environmentOptions.map(({ preset, label }) => {
                const environment = createEnvironmentPreset(preset);
                return (
                  <button
                    key={preset}
                    aria-pressed={document.environment.preset === preset}
                    className="preset-card"
                    data-active={document.environment.preset === preset}
                    type="button"
                    onClick={() => updateEnvironment(environment)}
                  >
                    <span style={{ background: environment.skyColor }} />
                    {label}
                  </button>
                );
              })}
            </div>
            <label className="parameter-field">
              <FieldLabel>하늘색</FieldLabel>
              <input
                type="color"
                value={document.environment.skyColor}
                onChange={(event) =>
                  updateEnvironment({ skyColor: event.target.value }, 'environment:skyColor')
                }
              />
            </label>
            <label className="parameter-field">
              <FieldLabel>기본 지면색</FieldLabel>
              <input
                type="color"
                value={document.environment.groundColor}
                onChange={(event) =>
                  updateEnvironment({ groundColor: event.target.value }, 'environment:groundColor')
                }
              />
            </label>
            <label className="parameter-field">
              <FieldLabel>환경광</FieldLabel>
              <input
                type="range"
                min={0.2}
                max={1.8}
                step={0.1}
                value={document.environment.ambientIntensity}
                onChange={(event) =>
                  updateEnvironment(
                    { ambientIntensity: event.target.valueAsNumber },
                    'environment:ambientIntensity',
                  )
                }
              />
            </label>
          </section>
          <section className="inspector-section">
            <h3>체험 시작 지점</h3>
            <button
              className="secondary-button inspector-spawn-button"
              type="button"
              aria-pressed={spawnEditing}
              onClick={() => setSpawnEditing(!spawnEditing)}
            >
              <Icon name="move" size={16} />
              {spawnEditing ? '뷰포트 편집 끝내기' : '뷰포트에서 배치'}
            </button>
            <div className="vector-grid">
              {(['x', 'y', 'z'] as const).map((axis) => {
                const errorKey = `spawn:position:${axis}`;
                const error = fieldErrors[errorKey];
                const errorId = `spawn-position-${axis}-error`;
                return (
                  <label key={axis} className={`axis-field axis-${axis}`}>
                    <span>{axis.toUpperCase()}</span>
                    <input
                      aria-describedby={error ? errorId : undefined}
                      aria-invalid={Boolean(error)}
                      aria-label={`시작 지점 ${axis.toUpperCase()}`}
                      type="number"
                      min={-LEVEL_LIMITS.maxCoordinate}
                      max={LEVEL_LIMITS.maxCoordinate}
                      step={0.25}
                      value={document.spawn.position[axis]}
                      onChange={(event) => {
                        const value = event.target.valueAsNumber;
                        const nextError = spawnError(axis, value);
                        setFieldError(errorKey, nextError);
                        if (!nextError) updateSpawn(axis, value);
                      }}
                    />
                    {error && (
                      <span className="sr-only" id={errorId}>
                        {error}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            {(['x', 'y', 'z'] as const)
              .map((axis) => fieldErrors[`spawn:position:${axis}`])
              .find((message): message is string => Boolean(message)) && (
              <small className="field-error" role="alert">
                {(['x', 'y', 'z'] as const)
                  .map((axis) => fieldErrors[`spawn:position:${axis}`])
                  .find((message): message is string => Boolean(message))}
              </small>
            )}
            <label className="parameter-field">
              <FieldLabel>바라보는 각도</FieldLabel>
              <input
                aria-describedby={fieldErrors['spawn:yaw'] ? 'spawn-yaw-error' : undefined}
                aria-invalid={Boolean(fieldErrors['spawn:yaw'])}
                type="number"
                min={-360_000}
                max={360_000}
                step={15}
                value={document.spawn.yaw}
                onChange={(event) => {
                  const value = event.target.valueAsNumber;
                  const nextError = spawnError('yaw', value);
                  setFieldError('spawn:yaw', nextError);
                  if (!nextError) updateSpawn('yaw', value);
                }}
              />
              {fieldErrors['spawn:yaw'] && (
                <small className="field-error" id="spawn-yaw-error" role="alert">
                  {fieldErrors['spawn:yaw']}
                </small>
              )}
            </label>
          </section>
        </div>
      )}
    </aside>
  );
}
