# ADR: ProjectDocument, EditorState, RuntimeState 경계

- 상태: 승인
- 결정일: 2026-08-23
- 관련 범위: M1 상태 기반, M3 저장·복구, M4 Play 격리
- 상위 결정: [핵심 사용자 여정](../product/core-user-journey.md)

## 맥락

공원 데이터, 편집 도구 상태와 Play 시뮬레이션을 한 객체에 넣으면 선택·카메라 같은 일시 상태가 저장되거나, Play의 이동 결과가 편집 문서를 오염시킬 수 있다. 자동 저장의 비동기 완료가 최신 편집을 `저장됨`으로 잘못 표시하는 문제도 생긴다.

이 ADR에서 **ProjectDocument**는 제품 개념 이름이며 현재 코드 타입 이름은 `LevelDocument`다. 저장 schema를 불필요하게 바꾸지 않기 위해 타입 이름을 즉시 변경하지 않는다.

## 결정

세 상태는 소유권과 수명이 다르며 서로 암묵적으로 공유하지 않는다.

| 경계                                | 포함                                                                                          | 제외                                                      | 수명·저장                                                               |
| ----------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------- |
| `ProjectDocument` (`LevelDocument`) | schema version, metadata, environment, spawn, 순서 있는 park entities와 appearance/transform  | 선택, 활성 도구, viewport, undo/redo, 저장 진행, 플레이어 | 프로젝트의 canonical source of truth. 검증·정규화된 JSON만 영구 저장    |
| `EditorState`                       | 현재 document, revision, 선택/primary, 도구, 편집 카메라·grid·snap, history 계수, save status | 플레이어 위치·속도·접촉, Play 카메라                      | 편집 세션 동안 메모리 보유. 오직 내부 document만 저장 경계를 통과       |
| `RuntimeState`                      | 진입 revision의 불변 level snapshot, player, paused, startedAt와 런타임 복구 상태             | 편집 선택·도구·history·저장 상태                          | Play 한 회차에만 존재. 종료 시 폐기하며 ProjectDocument에 병합하지 않음 |

썸네일, 저장 시각과 저장 revision은 storage record metadata다. 공원의 의미를 정하는 ProjectDocument 필드가 아니며 썸네일 실패 시 생략한다.

## 상태 전이와 소유권

1. Import/IndexedDB 입력을 마이그레이션하고 전체 검증한 뒤 새 ProjectDocument 객체로 재구성한다. 원시 입력 객체를 state에 그대로 넣지 않는다.
2. 편집 command는 document의 새 값을 만들고 `revision`을 1 증가시킨다. 삭제된 entity는 selection에서 제거하고 새 command가 들어오면 redo를 비운다.
3. 저장 요청은 요청 시점의 `(document, revision)` snapshot을 기록한다. 완료 revision이 현재 revision보다 작으면 최신 상태를 `clean`으로 표시하지 않는다.
4. Play 진입은 현재 document를 다시 검증하고 `environment`, `spawn`, `entities`를 새 runtime snapshot으로 만든다. 이 snapshot과 그 하위 객체는 editor가 쓰는 객체와 가변 참조를 공유하지 않는다.
5. Runtime system만 player, 접촉, 카메라와 Reset 상태를 갱신한다. `RuntimeState.level`은 읽기 전용이다.
6. Edit 복귀는 RuntimeState를 버리고 Play 진입 전에 보존한 EditorState 문맥을 다시 사용한다. 런타임 실패 시에도 document가 우선 보존된다.

상태 판별은 `mode: 'editor' | 'runtime'`의 discriminated union을 사용한다. 한 store가 화면 전환을 조정할 수는 있지만 세 경계의 필드를 평면화해 서로 쓰게 만들지 않는다.

## 좌표와 단위

- 오른손 좌표계를 사용한다. `+X`는 작업대에서 오른쪽, `+Y`는 위, 기본 전방은 `-Z`다.
- 월드 길이 `1 unit = 1 m`다. position, geometry 치수, fog 거리, 카메라 거리와 collision proxy는 미터를 쓴다.
- 시간은 초, 속도는 `m/s`, 가속도는 `m/s²`다. render frame의 millisecond 값은 simulation 경계에서 초로 한 번 변환한다.
- scale은 단위 없는 양수다. 음수 scale과 이를 이용한 mirroring은 schema에서 허용하지 않는다.
- ProjectDocument의 Euler rotation과 spawn yaw는 도 단위이며 저장 전 `[0, 360)`으로 정규화한다. Three.js와 Play controller 경계에서 라디안으로 한 번 변환한다.
- entity의 `transform.position`은 모듈의 바닥 기준 anchor다. geometry는 로컬 `Y=0`에서 위로 자라며, 지면에 놓은 소품의 position Y는 지지 표면 높이다.
- 부동소수점 비교는 도메인별 명시적 epsilon을 사용한다. 직렬화 전에 표시 자릿수만을 이유로 값을 반올림하지 않는다.

## Transform 순서

한 entity의 로컬 점 `p`는 다음 순서로 월드 점이 된다.

```text
p_world = T(position) · Rz · Ry · Rx · S(scale) · p_local
```

즉 점에 적용되는 순서는 다음과 같다.

1. 로컬 축별 scale
2. 로컬 X 회전
3. 이어진 Y 회전
4. 이어진 Z 회전
5. 월드 position 이동

Euler 순서는 `XYZ`로 고정한다. UI에서 transform을 수정할 때도 이 순서를 바꾸거나 matrix를 임의 분해해 저장하지 않는다.

`parentId`가 있으면 저장된 transform은 부모 로컬 좌표 기준이다. 계층의 월드 matrix는 `M_world = M_parent_world · M_local`이며 validation에서 dangling parent와 cycle을 거부한다. reparent는 기존 월드 matrix를 보존하도록 새 local transform을 계산하는 하나의 undoable command여야 한다. 계층 렌더링을 지원하지 않는 consumer는 `parentId`를 무시해 다른 위치에 그리는 대신 명시적으로 지원 불가 오류를 내야 한다.

## 불변식

- UUID, entity 순서와 parent 관계는 문서 안에서만 정의하며 UI index나 Three.js object id를 저장하지 않는다.
- ProjectDocument는 JSON-safe하고 schema-versioned다. `Map`, `Set`, class instance, DOM/GPU 객체와 함수는 들어갈 수 없다.
- EditorState의 selection은 document에 실제로 존재하는 id만 가리킨다.
- history entry는 document snapshot 또는 재현 가능한 command이며 RuntimeState를 포함하지 않는다.
- RuntimeState는 진입 revision을 기록한다. Play 도중 editor 쪽 revision이 달라져도 snapshot을 조용히 교체하지 않는다.
- autosave, manual save와 recovery draft는 revision을 비교한다. 오래된 비동기 완료가 최신 편집을 덮어쓰거나 clean으로 표시해서는 안 된다.
- import, migration, recovery와 Play 진입 실패는 기존 메모리 document를 보존하고 명시적 결과 타입으로 원인을 돌려준다.

## 결과

이 경계는 저장 가능한 공원과 화면/시뮬레이션 상태를 분리해 데이터 손실의 범위를 줄인다. 대신 Edit↔Play 전환 때 검증과 snapshot 생성 비용이 든다. 최대 entity 수 안에서 이 비용을 지불하고 정확성을 우선한다. 프로파일에서 전환 지연이 문제가 되면 참조 공유가 아니라 검증된 immutable snapshot의 구조적 공유를 별도 ADR로 검토한다.

## 검증 계약

- editor document를 변경하면 revision과 dirty 상태가 함께 바뀌고 selection이 reconcile되는지 시험한다.
- 오래된 저장 완료가 더 최신 revision을 clean으로 바꾸지 않는지 시험한다.
- Play snapshot을 변경해도 원본 ProjectDocument가 변하지 않는지 시험한다.
- Import→저장→load와 Edit→Play→Edit 왕복 뒤 canonical ProjectDocument가 동일한지 시험한다.
- transform fixture로 scale→X→Y→Z→translate 순서와 parent matrix 합성을 고정한다.
