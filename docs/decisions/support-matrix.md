# v0.9 지원 환경 매트릭스

> 대상: M5-07  
> 기준일: 2026-08-23  
> 상태: 지원 정책 확정, release candidate별 실제 버전 검증 대기

## 지원 선언

Pastel Park Creator v0.9는 키보드와 포인팅 장치가 있는 데스크톱·노트북 브라우저를 지원한다. WebGL2, IndexedDB와 ES2022 module을 필수로 하며 오디오는 Web Audio를 사용할 수 없더라도 시각 피드백과 핵심 편집 흐름이 계속 동작해야 한다.

“지원”은 새 공원 → 배치 → Inspector 편집 → Undo/Redo → 자동 저장 → 새로고침 복원 → Play → Reset → Edit → JSON export의 smoke path가 해당 행의 실제 장비에서 통과했다는 뜻이다. User-Agent 문자열만으로 지원을 주장하지 않는다.

## 브라우저와 OS

| OS                                    | Chrome                   | Edge                     | Firefox                  | Safari                           | 지원 수준   |
| ------------------------------------- | ------------------------ | ------------------------ | ------------------------ | -------------------------------- | ----------- |
| Windows 11, 현재 공개 servicing build | 최신 stable과 직전 major | 최신 stable과 직전 major | 최신 stable과 직전 major | 해당 없음                        | 1차 지원    |
| macOS, 현재 major와 직전 major        | 최신 stable과 직전 major | 최신 stable과 직전 major | 최신 stable과 직전 major | 각 OS의 최신 stable과 직전 minor | 1차 지원    |
| Ubuntu 24.04 LTS, 최신 point update   | 최신 stable              | 지원 대상 아님           | 최신 stable              | 해당 없음                        | 2차 지원    |
| ChromeOS stable                       | 최신 stable              | 해당 없음                | 지원 대상 아님           | 해당 없음                        | smoke 지원  |
| iOS/iPadOS/Android                    | 편집 미지원              | 편집 미지원              | 편집 미지원              | 편집 미지원                      | 안내 화면만 |

RC를 자를 때 “최신”을 실제 전체 버전으로 고정해 아래 실행표에 기록한다. 테스트 기간 중 새 major가 나오면 이미 고정한 RC 행은 유지하고 새 버전 smoke test를 한 행 추가한다. Beta 승인에는 Windows Chrome·Edge·Firefox 각 1행, macOS Safari·Chrome 각 1행이 필수다.

## GPU 등급

| 등급        | 판정 기준                                                                                        | 기본 품질                  | 약속                                         |
| ----------- | ------------------------------------------------------------------------------------------------ | -------------------------- | -------------------------------------------- |
| Unsupported | WebGL2 생성 실패, browser software renderer, 지속적인 context loss 또는 필수 shader compile 실패 | 없음                       | 원인과 복구/내보내기 안내만 제공             |
| Low         | 하드웨어 가속 WebGL2 통합 GPU, `MAX_TEXTURE_SIZE` 4,096 이상, benchmark Reference 등급           | Low                        | 500 entity 완전 흐름, 1,000 entity 성능 예산 |
| Medium      | 현대 통합 GPU 또는 entry dedicated GPU, Reference 예산을 Medium에서 통과                         | Medium                     | 기본 권장, 1,000 entity 성능 예산            |
| High        | Apple M1급 또는 dedicated GPU 4 GiB급 이상이며 High benchmark 통과                               | Medium, 사용자 opt-in High | 완전한 shadow·식생·point light               |

GPU 이름만으로 등급을 추정해 High를 강제하지 않는다. 실제 `UNMASKED_RENDERER_WEBGL` 값은 민감할 수 있으므로 QA evidence에만 최소한으로 기록하고 분석 서버로 전송하지 않는다. driver blocklist 또는 browser가 software rendering을 선택한 장비는 명목상 GPU 사양과 무관하게 Unsupported다.

## 화면과 입력

| 항목              | 지원               | 핵심 경로 기준                                                |
| ----------------- | ------------------ | ------------------------------------------------------------- |
| 1280×720 이상     | 필수               | panel과 canvas가 겹치지 않고 200% zoom에서 핵심 DOM 조작 가능 |
| 1440×900 이상     | 권장               | 기본 layout과 Medium 품질 기준                                |
| 마우스 + 키보드   | 완전 지원          | 배치, 선택, camera, Inspector, 저장, Play                     |
| 트랙패드 + 키보드 | 완전 지원          | secondary click 없이도 모든 명령의 대체 경로 제공             |
| 키보드만          | 핵심 흐름 지원     | scene tree와 숫자 Inspector로 3D 선택·변형 대체               |
| 터치/펜 단독      | 미지원             | 모바일·태블릿 editor를 지원한다고 표시하지 않음               |
| 게임패드          | 미지원             | Play의 필수 입력이나 UI 힌트로 노출하지 않음                  |
| Screen reader     | DOM 핵심 경로 지원 | Canvas 자체 완전 접근성을 주장하지 않고 scene tree 사용       |

## 필수 capability와 fallback

| Capability                      | 없거나 실패할 때                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------- |
| WebGL2 context                  | editor를 시작하지 않고 지원 안내, reload, Low 재시도와 JSON recovery/export 경로 제공 |
| IndexedDB                       | in-memory 작업으로 조용히 전환하지 않음. 저장 불가 상태와 JSON export를 지속 표시     |
| Web Audio                       | silent mode로 계속 실행하고 모든 기능 cue를 text/icon/`aria-live`로 제공              |
| Pointer Events                  | keyboard·scene tree 대체 경로는 유지하되 pointer editing 미지원 안내                  |
| ResizeObserver / module runtime | 초기 capability 검사 실패로 분류하고 지원 browser 업데이트 안내                       |

Private browsing, 기업 정책, extension과 저장 공간 상태 때문에 지원 browser에서도 IndexedDB나 Web Audio가 제한될 수 있다. 이 경우 browser 이름이 아니라 실제 capability 결과와 복구 행동을 보여 준다.

## RC 실행 기록

다음 표의 필수 행이 채워지지 않으면 v0.9를 승인하지 않는다.

| OS·build       | Browser 전체 버전 | CPU/RAM | GPU/driver | 입력              | smoke  | 저장/복구 | WebGL loss | 증거 |
| -------------- | ----------------- | ------- | ---------- | ----------------- | ------ | --------- | ---------- | ---- |
| Windows / 필수 | 미기록            | 미기록  | Low        | mouse+keyboard    | 미실행 | 미실행    | 미실행     | 없음 |
| Windows / 필수 | 미기록 Edge       | 미기록  | Medium     | trackpad+keyboard | 미실행 | 미실행    | 미실행     | 없음 |
| Windows / 필수 | 미기록 Firefox    | 미기록  | Low        | keyboard          | 미실행 | 미실행    | 미실행     | 없음 |
| macOS / 필수   | 미기록 Safari     | 미기록  | Apple GPU  | trackpad+keyboard | 미실행 | 미실행    | 미실행     | 없음 |
| macOS / 필수   | 미기록 Chrome     | 미기록  | Apple GPU  | mouse+keyboard    | 미실행 | 미실행    | 미실행     | 없음 |

## 알려진 비지원·제한

- 모바일·태블릿 편집, touch-only 입력과 gamepad는 v0.9 범위 밖이다.
- browser local storage는 계정 동기화나 backup이 아니며 사용자가 site data를 지우면 복구할 수 없다.
- Remote Desktop, VM, software WebGL과 강제 GPU flag 환경은 지원하지 않는다.
- 확장 프로그램, OS-level color filter와 third-party input remapper 전체 조합을 보장하지 않는다.
- WebGL context가 반복해서 손실되는 장비는 Low 재시도 후 JSON export를 우선하며 무한 reload loop를 만들지 않는다.
