# Pastel Park Creator

밝은 파스텔 공원 조각을 배치하고 편집한 뒤, 직접 걸어 볼 수 있는 데스크톱 브라우저용 3D Creator입니다. 선택한 아트 방향은 **Pastel Toy Kit**이며, 둥근 모듈과 보이는 접합 문법으로 “조립하는 행동”을 또렷하게 보여 주는 것이 핵심입니다.

![Pastel Toy Kit 아트 콘셉트](docs/art-concepts/02-pastel-toy-kit.png)

> 현재 상태: **로컬 구현 후보, Public Beta 미승인**  
> 원격 GitHub 이슈 #1~#34는 2026-08-23 기준 모두 `OPEN`이며 PR도 없습니다. 현재 파일은 아직 최초 commit이 없는 working tree의 구현 증거이므로, 이 README는 릴리스 완료를 주장하지 않습니다. 상세 판정은 [이슈 구현 커버리지](docs/release/issue-coverage.md)를 확인하세요.

## 현재 할 수 있는 일

- 9개 공원 entity 유형, 단일 typed renderer registry·unknown fallback과 Pastel Toy Kit 절차 geometry
- 3D proxy·hover와 DOM 장면 트리의 선택·다중 선택·카메라 focus
- world/local·축 제한·Escape 취소를 갖춘 TransformControls와 숫자 Inspector
- grid·각도·object snap, 확정 위치·유효성을 보여 주는 ghost와 동일 검증을 거치는 commit
- `DocumentCommand` Undo/Redo, 연속 입력 coalescing, 복제·삭제와 키보드 nudge
- IndexedDB 프로젝트 저장소, 상태가 보이는 recovery draft 자동 저장과 프로젝트 갤러리
- 수동 저장 시 Canvas thumbnail 캡처와 갤러리 미리보기
- 변경 preview·검증·마이그레이션을 거치는 versioned JSON Import/Export와 손상 원본 내보내기
- 불변 Play snapshot, 시작 지점 gizmo·표면 검증, fixed-timestep 보행·점프·Reset과 편집 문맥 복원
- 결정적 물리 spike와 증분 collider compiler, 경사·곡면·유한 경계 debug 계약
- low/medium/high 품질, 500·1,000 entity fixture, 성능 overlay·3회 raw capture, 식재 instancing·cache·spatial index
- WebGL2 미지원·loading·context loss·fatal 상태의 Low 재시도와 JSON 복구 화면
- 외부 음원 없는 절차 합성 음악·환경·효과음과 채널별 volume/mute
- 키보드 접근 가능한 장면 트리·도구·설정, live status와 axe 자동 검사
- Ajv provenance schema·AI 기록·격리·release asset audit, dependency license audit와 결정적 SBOM·third-party notice 생성 기반

기능 기반과 headless 자동 검사는 넓게 연결됐지만, 출시 acceptance는 남아 있습니다. 특히 출처·권리를 확인하지 못한 루트 참고 이미지 2개는 `EXP-2026-001`로 격리돼 release asset audit가 의도적으로 실패하며, 최초 commit도 아직 없습니다. 실제 브라우저 Creator E2E와 WebGL·저장 fault, 기준 장비 profile, 보조 기술, 장시간 soak, 시각·브랜드 독립 검토도 아직 실행되지 않았습니다.

## 빠른 시작

요구 사항:

- Node.js `>=22.12`
- npm
- WebGL2와 IndexedDB를 지원하는 데스크톱 브라우저
- 키보드와 마우스 또는 트랙패드

```bash
npm ci
npm run dev
```

Vite가 출력한 로컬 URL을 브라우저에서 엽니다. production build 확인은 다음과 같습니다.

```bash
npm run build
npm run preview
```

모바일·태블릿 편집, 멀티플레이, 클라우드 저장, 마켓플레이스와 임의 사용자 3D 자산 업로드는 현재 범위 밖입니다. 프로젝트는 브라우저 IndexedDB에만 저장되므로 site data를 지우기 전에 JSON으로 내보내야 합니다.

## 기본 사용 흐름

1. 첫 화면의 starter park를 편집하거나 왼쪽 위 brand mark에서 프로젝트 갤러리를 엽니다.
2. 왼쪽 `모듈` 탭에서 잔디, 길, 플랫폼, 램프, 난간, 식재, 조명, 벤치 또는 장식을 추가합니다.
3. 3D 화면이나 `장면` 탭에서 대상을 고르고 상단 도구와 오른쪽 Inspector로 편집합니다.
4. `저장`을 누르거나 recovery draft 자동 저장을 기다립니다. 상단의 JSON 버튼으로 백업을 만들 수 있습니다.
5. `체험하기`에서 공원을 걷고, HUD의 `시작 지점`으로 Reset하거나 `편집으로` 돌아옵니다.

주요 편집 단축키:

| 동작                           | 키                                   |
| ------------------------------ | ------------------------------------ |
| 선택 / 이동 / 회전 / 크기 도구 | `V` / `G` / `R` / `S`                |
| 저장                           | `Ctrl/⌘ + S`                         |
| Undo / Redo                    | `Ctrl/⌘ + Z` / `Ctrl/⌘ + Shift + Z`  |
| 복제                           | `Ctrl/⌘ + D`                         |
| 전체 선택                      | `Ctrl/⌘ + A`                         |
| 선택한 모듈에 카메라 초점      | `F`                                  |
| 선택 이동 / 큰 간격 이동       | `방향키·Page Up/Down` / `Shift` 조합 |
| Gizmo snap 임시 해제           | drag 중 `Alt`                        |
| 삭제 / 선택 해제·Gizmo 취소    | `Delete` 또는 `Backspace` / `Esc`    |

Play 키는 설정에서 바꿀 수 있습니다. 기본값은 `WASD` 이동, `Q/E` 회전, `Space` 점프, `R` Reset입니다.

## 개발 명령

| 명령                             | 내용                                           |
| -------------------------------- | ---------------------------------------------- |
| `npm run dev`                    | Vite 개발 서버                                 |
| `npm run format:check`           | Prettier 검사                                  |
| `npm run lint`                   | ESLint, warning 0 정책                         |
| `npm run typecheck`              | TypeScript project build 검사                  |
| `npm test`                       | Vitest 전체 테스트                             |
| `npm run test:asset-audit`       | 자산 감사 성공·실패 fixture 검사               |
| `npm run test:release-artifacts` | SBOM·notice byte 재현성 검사                   |
| `npm run audit:assets`           | binary 등록 여부와 SHA-256 대조                |
| `npm run audit:assets:release`   | 격리·production 승인·최초 commit까지 검사      |
| `npm run audit:licenses`         | lockfile dependency license 검사               |
| `npm run build`                  | TypeScript + Vite production build             |
| `npm run check`                  | 위 품질·fixture·일반 감사·build gate 일괄 실행 |
| `npm run release:artifacts`      | 결정적 SBOM과 third-party notice 재생성        |

`release:artifacts`는 `release/` 파일을 다시 쓰는 명령입니다. release candidate를 식별한 뒤 의도적으로 실행하고 diff와 hash를 검토하세요.

## 구조

| 경로               | 책임                                                                 |
| ------------------ | -------------------------------------------------------------------- |
| `src/domain/`      | `LevelDocument` v1, UUID, 검증·정규화·마이그레이션                   |
| `src/application/` | Zustand UI store, starter park, 배치 bridge와 Import preview         |
| `src/editor/`      | renderer-neutral catalog·geometry contract, command, 선택·snap·검증  |
| `src/storage/`     | IndexedDB adapter, repository, autosave, JSON transfer               |
| `src/scene/`       | R3F renderer, TransformControls, instancing·cache·overlay와 Play rig |
| `src/play/`        | collider compiler, spatial index, fixed-step controller와 camera     |
| `src/platform/`    | capability, WebGL lifecycle, thumbnail과 저장 오류 분류              |
| `src/audio/`       | 외부 음원 없는 Web Audio 절차 합성 엔진                              |
| `src/ui/`          | 갤러리, 편집 shell, Inspector, 설정, HUD와 오류 UI                   |
| `tests/`           | application·domain·editor·storage·play·scene·platform·audio·UI 검사  |
| `docs/`            | 제품, Art + UX, 독립 개발, ADR, QA와 출시 gate                       |

현재 화면은 `LevelDocument`와 `src/application/store.ts`를 중심으로 동작합니다. 모든 화면 문서 변경은 변경 전·후의 불변 문서를 구조적으로 공유하는 `DocumentCommand`로 기록하며, 100개 상한·연속 입력 병합·Redo branch 제거를 적용합니다. Play에는 deep-clone·freeze한 `runtimeDocument`를 전달하고 편집 selection·tool·camera를 복원합니다.

## 아트와 독립 개발 원칙

- 제품 작업명과 로고는 임시입니다. Public Beta 전에 별도 이름·상표 검토가 필요합니다.
- concept PNG는 방향 결정 증거이며 runtime texture나 marketing asset으로 승인된 파일이 아닙니다.
- 원본 프로젝트의 코드, 상수, 데이터, 셰이더, UI 문구와 자산을 복사·번역·변형하지 않습니다.
- binary와 AI 생성물은 [canonical asset manifest](assets/manifest.json)에 등록하고 hash와 사용 조건을 검토합니다.
- 새로운 외부 자료는 [독립 개발 헌장](docs/compliance/independent-development-charter.md)과 [출처 감사 정책](docs/compliance/provenance-policy.md)을 따라야 합니다.

## 문서

- [제품 원페이저](docs/product/product-one-pager.md)
- [핵심 사용자 여정](docs/product/core-user-journey.md)
- [Pastel Toy Kit Art + UX Bible](docs/art/art-ux-bible.md)
- [모듈 팩 제작·예산 기록](docs/art/module-pack-production.md)
- [캐릭터 모아(MOA) 제작 기록](docs/art/character-moa.md)
- [모듈 geometry contract](docs/decisions/module-geometry-contract.md)
- [Command 히스토리 ADR](docs/decisions/command-history.md)
- [상태 경계 ADR](docs/decisions/state-architecture.md)
- [Play 경험·물리 ADR](docs/decisions/play-experience-adr.md)
- [지원 환경 매트릭스](docs/decisions/support-matrix.md)
- [성능 예산](docs/decisions/performance-budget.md)
- [복구 QA 체크리스트](docs/release/qa-recovery-checklist.md)
- [접근성 자동·수동 검증 기록](docs/release/accessibility-validation.md)
- [Creator MVP v0.2 구현 후보 릴리스 노트](docs/release/v0.2-release-notes.md)
- [Public Beta 체크리스트](docs/release/public-beta-checklist.md)
- [GitHub 이슈 #1~#34 구현 커버리지](docs/release/issue-coverage.md)

## 릴리스 전 남은 hard gate

- 실제 Windows/macOS 브라우저 Creator E2E와 반복 WebGL loss·fatal·Low·export 복구 검증
- 기준 장비에서 500·1,000 entity 3회 production benchmark와 profiler evidence
- keyboard·screen reader·200% 확대·색 대비·reduced-motion 수동 검수
- 30분 편집 soak, 저장 실패·quota·손상 복구 시나리오
- 실제 브라우저 청음, background/resume·출력 장치 변경과 30분 audio source soak
- `EXP-2026-001` 해소, 편집 원본의 최초 commit과 release asset audit
- 대표 production 장면의 모듈 triangle·texture 예산 실측과 품질별 시각 승인
- 독립 검토자의 전체 인상·캐릭터·UI·자산·브랜드 감사
- clean checkout 원격 CI, RC commit/build/artifact hash와 release owner 서명

[Public Beta 체크리스트](docs/release/public-beta-checklist.md)의 필수 항목이 모두 채워지기 전에는 package version이나 production build가 존재하더라도 출시 승인으로 보지 않습니다.
