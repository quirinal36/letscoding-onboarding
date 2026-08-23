# 저장·WebGL·장시간 복구 QA 체크리스트

> 대상: M5-07  
> 상태: 실행 절차 확정, RC evidence 미첨부  
> 원칙: 체크되지 않은 항목은 통과가 아니다.

## 실행 정보

| 필드                              | 기록 |
| --------------------------------- | ---- |
| RC / commit / build hash          |      |
| 실행자 / 일시 / timezone          |      |
| OS·browser 전체 버전              |      |
| CPU / RAM / GPU / driver          |      |
| 해상도 / DPR / quality            |      |
| fixture schemaVersion / checksum  |      |
| console log / 영상 / profile 위치 |      |

각 항목은 준비한 공원 JSON의 canonical checksum, 실패 주입 시각, 화면 문구, 복구 뒤 checksum과 evidence 링크를 남긴다. 데이터 유실, 앱 crash, 원인 없는 무한 spinner 또는 export 불가가 한 번이라도 발생하면 release blocker다.

## 손상 JSON과 schema 복구

- [ ] 문법이 깨진 JSON import를 거부하고 파일명·원인·다음 행동을 표시한다. 현재 열린 프로젝트는 바뀌지 않는다.
- [ ] root가 배열/null인 JSON, 필수 필드 누락, 잘못된 transform과 알 수 없는 entity type을 path가 포함된 validation 오류로 거부한다.
- [ ] 미래 `schemaVersion`은 덮어쓰거나 추측해 migration하지 않고 지원 버전을 안내한다.
- [ ] 지원하는 구버전 fixture는 N→N+1 순서로 migration되고 원본 파일은 변경하지 않는다.
- [ ] 손상 draft와 정상 last-known-good가 함께 있을 때 사용자가 어느 사본을 여는지 선택할 수 있고 자동으로 정상 사본을 덮지 않는다.
- [ ] 실패 뒤 새 공원, 기존 정상 공원 열기와 JSON export가 계속 가능하다.

증거/결과:

## 저장 공간 부족과 쓰기 실패

실패는 storage adapter test double 또는 browser quota 제한으로 `QuotaExceededError`, IndexedDB transaction abort, request error와 database open failure를 각각 주입한다.

- [ ] autosave 실패가 `저장되지 않음` 상태와 원인·재시도·JSON 내보내기를 지속적으로 표시한다.
- [ ] 저장 완료로 잘못 표시하지 않으며 마지막 성공 시각과 실패 이후 변경분을 구분한다.
- [ ] transaction abort 뒤 last-known-good record의 revision과 checksum이 유지된다.
- [ ] 공간을 확보한 뒤 재시도하면 가장 최신 queued revision만 저장되고 중간 revision이 최신 내용을 덮지 않는다.
- [ ] database open/permission 실패에서 편집을 허용한다면 “이 창을 닫으면 유실” 경고가 계속 보이고 export가 가능하다.
- [ ] 여러 탭 쓰기 충돌에서 낮은 revision이 높은 revision을 덮지 않으며 사용자에게 충돌을 알린다.
- [ ] site data 삭제 위험과 JSON backup 방법이 도움말/오류 경로에서 확인된다.

증거/결과:

## WebGL context loss와 renderer 복구

지원하면 `WEBGL_lose_context.loseContext()`/`restoreContext()`로 주입하고, 그렇지 않으면 개발용 loss hook으로 같은 lifecycle을 실행한다. browser crash나 GPU reset만을 유일한 재현 수단으로 사용하지 않는다.

- [ ] `webglcontextlost`에서 기본 동작을 처리하고 render loop·picking·입력을 중단한다.
- [ ] 화면은 검은 canvas에 머물지 않고 복구 중 문구, Low 재시도, reload와 JSON export 행동을 제공한다.
- [ ] context restore 시 geometry, material, texture, render target, helper와 picking resource를 새 context에 재생성한다.
- [ ] 선택, Edit camera, active tool과 저장 document checksum이 복구 전후 동일하다.
- [ ] Play 중 loss는 안전하게 Edit로 돌아오거나 runtime을 새로 시작하며 player frame state를 저장 문서에 쓰지 않는다.
- [ ] 복구 후 5분 편집에서 duplicate listener, 두 개 render loop, GPU resource 증가 또는 반복 오류가 없다.
- [ ] 연속 2회 loss 또는 restore 실패는 무한 재시도하지 않고 fatal recovery 화면과 export를 제공한다.

증거/결과:

## 30분 편집 soak

fixture는 `park-1000`, Medium 품질을 기본으로 하며 Reference 장비가 Medium 예산을 통과하지 못하면 Low를 사용하고 이유를 기록한다.

| 구간    | 반복 행동                                                        |
| ------- | ---------------------------------------------------------------- |
| 0~5분   | 공원 열기, 50회 선택, orbit/pan/zoom, Inspector 변경             |
| 5~10분  | 50개 배치·복제·삭제, 유효/무효 placement 각각 10회               |
| 10~15분 | 100회 transform, Undo 50회/Redo 50회, autosave 관찰              |
| 15~20분 | Edit→Play→Reset→Edit 10회, 추락·경계 recovery 각각 3회           |
| 20~25분 | 환경·quality 전환, tab background/foreground, 오디오 mute/복귀   |
| 25~30분 | 저장 완료 대기, reload, 복원, JSON export/import와 checksum 비교 |

- [ ] uncaught exception, unhandled rejection, browser tab crash와 WebGL loss가 0회다.
- [ ] 마지막 성공 revision 이후 승인되지 않은 변경 유실이 0개이고 최종 document checksum이 예상값과 같다.
- [ ] autosave가 편집 중 single-flight를 지키며 종료 시 pending 상태가 남지 않는다.
- [ ] 첫 5분 뒤 기준 대비 30분 retained JS heap 증가가 10% 또는 32 MiB 중 큰 값 미만이다.
- [ ] renderer memory의 geometry/texture 수가 workload 종료 후 기준 + cache 허용치로 돌아오며 계속 단조 증가하지 않는다.
- [ ] frame p95, draw call, triangle와 texture estimate가 성능 예산 안에 있다.
- [ ] audio source 수가 사건마다 누적되지 않고 mute 상태에서도 시각 cue가 표시된다.
- [ ] keyboard focus, reduced-motion과 screen reader live status가 반복 전환 뒤에도 유지된다.

증거/결과:

## 치명적 오류와 error boundary

- [ ] render component 예외가 전체 흰 화면 대신 프로젝트명, 오류 ID, reload와 안전한 recovery/export 행동을 보여 준다.
- [ ] 같은 오류가 재시작 즉시 반복될 때 safe mode/Low 또는 빈 장면으로 열 수 있다.
- [ ] 오류 화면이 stack, local path, document content와 장치 식별자를 사용자 동의 없이 전송하지 않는다.
- [ ] 오류 UI는 keyboard로 조작 가능하고 screen reader가 제목과 다음 행동을 읽는다.
- [ ] clipboard 복사 정보는 secret·공원 내용 없이 RC, 오류 ID, browser와 capability 상태만 포함한다.

증거/결과:

## 최종 판정

| 항목               | 판정   | 결함 링크 | 재검증 증거 |
| ------------------ | ------ | --------- | ----------- |
| 손상 JSON/schema   | 미실행 |           |             |
| quota/쓰기 실패    | 미실행 |           |             |
| WebGL loss/restore | 미실행 |           |             |
| 30분 soak          | 미실행 |           |             |
| fatal recovery     | 미실행 |           |             |

출시 차단 결함은 데이터 유실·손상, core flow crash, 복구/export 불가, 지원 필수 행 실패, 접근 불가능한 fatal UI, 반복 context loss 또는 문서화된 성능 hard gate 실패다. 예외 승인으로 Public Beta를 통과시키지 않는다.
