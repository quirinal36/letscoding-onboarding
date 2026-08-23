# ADR: 편집 Command 히스토리와 메모리 정책

> 대상: M2-07  
> 상태: 구현

## 결정

실제 Creator store의 모든 문서 변경은 `DocumentCommand`로 기록한다. command는 사용자에게 보이는 label과 변경 전·후의 불변 `LevelDocument` 참조를 가지며 Undo는 `before`, Redo는 `after`를 적용한다. `src/editor/commands.ts`의 renderer-neutral 세부 command 계층도 같은 execute/undo/redo·branch 규칙을 사용한다.

문서 값은 변경하지 않고 새 object/array만 만드는 구조적 공유 방식이다. 따라서 command마다 JSON stringify나 전체 deep clone을 만들지 않으며, 바뀌지 않은 entity·params·appearance 참조는 이전 문서와 공유한다. runtime player state, Three object, GPU resource, thumbnail binary와 DOM 상태는 history에 들어가지 않는다.

## 병합 경계

- 한 번의 gizmo drag는 화면 object만 preview하고 pointer-up에서 command 하나만 commit한다.
- 같은 Inspector field의 입력은 `entity:{id}:...` history group과 1초 연속 입력 창 안에서 기존 command의 `after`만 교체한다.
- 키보드 연속 이동도 같은 selection group에서 하나로 합친다.
- 서로 다른 field, 생성, 복제, 삭제, 환경 preset, spawn 변경은 별도 command다.
- Undo/Redo, 프로젝트 열기·생성·Import 또는 Play 경계에서는 진행 중 병합 key를 폐기한다.

## Redo branch

Undo 뒤 새 command를 실행하면 future stack을 즉시 비운다. Redo는 보관한 동일 command의 `after`를 적용하므로 연속 입력의 최종값으로 정확히 돌아간다.

## 메모리 상한

- past와 future는 각각 최대 100 command다.
- 상한을 넘으면 가장 오래된 past command부터 제거한다.
- 프로젝트를 열거나 생성·Import하면 두 stack을 비운다.
- history는 IndexedDB와 JSON export에 저장하지 않으며 탭 수명에만 존재한다.
- 현재 LevelDocument의 entity 상한과 구조적 공유를 전제로 한다. 실제 `park-1000` soak에서 retained heap 증가가 성능 ADR의 기준을 넘으면 command별 domain patch 또는 byte budget을 추가하고 100개 상한을 낮춘다.

## 검증

- create, duplicate, delete, transform과 property command의 execute→undo→redo round trip
- 실패 batch rollback과 Undo 뒤 새 branch의 Redo 제거
- 실제 Inspector 연속 입력의 단일 history entry
- UI 생성·삭제·키보드 동작의 Undo와 stale selection 제거

관련 검사는 `tests/editor/commands.test.ts`와 `tests/ui/app.test.tsx`에 있다.
