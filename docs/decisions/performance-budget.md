# ADR: 500·1,000 entity 성능 예산과 품질 기준

> 대상: M5-06  
> 기준일: 2026-08-23  
> 상태: 예산 승인, 실제 benchmark evidence 대기
> 개정: 2026-08-23 — C-02(등급 H · S 텍스처 도입)에 따라 texture memory가 실측 gate가 된다. 아래 "texture estimator 선행 조건" 참조.

## 결정

v0.9 Public Beta는 고정된 500·1,000 entity 장면과 카메라 경로를 사용해 렌더링 비용을 측정한다. 평균 FPS 하나로 승인하지 않고 median FPS, p95 frame time, draw call, triangle 수와 texture memory를 함께 통과해야 한다. 개발 overlay를 켠 측정은 참고값이며 릴리스 gate에는 overlay를 끈 결과를 쓴다.

## 기준 장비 등급

| 등급        | CPU·메모리 기준                      | GPU 기준                                          | 용도                 |
| ----------- | ------------------------------------ | ------------------------------------------------- | -------------------- |
| Reference   | 4코어/8스레드 노트북 CPU, RAM 16 GiB | WebGL2 하드웨어 가속 통합 GPU, 2018년 이후 driver | Low/Medium 출시 gate |
| Recommended | 6코어 이상 CPU, RAM 16 GiB 이상      | Apple M1급 또는 dedicated GPU 4 GiB급 이상        | High 출시 gate       |

실행 기록에는 등급명만 쓰지 않고 CPU, RAM, OS build, browser 전체 버전, GPU renderer와 driver, 화면 해상도, device pixel ratio, 전원 상태를 적는다. 배터리 절약 모드는 별도 참고 측정이며 gate 측정은 전원 연결·OS 기본 성능 모드에서 한다.

## 결정적 benchmark 장면

모든 생성은 고정 seed `PPC-M5-BENCH-01`과 동일한 entity 순서를 사용한다. entity 하나는 저장 문서의 entity 하나이며 editor helper, grid, player와 light는 별도 집계한다.

| 장면        | 지면·길 | 플랫폼·난간·조명 | 식생 | 벤치·화분 등 소품 |  합계 |
| ----------- | ------: | ---------------: | ---: | ----------------: | ----: |
| `park-500`  |     240 |               80 |  120 |                60 |   500 |
| `park-1000` |     420 |              160 |  300 |               120 | 1,000 |

두 장면은 최소 24개 재질 변형, 유효·무효 placement preview, 선택 outline, 반투명 helper와 Play collider를 포함한다. 카메라 경로는 전체 공원을 보는 Edit orbit 45초, 선택·picking 30초, Play 보행 45초로 총 120초다. benchmark fixture가 바뀌면 seed, category count와 screenshot을 같은 결과 묶음에 보관한다.

## 통과 예산

| 품질   | 장면  | 장비        | median FPS 최소 | p95 frame time 최대 | draw call 최대 | triangle 최대 | texture memory 최대 |
| ------ | ----- | ----------- | --------------: | ------------------: | -------------: | ------------: | ------------------: |
| Low    | 500   | Reference   |              60 |               20 ms |            110 |          300k |              96 MiB |
| Low    | 1,000 | Reference   |              45 |               28 ms |            160 |          550k |             128 MiB |
| Medium | 500   | Reference   |              60 |               20 ms |            140 |          450k |             160 MiB |
| Medium | 1,000 | Reference   |              45 |               28 ms |            200 |          800k |             224 MiB |
| High   | 500   | Recommended |              60 |               20 ms |            180 |          650k |             256 MiB |
| High   | 1,000 | Recommended |              45 |               28 ms |            260 |          1.2M |             384 MiB |

추가 hard gate는 측정 구간에서 100 ms 초과 long frame이 분당 3회 이하, WebGL context loss 0회, unhandled exception 0회다. 한 행이라도 3회 실행 중 2회 이상 예산을 넘으면 실패다. 평균이 좋아도 p95 또는 resource cap을 넘으면 통과로 바꾸지 않는다.

texture memory는 브라우저가 실제 GPU 메모리를 표준 방식으로 노출하지 않으므로 loaded texture의 width × height × bytes-per-pixel × mip 계수(사용 시 4/3)와 render target 추정치를 합산한다. 압축 texture는 실제 GPU format 기준을 함께 기록한다. 추정 방식을 바꾸면 이전 결과와 직접 비교하지 않는다.

## 품질 프리셋

| 항목             | Low            | Medium        | High                |
| ---------------- | -------------- | ------------- | ------------------- |
| DPR              | 1              | 1~1.5         | 1~2                 |
| Antialias        | 끔             | 켬            | 켬                  |
| Shadow           | 끔             | 켬, 1,024 map | 켬, 2,048 map       |
| 식생 detail 비율 | 0.45           | 0.70          | 1.00                |
| Contact shadow   | 끔             | 켬            | 켬                  |
| Point light      | 끔             | 끔            | 켬                  |
| 의도             | 형태·상태 우선 | 기본 균형     | 조명·식생 완전 표현 |

Low에서도 모듈 종류, 선택, 유효/무효 placement와 키보드 focus는 생략할 수 없다. 줄일 수 있는 것은 장식 식생, 그림자 해상도와 비기능 조명이다. High는 Recommended 장비용 opt-in이며 자동 감지 결과만으로 강제하지 않는다.

## 측정 절차

1. production build를 새 profile의 지원 browser에서 연다. DevTools는 닫고 extension을 끈다.
2. 장면을 연 뒤 30초 warm-up하여 shader compile과 lazy load를 끝낸다.
3. 고정 120초 경로를 3번 실행하고 각 frame duration을 monotonic clock으로 수집한다. `PerformanceCaptureSession`의 기본 계약은 정확히 `120,000 ms × 3회`이며 DOM·React·WebGL을 소유하지 않아 기존 animation-frame 경계에서 raw sample만 전달받는다.
4. `renderer.info.render.calls`, `triangles`, entity count와 quality를 같은 sample에 기록한다.
5. 첫 실행 전·각 실행 후 heap snapshot을 남긴다. Chromium 전용 heap 수치는 보조 지표로 표시한다.
6. average/median/p95 frame time, elapsed 기반 FPS, long frame 수와 최대 resource 수치를 JSON 및 screenshot으로 보관한다. `serializePerformanceCapture` 결과에는 각 run의 모든 raw frame과 summary가 함께 들어간다.

p95는 오름차순 frame duration의 95번째 백분위로 계산한다. FPS는 각 frame duration의 역수를 평균하지 않고 전체 측정 시간/렌더 frame 수와 median frame duration을 함께 보고한다.

## profiler 확인 기준

- steady-state animation frame에서 React root commit이 반복되지 않는다. 사용자 입력·상태 변화에 따른 commit만 허용한다.
- Zustand selector가 frame 위치를 전역 React state로 밀어 넣지 않는다. Play transform은 ref/runtime 경계를 사용한다.
- 같은 catalog geometry와 material은 cache key별 한 번 생성되고 반복 식생·소품은 가능한 경우 instancing한다.
- picking 대상은 spatial candidate를 먼저 줄이며 1,000 entity 전체를 매 pointer move마다 새 배열로 만들지 않는다.
- 120초 두 번째 실행의 JS heap retained size가 첫 실행 후보다 10% 또는 32 MiB 중 큰 값 이상 계속 증가하면 누수 의심으로 실패 처리한다.

## 개발 overlay 계약

overlay는 quality, entity 수, rolling FPS, **average/median/p95 frame time**, draw call, triangle와 long frame 수를 표시한다. Chromium의 비표준 `performance.memory.usedJSHeapSize`가 유효할 때만 JS heap을 표시한다. Three의 texture count만으로 GPU allocation byte를 추정하지 않으며, scene texture estimator가 없는 현재 상태에서는 texture memory를 명시적으로 `측정 불가`로 표시한다. heap API가 없을 때도 `측정 불가`를 표시하여 실제 측정값 `0 B`와 구분한다. overlay 자체의 React 갱신은 초당 2회 이하로 제한하며 production 기본값은 꺼짐이다.

`src/scene/performanceCapture.ts`는 기본 120초 × 3회 raw capture/export 하네스를 제공한다. 각 frame에는 run-relative monotonic time, duration, draw call, triangle, texture/heap reading 또는 `null`을 기록한다. 완료된 run과 진행 중 run을 모두 JSON snapshot으로 내보낼 수 있고, resource summary는 사용 가능한 sample의 최댓값이다. 순수 모듈 테스트는 3회 경계, 모든 raw frame 보존, average/median/p95, `null`과 측정값 `0`의 구분, 진행 중 export와 잘못된 입력 거부를 검증한다.

### texture estimator 선행 조건 (C-02)

지금까지 이 저장소에는 런타임 image texture가 없어 위 표의 texture memory 예산(96 ~ 384 MiB)이 사실상 비활성 상태였고, overlay는 `측정 불가`를 표시했다. [C-02 결정](../art/asset-concept-brief.md)으로 등급 H · S에 albedo 텍스처가 들어오면 이 예산은 실제 hard gate가 된다.

- scene texture estimator 구현이 **첫 텍스처 자산 merge보다 선행되어야 한다.** 그전까지 등급 H · S 자산을 release candidate 장면에 포함하지 않는다.
- estimator는 loaded texture의 width × height × bytes-per-pixel × mip 계수(4/3)와 render target 추정치를 합산한다. 압축 texture는 실제 GPU format 기준을 함께 기록한다.
- overlay는 estimator가 값을 낼 수 없을 때 계속 `측정 불가`를 표시하고, 실제 측정값 `0 B`와 구분한다.
- 추정 방식이 확정되기 전 측정한 결과는 이후 결과와 직접 비교하지 않는다.
- benchmark 장면 `park-500`·`park-1000`의 category count에 등급 H · S 자산이 몇 개 포함되는지 fixture에 명시한다. 등급 H는 섬 클러스터당 3개 이하다.

이 하네스의 존재는 실제 기준 장비 측정을 대체하지 않는다. release evidence에는 production build·overlay off 상태에서 고정 카메라 경로를 수행한 JSON, profiler trace, heap snapshot과 screenshot을 별도로 첨부해야 한다.

## 릴리스 증거

각 release candidate는 다음 행을 채운 결과 링크를 `docs/release/public-beta-checklist.md`에 연결한다.

| RC     | commit/build | 장면·품질 | 장비·browser | 3회 결과 | profiler | 판정      |
| ------ | ------------ | --------- | ------------ | -------- | -------- | --------- |
| 미측정 | 미기록       | 미기록    | 미기록       | 미기록   | 미기록   | 승인 불가 |
