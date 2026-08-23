# v0.9 Public Beta 릴리스 체크리스트

> 대상: M5-08  
> 현재 판정: **승인되지 않음 — 아래 실행 증거와 사람 검토 필요**  
> 규칙: 필수 checkbox가 하나라도 비어 있거나 `risk:ip`·출시 차단 결함이 열려 있으면 배포하지 않는다.

## 릴리스 후보 식별

| 필드                     | 값              |
| ------------------------ | --------------- |
| 버전 / RC                | `0.9.0-beta.__` |
| commit SHA               |                 |
| CI run                   |                 |
| production build SHA-256 |                 |
| asset manifest SHA-256   |                 |
| SBOM SHA-256             |                 |
| 승인 일시 / timezone     |                 |
| release owner            |                 |
| 독립 검토자              |                 |

## 1. 범위와 기능

- [ ] M0~M5의 P0 issue가 완료 조건과 evidence를 갖고 닫혔다.
- [ ] 신규 공원 → 배치 → 선택·변형 → Undo/Redo → 자동 저장 → reload 복원 → Play → Reset → Edit → JSON export/import가 production build에서 통과했다.
- [ ] 6종 이상 모듈, starter park와 500/1,000 entity fixture가 같은 schema version으로 검증됐다.
- [ ] Edit→Play→Edit 뒤 저장 document, selection과 camera 복원 규칙이 자동·수동 검사에서 일치한다.
- [ ] 이번 RC의 known limitations가 실제 동작과 일치하고 비범위 기능을 “곧 제공”으로 약속하지 않는다.

증거:

## 2. 출처·라이선스·독창성 hard gate

- [ ] 배포 bundle의 코드, font, icon, image, model, material, texture, audio, generated artifact를 canonical manifest와 대조했다.
- [ ] 미등록, 임시, `unknown`, 검토 대기 또는 production 미승인 자산이 0개다.
- [ ] 각 binary의 SHA-256이 manifest와 일치하고 원본 작업 파일·최초 commit·license evidence가 열리는지 확인했다.
- [ ] dependency와 lockfile을 scan했고 금지·unknown license가 0개다.
- [ ] `THIRD_PARTY_NOTICES.md`, CycloneDX SBOM과 asset manifest를 RC build에서 다시 생성했다.
- [ ] 생성 artifact가 깨끗한 checkout에서 재현되고 CI artifact에 포함됐다.
- [ ] 독창성 매트릭스의 D-01~D-04를 대표 Edit/Play 캡처로 독립 검토했다.
- [ ] 원본 프로젝트의 코드, 상수, 데이터, shader, UI 문구, 음악, 효과음, model 또는 reference가 유입되지 않았음을 작성자와 검토자가 각각 확인했다.
- [ ] open `risk:ip`, license review 실패와 source exposure 미처리 사건이 0개다.

오디오에는 외부 binary가 없고 Web Audio 합성 소스만 있다는 기록은 [오디오 제작·통합 기록](./audio-production.md)을 기준으로 확인한다. 이후 asset 추가가 있다면 이 문구만으로 면제하지 않는다.

증거:

## 3. 품질 자동 검사

- [ ] clean checkout에서 명시된 Node 버전과 `npm ci`로 설치했다.
- [ ] format check 통과
- [ ] lint 통과, warning 0개
- [ ] TypeScript strict typecheck 통과
- [ ] unit/integration test 통과
- [ ] asset provenance audit 통과
- [ ] dependency license audit 통과
- [ ] production build 통과
- [ ] CI와 로컬 재현 결과가 동일한 commit을 가리킨다.

명령·로그:

## 4. 접근성

자동 검사 범위와 RC별 수동 보조기술 결과는 [접근성 검증 기록](./accessibility-validation.md)에 남긴다.

- [ ] mouse 없이 프로젝트 생성·scene tree 선택·숫자 변형·저장·Play 진입·복귀가 가능하다.
- [ ] 200% zoom, 1280×720에서 핵심 UI가 가려지거나 2차원 scroll trap을 만들지 않는다.
- [ ] focus가 명확하고 modal 열기/닫기 뒤 trigger로 돌아간다.
- [ ] 선택, 배치 유효성, 저장, 오류, 오디오 cue를 색이나 소리 하나에만 의존하지 않는다.
- [ ] reduced-motion에서 camera flight와 반복 animation이 정적 전환으로 바뀐다.
- [ ] 대표 screen reader/browser 조합의 scene tree, Inspector, 저장·오류 live status 수동 검수를 첨부했다.
- [ ] 자동 접근성 검사 위반 0개 또는 비차단 항목의 근거·후속 issue가 있다.

증거:

## 5. 성능

- [ ] [성능 예산](../decisions/performance-budget.md)의 `park-500` Low/Medium 필수 행을 통과했다.
- [ ] `park-1000` Low/Medium 필수 행을 통과했다.
- [ ] High를 공개하면 Recommended 장비의 High 두 행을 통과했다. 아니면 High를 숨긴다.
- [ ] 3회 raw frame sample, summary JSON, screenshot과 React/browser profile을 보관했다.
- [ ] steady-state 매 frame React/Zustand commit과 지속 heap/GPU resource 증가가 없다.
- [ ] 개발 overlay는 production 기본값에서 꺼져 있다.

증거:

## 6. 브라우저·저장·복구

- [ ] [지원 매트릭스](../decisions/support-matrix.md)의 필수 browser 행에 실제 전체 버전, GPU/driver와 결과가 기록됐다.
- [ ] 손상 JSON, 미래 schema, quota 초과, IndexedDB abort/open failure를 검증했다.
- [ ] WebGL context loss 1회 복구와 반복 loss fatal 경로를 검증했다.
- [ ] [복구 QA](./qa-recovery-checklist.md)의 30분 soak를 Reference 장비에서 통과했다.
- [ ] fatal error boundary에서 reload, safe recovery와 JSON export가 keyboard/screen reader로 가능하다.
- [ ] local-only 저장, site data 삭제 위험과 backup 방법이 사용자 문서에 표시된다.

증거:

## 7. 배포·운영

- [ ] staging URL에서 cache를 비운 최초 load와 기존 beta cache의 update를 각각 검증했다.
- [ ] source map 공개 범위, CSP, MIME type, compression과 immutable asset cache header를 검토했다.
- [ ] base path와 직접 URL reload에서 404가 발생하지 않는다.
- [ ] 배포 artifact와 rollback artifact를 동일한 hash로 보관했다.
- [ ] health/smoke owner, rollback 권한자와 사용자 공지 채널을 정했다.
- [ ] 개인정보를 수집하지 않는 현재 범위를 확인했다. telemetry를 추가했다면 동의·보존·문서 검토를 별도로 완료했다.
- [ ] 출시 후 24시간 crash, 저장 실패와 WebGL loss 확인 계획이 있다.

증거:

## 8. 결함 판정

다음은 예외 없이 출시를 차단한다.

- 문서 손상·유실, 저장 성공 오표시 또는 recovery/export 불가
- core Creator 여정 crash, 흰 화면, 반복 WebGL loss
- 지원 필수 browser/keyboard 경로 실패
- 성능 hard gate 실패
- P0/P1 보안 문제 또는 사용자 데이터 노출
- 출처 불명 자산, license 미확인 dependency, open `risk:ip`
- THIRD_PARTY_NOTICES, SBOM, manifest 또는 build hash 불일치

| 심각도                    | 열린 수 | 허용 조건                                                         |
| ------------------------- | ------: | ----------------------------------------------------------------- |
| Blocker / P0              |         | 0만 허용                                                          |
| Critical data/IP/security |         | 0만 허용                                                          |
| P1                        |         | core flow·a11y·지원 matrix 영향이면 0, 아니면 owner와 수정일 필요 |
| P2/P3                     |         | known limitations, owner, 다음 version issue 필요                 |

## 최종 서명

- [ ] Release owner: 모든 필수 gate와 artifact hash를 확인했다.
- [ ] QA reviewer: 기능, 접근성, 성능과 복구 evidence를 재확인했다.
- [ ] Independence reviewer: 출처·license·독창성 gate를 독립 확인했다.
- [ ] 배포 승인 시각과 승인된 commit이 위 식별 정보와 일치한다.

| 역할                  | 이름 | 판정   | 일시 | 서명/리뷰 링크 |
| --------------------- | ---- | ------ | ---- | -------------- |
| Release owner         |      | 미승인 |      |                |
| QA reviewer           |      | 미승인 |      |                |
| Independence reviewer |      | 미승인 |      |                |

세 역할의 승인이 모두 기록된 뒤에만 문서 상단 상태를 `승인`으로 바꾸고 해당 commit에 v0.9 Public Beta tag를 만든다.
