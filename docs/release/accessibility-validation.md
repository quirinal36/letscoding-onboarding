# 접근성 검증 기록

> 대상: M5-05  
> 자동 검사 상태: editor·project gallery·settings 대표 화면의 axe-core WCAG A/AA 위반 `0`을 CI에서 요구  
> 수동 검사 상태: RC별 실행 증거 필요

## 자동 검사

`tests/ui/app.test.tsx`는 jsdom에서 다음 대표 상태를 axe-core로 검사한다.

- 편집기: 모듈 팔레트, 장면 트리, 도구, Inspector와 상태 영역
- 프로젝트 갤러리: 저장 프로젝트와 생성·가져오기·복제·삭제 행동
- 설정 dialog: focus를 가둔 modal, 품질·카메라·오디오·키 설정

실행 명령은 `npm test -- tests/ui/app.test.tsx`다. `wcag2a`, `wcag2aa`, `wcag21a`,
`wcag21aa`, `wcag22a`, `wcag22aa` tag의 위반이 하나라도 생기면 테스트가 실패하며, rule ID와
실패한 selector를 출력한다.

jsdom은 실제 layout과 계산된 색을 재현하지 않으므로 `color-contrast` rule만 자동 검사에서 제외한다.
색 대비, 200% zoom, focus 표시, 읽기 순서와 실제 보조기술 발화는 아래 수동 검사에서 반드시 확인한다.
자동 검사 `0`건은 접근성 전체 승인을 뜻하지 않는다.

## RC 수동 검증 결과 템플릿

| 필드                     | 기록 |
| ------------------------ | ---- |
| RC / commit / build URL  |      |
| 실행자 / 일시 / timezone |      |
| OS / browser 전체 버전   |      |
| 보조기술 / 전체 버전     |      |
| 해상도 / zoom / quality  |      |
| 자동 검사 로그 / CI 링크 |      |
| 영상·스크린샷·결함 링크  |      |

권장 필수 조합은 지원 매트릭스의 Windows + Chrome + NVDA와 macOS + Safari + VoiceOver다.
각 조합에서 mouse 없이 아래 여정을 수행하고, 실제로 읽힌 label·status와 focus 이동을 기록한다.

- [ ] skip link로 주요 콘텐츠에 진입하고, 공원 생성 → 모듈 추가 → 장면 트리 선택을 완료했다.
- [ ] Inspector의 이름·transform·잠금·collision을 이해하고 keyboard로 변경했다.
- [ ] Undo/Redo, 저장, Play 진입·복귀와 시작 지점 reset을 keyboard로 완료했다.
- [ ] 설정 dialog가 열릴 때 focus가 내부로 이동하고 Tab/Shift+Tab이 내부를 순환하며, 닫은 뒤 trigger로 돌아왔다.
- [ ] 저장 성공·실패, import 오류, 배치 경고와 오디오 cue의 시각 대체 정보가 올바른 순서로 한 번씩 전달됐다.
- [ ] 선택·잠금·오류·저장 상태가 색만으로 구분되지 않고 text, icon 또는 상태 문구를 함께 제공했다.
- [ ] 200% zoom과 1280×720에서 핵심 행동이 가려지지 않고 keyboard scroll trap이 없었다.
- [ ] 모션 줄이기 설정에서 반복 animation과 camera flight가 제거되거나 즉시 전환됐다.
- [ ] text/background, control 경계와 focus indicator의 WCAG AA 색 대비를 실제 browser에서 측정했다.
- [ ] 치명적 오류와 WebGL 복구 화면에서 제목, 원인, reload·Low 재시도·JSON export 행동을 읽고 실행했다.

## 결과

| 조합                       | 판정   | 발견 결함 / 예외 근거 | 재검증 증거 |
| -------------------------- | ------ | --------------------- | ----------- |
| Windows + Chrome + NVDA    | 미실행 |                       |             |
| macOS + Safari + VoiceOver | 미실행 |                       |             |
| keyboard-only + 200% zoom  | 미실행 |                       |             |
| 색 대비 측정               | 미실행 |                       |             |

판정은 `통과`, `실패`, `미실행` 중 하나로 기록한다. core Creator 여정, 저장·복구, modal focus,
keyboard 또는 screen reader 경로에 영향을 주는 결함은 Public Beta 차단 항목이다. 예외가 필요한
비차단 항목은 영향 범위, 사용자 우회 방법, owner, 수정 예정 버전과 issue 링크를 함께 남긴다.
