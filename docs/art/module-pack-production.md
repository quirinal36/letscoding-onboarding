# Pastel Toy Kit 모듈 팩 제작·예산 기록

> 대상: M5-01, M5-02  
> 기준일: 2026-08-23  
> 범위: 저장 문서의 9개 공원 entity와 renderer-neutral 제작 계약 8종
> 개정: 2026-08-23 — C-02 결정에 따라 등급 H · S에 저작 메시와 핸드페인팅 텍스처를 허용한다. 등급 A · T의 texture 0 B는 유지한다. 등급 정의는 [3D 에셋 컨셉 지시서](asset-concept-brief.md) §4.1.

## 제작 원본과 이력

등급 A(식생·바위 등 반복 자산)와 등급 T(섬 타일·절벽·길·물)의 모든 런타임 형태는 저장소 안의 TypeScript 소스에서 Three.js 기본 primitive 또는 직접 만든 indexed triangle mesh로 생성한다. 이 두 등급은 외부 model, texture, HDRI, font, sample 또는 임시 binary를 사용하지 않는다.

등급 H(랜드마크·대표 건물)와 등급 S(일반 건물·다리·구조물), 그리고 사람 캐릭터는 C-02 결정에 따라 저작 메시와 albedo 텍스처를 사용한다. 이 자산들은 아래 "저작 메시·텍스처 계약"의 모든 항목을 채워야 한다. 화면 면적 대부분을 차지하는 반복 자산이 여전히 0 B이므로, texture 비용은 시선이 머무는 소수의 오브젝트에만 발생한다.

- 저장 문서 기본값·형상 변수: [`src/domain/defaults.ts`](../../src/domain/defaults.ts), [`src/domain/types.ts`](../../src/domain/types.ts)
- 런타임·편집 렌더러: [`src/scene/EntityMesh.tsx`](../../src/scene/EntityMesh.tsx)
- 반복 식생 instancing과 공유 리소스: [`src/scene/InstancedTrees.tsx`](../../src/scene/InstancedTrees.tsx), [`src/scene/treeRenderCache.ts`](../../src/scene/treeRenderCache.ts)
- renderer-neutral 편집 원본: [`src/editor/catalog.ts`](../../src/editor/catalog.ts), [`src/editor/moduleGeometry.ts`](../../src/editor/moduleGeometry.ts)
- geometry 계약 검증: [`tests/editor/module-geometry.test.ts`](../../tests/editor/module-geometry.test.ts)

최초 commit SHA는 아직 이 working tree에 `HEAD`가 없으므로 기록할 수 없다. 최초 commit 뒤 Git 이력을 이 절차형 원본의 제작 이력으로 사용하고, binary를 추가하면 canonical asset manifest의 `sourceFiles`, `firstCommit`, license review를 별도로 채운다.

## 형태 언어와 편집 가능한 변형

| 모듈군 | 저장 entity                    | 편집 가능한 핵심 변형                  | Pastel Toy Kit 형태 규칙                                       |
| ------ | ------------------------------ | -------------------------------------- | -------------------------------------------------------------- |
| 지형   | `ground`, `path`               | 너비·깊이/길이·두께·모서리 반경        | 낮고 넓은 둥근 블록, 따뜻한 길과 민트 지면의 명확한 경계       |
| 구조   | `platform`, `slope`, `railing` | 폭·깊이·높이·상승·기둥 간격            | 겹쳐 읽히는 단차, 완만한 연결면, bead-and-post 난간            |
| 식생   | `plant`                        | 5종 species·수관 크기·결정적 variation | 짧은 줄기와 단순 수관, 작은 화면에서도 종별 실루엣 유지        |
| 조명   | `light`                        | 3종 style·세기·범위·그림자             | 민트 기둥과 버터색 발광부, 기능 조명은 품질 preset에 따라 축소 |
| 휴식   | `seating`                      | 3종 style·좌석 수                      | 두꺼운 좌판, 둥근 등받이, 차가운 접합 다리                     |
| 장식   | `decoration`                   | 5종 style·결정적 variant               | 화분·분수·표지·휴지통·아치를 큰 덩어리와 작은 기억점으로 구분  |

범위를 벗어나거나 서로 충돌하는 치수는 GPU buffer를 만들기 전에 거부한다. 모듈 geometry는 position, unit normal, UV, CCW winding, non-degenerate triangle, bounds와 selection proxy 계약을 모두 통과해야 한다.

## 런타임 예산

아래 수치는 entity 한 개의 상한 목표다. 실제 WebGL renderer 수치는 같은 `park-500`·`park-1000` 장면의 세 품질 preset에서 `renderer.info`로 다시 측정하며, 전체 장면 hard gate는 [성능 예산 ADR](../decisions/performance-budget.md)을 따른다.

| 모듈군      |             entity당 triangle 목표 |                   texture 예산 | 반복 배치 정책                                              |
| ----------- | ---------------------------------: | -----------------------------: | ----------------------------------------------------------- |
| 지형·길     |                         1,200 이하 |                            0 B | primitive geometry; 장면 profile에서 공유/cache 후보로 확인 |
| 플랫폼·경사 |                         1,200 이하 |                            0 B | primitive 또는 직접 만든 wedge geometry                     |
| 난간        |                         2,500 이하 |                            0 B | 기둥 간격으로 part 수 제한, 과밀 치수는 validation으로 차단 |
| 나무        | High 400 이하, Low/Medium 160 이하 |                            0 B | species·품질·재질 key별 instancing, geometry/material cache |
| 관목·꽃·풀  |                           800 이하 |                            0 B | 품질별 반복 수·detail 축소                                  |
| 조명        |                           800 이하 |                            0 B | Low/Medium에서 point light 생략, High에서만 기능 광원       |
| 좌석·장식   |                         1,500 이하 |                            0 B | 단순 primitive 조합, 외부 texture 없음                      |
| 사람 캐릭터 |                      7,000 ~ 9,000 | 1024² albedo 1장 (저품질 512²) | 본 24개 이하, 드로우 콜 2개 이하. 상세는 지시서 §7.10       |

위 표에서 사람 캐릭터를 뺀 나머지 행은 등급 A · T이며 texture 0 B를 계속 유지한다. WebGL shadow map·render target은 entity texture가 아닌 renderer 예산으로 별도 집계한다.

## 저작 메시·텍스처 계약 (등급 H · S)

C-02로 도입되는 등급 H · S와 사람 캐릭터에 적용한다.

| 등급 | 대상                             | entity당 triangle |                               texture | 텍셀 밀도     |
| ---- | -------------------------------- | ----------------: | ------------------------------------: | ------------- |
| H    | 랜드마크, 대표 건물, 특징적 프롭 |     4,000 ~ 9,000 |                      1024² albedo 1장 | 최대 256 px/m |
| S    | 일반 건물, 다리, 계단, 표지물    |     1,200 ~ 3,000 | 512² albedo, 카테고리별 아틀라스 공유 | 128 px/m      |

- albedo 1장만 쓴다. normal · roughness · metallic map을 만들지 않는다. 요철은 지오메트리로 표현한다.
- 등급 S는 카테고리별로 아틀라스를 공유해 드로우 콜과 texture 개수를 함께 줄인다.
- 품질 프리셋별 해상도 강등 규칙을 자산마다 정의한다. Low에서 H는 512², S는 256²로 내린다.
- 장면당 등급 H 자산 수를 제한한다. 시작값은 섬 클러스터 하나당 3개 이하.

### 자산 1건마다 채우는 항목

하나라도 비면 merge 하지 않는다.

1. 편집 가능한 메시 원본과 레이어를 보존한 텍스처 원본의 위치
2. canonical manifest의 `sourceFiles`, `firstCommit`, `sha256`, `license`, `creator`
3. 생성 도구를 썼다면 `aiGeneration`의 프롬프트 증빙 경로, `inputAssetIds`, 입력 진술
4. 압축 format과 mip 정책, 품질 프리셋별 강등 해상도
5. 실측 texture memory 기여분

### 성능 gate에 미치는 영향

[성능 예산 ADR](../decisions/performance-budget.md)의 texture memory 예산 96 ~ 384 MiB는 지금까지 실측 대상이 아니었다. 개발 overlay가 scene texture estimator 없이 `측정 불가`를 표시하기 때문이다. 등급 H · S가 들어오면 이 값이 실제 gate가 되므로 **estimator 구현이 첫 텍스처 자산 merge보다 선행되어야 한다.** 그전까지는 등급 H · S 자산을 release candidate 장면에 포함하지 않는다.

## 품질 우선순위

- Low에서도 저장 entity의 실루엣, 선택 proxy, 배치 유효/무효 상태와 충돌은 유지한다.
- 식생 세부 단계, contact shadow, point light와 shadow map을 먼저 줄인다.
- 선택된 나무는 개별 renderer로 잠시 분리해 outline과 gizmo를 유지하고, 나머지는 instancing한다.
- 공유 cache는 페이지 종료에서 명시적으로 해제하고 재생성 가능성을 단위 테스트한다.
- 품질별 대표 장면의 최종 시각 승인과 triangle 실측은 Public Beta 성능 hard gate에 결과를 첨부한다.

## 사람 검토 게이트

코드와 자동 검증은 제작 계약을 증명하지만, 다음 항목은 실제 RC 캡처·프로파일과 독립 검토자가 필요하다.

1. 각 품질에서 모듈군 실루엣과 선택·오류 단서가 유지되는지
2. `park-500`·`park-1000`에서 위 entity 상한과 전체 장면 예산을 넘지 않는지
3. 특정 제품의 고유 형태·팔레트·UI 인상을 과도하게 연상시키지 않는지
4. 최초 commit과 release artifact가 같은 감사 가능한 source history를 가리키는지
