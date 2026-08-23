# ADR: Pastel Toy Kit Play 경험과 kinematic controller

- 상태: 승인
- 결정일: 2026-08-23
- 관련 이슈: [M4-01](https://github.com/quirinal36/letscoding-onboarding/issues/22)
- 상위 결정: [Art + UX Bible](../art/art-ux-bible.md), [핵심 사용자 여정](../product/core-user-journey.md)

## 맥락

Pastel Park Creator의 Play는 별도 게임이 아니라 사용자가 조립한 공원의 길, 경사, 시야와 휴식 공간을 사람 크기에서 확인하는 과정이다. 점수, 묘기와 경쟁보다 예측 가능한 보행, 빠른 Reset, 편집 문서의 보존이 중요하다. MVP의 움직이는 대상은 플레이어 하나이며 공원 모듈은 정적이다.

이 결정의 수치는 Pastel Toy Kit 경험과 현재 모듈 치수에서 새로 정했다. 다른 제품의 이동, 물리 또는 카메라 수치를 추출하거나 기준으로 삼지 않았다.

## 결정

### 경험 계약

- 기본 탐색은 걷기와 가벼운 빠른 걸음이다. 가속과 감속은 보이지만 미끄러지는 스포츠 움직임은 만들지 않는다.
- 플레이어는 길, 지면, 플랫폼, 완만한 경사와 낮은 단차를 통과한다. 낮은 점프는 경계와 끼임 복구를 돕는 보조 동작이며 묘기 체계로 확장하지 않는다.
- 충돌이나 추락은 벌점이 아니다. `Reset`으로 시작 지점의 가장 높은 안전 표면에 즉시 돌아간다.
- Edit 문서를 검증해 만든 불변 snapshot만 Play에 전달한다. 이동, 접촉, 카메라와 Reset 기록은 저장 문서에 쓰지 않는다.
- 키보드 기본 입력은 `W/S` 전후진, `A/D` 좌우 이동, 방향키 또는 `Q/E` 회전, `Shift` 빠른 걸음, `Space` 낮은 점프, `R` Reset이다. UI 포커스 중에는 뷰포트 입력이 텍스트 입력을 가로채지 않는다.

### Controller와 시뮬레이션

정적 공원에 맞춘 **자체 kinematic capsule/AABB controller**를 채택한다.

- 고정 시뮬레이션 간격: `1/60 s` (60 Hz)
- 한 render frame의 최대 substep: `5`
- 긴 중단 뒤 받아들이는 최대 frame delta: `5/60 s`; 나머지 wall-clock 지연은 따라잡지 않는다. 탭 복귀 때 폭주와 터널링을 막기 위한 결정이다.
- 수평 이동: 입력 벡터를 길이 1로 제한한 뒤 yaw 기준 월드 벡터로 변환한다.
- 기본 최고 속도 `4.8 m/s`, 빠른 걸음 배수 `1.35`, 가속 `18 m/s²`, 감속 `24 m/s²`
- 회전 속도 `2.6 rad/s`, 중력 `18 m/s²`, 낮은 점프 초속도 `6.4 m/s`
- 플레이어 proxy: 반지름 `0.32 m`, 높이 `1.4 m`
- 정적 충돌은 축별로 분리해 `X → Z → Y` 순서로 해소한다. 각 축의 첫 접촉은 16회 이진 sweep으로 좁혀 한 fixed step만큼 눈에 띄게 떨어져 멈추는 현상을 막는다.
- walkable 모듈은 렌더러와 무관한 월드 평면으로, 둥근 식물·조명은 AABB broad phase와 수직 원기둥 narrow phase로 컴파일한다. 전체 `XYZ` 회전과 scale은 컴파일 시 반영한다.
- 한 프레임에서 오를 수 있는 단차는 `0.48 m`, 내려앉기 surface band는 `0.22 m`다. 이를 넘는 표면은 벽 또는 낙하로 다룬다.
- 무한한 `y=0` 바닥은 production에 두지 않는다. 컴파일된 walkable surface가 없는 위치에서는 중력이 계속 적용되어 fall recovery가 발생한다. 명시적인 ground plane은 controller 단위 테스트 fixture에서만 주입한다.
- 입력 중 수평 이동량이 epsilon보다 작은 시간이 `12 s`를 넘으면, grounded 여부와 무관하게 `stuck`으로 복구한다. 입력이 없는 정상 idle과는 별도 누적값이다.

고정 step은 render refresh rate와 분리한다. 같은 입력과 snapshot은 30/60/120 Hz 렌더링에서 같은 step 수와 이동 결과를 내야 한다.

### 추적 카메라

사용자 크기의 3인칭 추적 카메라를 기본으로 한다.

- 기본 FOV `52°`, 플레이어 뒤 거리 `5.4 m`, 목표 높이 `0.8 m`, 카메라 높이 `3.2 m`를 시작값으로 사용한다.
- 중심은 캐릭터의 외형보다 진행 방향 앞 공간에 둔다. 카메라와 목표점 사이 장애물은 ray/sphere cast로 검사해 거리를 줄이고, 장애물이 사라지면 원래 거리로 복귀한다.
- 기본 위치 보간은 frame-rate 독립 지수 감쇠 `1 - exp(-8Δt)`다. 사용자 감도 설정은 회전 입력에 적용하며 최소/최대값은 UI 검증을 거친다.
- reduced-motion에서는 위치 비행, 화면 흔들림과 장식 관성을 제거하고 목표 위치로 즉시 이동한다.
- 카메라 충돌 실패가 controller 위치를 바꾸지 않는다. 시야를 확보하지 못하면 가까운 안전 시점과 Reset/종료 UI를 유지한다.

## 단위와 허용 오차

| 항목                           | 결정                                                            |
| ------------------------------ | --------------------------------------------------------------- |
| 길이                           | 월드 `1 unit = 1 m`                                             |
| 시간                           | 초(`s`), fixed step 내부 속도는 `m/s`, 가속도는 `m/s²`          |
| 문서 회전                      | 도(`degree`), 저장 시 `[0, 360)` 정규화                         |
| 런타임 회전                    | 라디안(`rad`), 문서 경계에서 한 번 변환                         |
| 충돌 비교 epsilon              | `0.0001 m`                                                      |
| walkable surface 접촉 허용오차 | 수직 `0.02 m`                                                   |
| 곡면 proxy 실루엣 허용오차     | 단위 scale에서 렌더 trunk 반경 대비 보수적 외곽 `0.12 m` 이하   |
| 경사 시각 두께                 | 렌더/충돌 공통 `0.22 m`; 접촉 평면은 윗면 네 꼭짓점에서 파생    |
| 결정성 인수 오차               | 동일한 2초 입력의 최종 위치 축별 `0.02 m`, yaw `0.1°` 이내      |
| Reset 안전 여유                | 선택한 표면 위 `0.02 m`; 첫 fixed step에서 grounded가 되어야 함 |

오차는 부동소수점과 단순 proxy 접촉을 흡수하기 위한 값이다. 눈에 보이는 틈을 숨기거나 잘못된 배치를 유효하게 만드는 용도로 키우지 않는다.

## 기술 Spike 비교

범용 엔진 기준선은 [Rapier JavaScript character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/)가 제공하는 capsule shape cast, autostep, ground snap 의미론을 대표 후보로 삼았다. production dependency는 설치하지 않았다. 대신 `src/play/physicsSpike.ts`가 같은 접촉의 해석해를 **engine-style shape-cast oracle**로 계산하고 실제 controller 결과와 비교한다. 따라서 아래 결과는 CPU 성능을 Rapier와 직접 측정했다는 뜻이 아니며, 정적 MVP에 엔진급 접촉 정확도가 필요한지를 재현하는 기능 spike다.

고정한 후보는 `@dimforge/rapier3d-compat@0.20.0`(Apache-2.0)이다. 2026-08-23에 `npm pack @dimforge/rapier3d-compat@0.20.0 --dry-run --json`으로 확인한 배포 tarball은 `3,316,431 B`, unpacked package는 `10,170,768 B`, 그 안의 raw WASM은 `2,021,200 B`다. 이는 gzip browser bundle 측정값이 아니라 공급망/전송 상한을 비교하기 위한 package 증거다. 채택안의 신규 외부 runtime 증분은 `0 B`다.

비교 시나리오는 (1) 길이 `4 m`에서 `1 m` 상승하는 `0.22 m` 두께 경사 윗면, (2) 원형 나무 proxy를 비껴가는 capsule/AABB 접촉, (3) 10초로 들어온 긴 frame을 최대 5 substep으로 제한하는 경계, (4) 30/60/120 Hz의 같은 2초 입력이다. 곡면은 렌더 mesh 삼각형 그대로가 아니라 AABB broad phase 뒤 수직 원기둥 narrow phase로 판정한다.

| 기준            | 범용 물리 엔진                                                      | 자체 kinematic controller                                     | 판단                                                                   |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 경사·곡면       | rigid body, capsule cast와 contact solver를 폭넓게 제공             | 필요한 모듈마다 height/proxy 규칙이 필요                      | 동적·임의 mesh가 늘면 엔진 우세, 현재 정적 모듈에는 자체 방식으로 충분 |
| 결정성          | solver 순서, timestep, 플랫폼별 부동소수점 설정을 함께 통제해야 함  | 단일 플레이어와 고정 축 순서라 재현·시험 범위가 작음          | 자체 방식 우세                                                         |
| 성능            | broad phase와 solver는 큰 동적 장면에 유리하지만 현재보다 넓은 기능 | 정적 uniform-grid 후보만 조회하고 한 플레이어만 적분          | MVP 규모에서는 자체 방식 우세; M5 fixture에서 계속 측정                |
| 번들 크기       | 후보 package에 JS binding과 raw WASM `2,021,200 B` 포함             | 신규 외부 runtime 증분 `0 B`                                  | 자체 방식 우세                                                         |
| 라이선스·공급망 | 후보 패키지와 전이 dependency의 라이선스·보안 검토 필요             | 저장소 자체 코드와 기존 Three.js만 사용, 신규 dependency 없음 | 자체 방식 우세                                                         |
| 디버깅          | contact manifold와 solver 도구 학습이 필요                          | 위치·속도·축별 해소·surface height를 직접 기록 가능           | 현재 팀에는 자체 방식 우세                                             |
| 확장성          | 동적 오브젝트, 힘, 관절과 복잡한 mesh에 유리                        | 그 요구가 생기면 복잡도가 빠르게 증가                         | 미래 재검토 조건                                                       |

따라서 MVP에는 자체 controller를 쓴다. “엔진이 항상 느리다”는 판단이 아니라, 현재 Play 계약이 동적 물리의 이점을 사용하지 않는다는 범위 판단이다. package 크기는 위 재현 명령의 배포 메타데이터만 기록하고 실제 browser gzip 또는 CPU 결과로 오인하지 않는다.

### 재현 가능한 결과 계약

`npm test -- --run tests/play/physics-spike.test.ts tests/play/levelColliders.test.ts tests/play/physics.test.ts`로 다음을 DOM/WebGL/WASM 없이 검증한다.

| fixture                | 범용 엔진 기준선                        | 자체 controller 완료 조건                             |
| ---------------------- | --------------------------------------- | ----------------------------------------------------- |
| `slope-surface`        | 해석적 plane shape cast / ground snap   | 최종 접촉 높이 차이 `≤ 0.02 m`                        |
| `curved-obstacle`      | capsule 대 원기둥의 해석적 최초 접촉    | 16회 축 sweep 결과 차이 `≤ 0.0001 m`                  |
| `long-frame-boundary`  | fixed step 최대 substep `5`             | 10초 frame 입력에도 정확히 `5` step                   |
| finite park edge       | surface가 끝나면 중력과 fall recovery   | 암묵적 바닥 없음, `y < -8 m`에서 `fall`               |
| grounded wall pressure | 입력은 있으나 접촉 때문에 이동하지 못함 | `12 s` 뒤 `stuck`; 정상 idle은 이 timer를 늘리지 않음 |

이 하네스는 고정 UUID, 고정 입력과 `1/60 s` step만 사용하며 반복 실행 결과가 deep-equal임도 검증한다.

## 결과와 재검토 조건

장점은 외부 dependency 없이 작은 결정성 표면을 시험하고, 실패를 Reset으로 복구하기 쉽다는 점이다. 대가는 임의 mesh와 움직이는 물체를 자동으로 지원하지 않는다는 점이다.

다음 중 하나가 승인되면 이 ADR을 재검토한다.

- 동시에 움직이고 서로 충돌하는 동적 물체가 필요함
- 회전 플랫폼, 탈것, 관절 또는 힘 기반 상호작용이 핵심 여정에 들어옴
- 단순 proxy로 시각적 곡면과 충돌의 차이를 허용오차 안에 유지할 수 없음
- 대표 장면에서 fixed-step CPU 예산을 지속적으로 초과함

재검토 때는 실제 후보 엔진 버전, 라이선스, lockfile 증분, gzip/WASM 전송 크기, 대표 장면 CPU p95와 결정성 결과를 같은 조건으로 기록한다.

## LevelDocument collider compiler 계약

- collider는 저장 문서 필드가 아니다. `type`, `transform`, `params`, `visible`, `collision.enabled`의 signature에서 매번 파생되는 runtime data다.
- 증분 compiler는 entity ID별 signature와 결과 object를 보관한다. 이동·전체 XYZ 회전·scale·치수·visibility·collision 설정이 바뀐 entity만 다시 컴파일하고, 삭제 ID는 cache에서 제거한다. `getStats()`의 `compiled/reused/removed`를 테스트에서 검증한다.
- broad-phase AABB는 local proxy의 모든 꼭짓점을 entity matrix로 변환해 구한다. 따라서 90° Y 회전뿐 아니라 X/Z 회전의 축 교환과 비균일 scale도 envelope에 반영된다.
- 평면/길/플랫폼은 위쪽 네 꼭짓점, 경사는 실제 `0.22 m` 두께 상자의 위쪽 네 꼭짓점으로 월드 plane과 normal을 만든다. `sampleColliderSurface`는 투영 사각형 경계를 `0.0001 m` tolerance로 포함하고 그 밖은 `null`을 반환한다.
- Play 진입 spawn 검증과 Reset도 AABB `max.y`가 아니라 해당 x/z의 같은 plane sample을 사용한다. Reset은 sample 위 `0.02 m` clearance를 더하고 첫 fixed step의 ground snap으로 안착한다.
- upright·수평 균일 scale인 식물/조명은 원기둥 narrow phase를 쓴다. 기울었거나 비균일 scale이면 보수적 box로 fallback한다.
- debug view는 실제 shape wireframe과 컴파일된 surface의 centroid contact marker/normal을 그린다. 표시값과 runtime sampler가 같은 compiler 결과를 사용한다.

## 검증 계약

- 30/60/120 Hz 렌더링에서 동일 입력의 이동 결과를 허용오차 안에서 비교한다.
- grounded에서만 점프하고 중력 뒤 안전 표면으로 돌아오는지 확인한다.
- 경사 이음부, 최대 단차, 벽 모서리, 곡면 proxy와 카메라 장애물 회피를 fixture로 유지한다.
- 유한한 공원 경계를 벗어나면 암묵적 바닥 없이 fall이 발생하고, grounded wall pressure도 stuck으로 판정되며, 두 상태 모두 문서를 변경하지 않고 Reset되는지 확인한다.
- Play 진입 전후의 직렬화된 ProjectDocument가 byte-equivalent인지 확인한다.

독립 구현 확인: 이 controller, 수치, 하네스와 collider compiler는 이 저장소의 `LevelDocument` 및 Pastel Toy Kit 모듈 치수에서 새로 작성했다. 원본 프로젝트의 코드, 상수, 데이터, shader, UI 문구 또는 binary를 사용하지 않았다. 이 변경에는 신규 외부/binary 자산이 없고 Rapier는 설치·배포하지 않으므로 자산 대장 변경도 없다.
