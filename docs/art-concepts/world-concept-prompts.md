# 부유 섬 월드 컨셉 이미지 — 생성 프롬프트 기록

> 기준일: 2026-08-23
> 대상: C-01(부유 섬 기본 구조) 결정에 따른 월드 형태 시각화
> 근거 문서: [3D 에셋 컨셉 지시서](../art/asset-concept-brief.md) §3 · §4.4 · §5
> 성격: 생성 프롬프트와 결과 평가의 감사 기록이다. 승인된 프로덕션 자산이 아니다.

이 문서는 [출처 대장 정책](../compliance/provenance-policy.md)이 요구하는 AI 생성물의 프롬프트 증빙이다. 이미지를 저장소에 반입할 경우 이 파일 경로를 manifest의 `aiGeneration.promptEvidence`로 사용한다.

## 생성 조건 (공통)

| 항목          | 값                                          |
| ------------- | ------------------------------------------- |
| 도구          | higgsfield MCP `generate_image`             |
| 요청 모델     | `nano_banana_pro`                           |
| 실행 모델     | `nano_banana_2` (서비스가 선택해 반환한 값) |
| 종횡비·해상도 | 4:3, 2400 × 1792                            |
| count         | 1                                           |
| 입력 이미지   | **0개** — `inputAssetIds: []`               |

### 입력 진술

세 프롬프트 모두 참고 이미지, 스타일 레퍼런스 또는 첨부 파일을 입력으로 사용하지 않았다. 프롬프트는 [3D 에셋 컨셉 지시서](../art/asset-concept-brief.md)의 텍스트 사양(치수, 4층 섬 구조, 팔레트 hex, 재질 규칙)에서만 도출했다.

`EXP-2026-001`로 격리된 두 참고 이미지는 생성 입력으로 사용하지 않았다. 해당 사건의 격리 조건이 생성 입력 사용을 명시적으로 금지하고 있다. [원본 자료 노출 기록](../compliance/source-exposure-log.md) 참조.

### 기존 후보 프롬프트와의 관계

[후보 생성 기록](./README.md)의 세 프롬프트에는 `Avoid: ... floating fantasy islands` 조건이 들어 있다. 이는 2026-08-23 C-01 결정 **이전**에 실행된 기록이며, 당시 [Art + UX Bible](../art/art-ux-bible.md) §15의 공중 섬 금지를 반영한 것이다. 그 기록은 실제로 사용한 프롬프트이므로 수정하지 않는다. 현재 유효한 방향은 C-01이다.

---

## v1 — 초안

- job id: `f3cae23b-cdb9-4f3e-9b5d-2df581ec9ab4`
- 파일: `world-concept-01.png`, sha256 `387793e614d3b80268488a63213ba58d46dfe04acb3fcf3ac34d9ae8678a3514`
- 상태: 저장소 밖 보관, manifest 미등록

### 결과

| 항목                                              | 판정                 |
| ------------------------------------------------- | -------------------- |
| 부유 섬 타일 클러스터, 4층 구조                   | 충족                 |
| 학교(성 형태) · 은행 · 우체국 · 입국등록소 실루엣 | 충족                 |
| 폭포, 위성 섬, 구 겹침 구름, 무텍스트             | 충족                 |
| §4.4 외곽선 없음                                  | 미충족 — 검은 외곽선 |
| §3.1 랜드마크 위계                                | 미충족 — 약 1.5배    |
| §3.3 비대칭 구도                                  | 미충족 — 대칭        |
| §4.4 큰 면 명암 그라디언트                        | 미충족 — 평면 단색   |

### 프롬프트

```text
Stylized 3D isometric game world concept render of a small floating island town in a pale
blue sky. Orthographic-style isometric view, camera azimuth 45 degrees, elevation about 30
degrees, minimal perspective distortion.

The island is built from five interlocking square land tiles at slightly different heights,
stepping like a staircase. Each tile reads in four clear layers from top to bottom: a flat
bright meadow surface (#8FCB7A), a darker green rim band just under the edge (#6BA860), an
angular faceted cliff made of a few large flat planes of soil (#7E7160) over rock (#9AA9A0),
and a rounded keel that narrows and closes softly at the bottom - never a sharp cone.

On the tallest central tile stands the largest building: a school shaped like a friendly
castle. Chunky round towers with crenellated tops, a wide arched main entrance, tall narrow
windows, soft butter-yellow walls (#FFD875) and pale violet conical roofs (#BBA7F8). It is
clearly the landmark, roughly three times taller than the other buildings.

Three smaller buildings sit on the surrounding lower tiles, each with a distinct silhouette:
- a bank: a squat symmetrical stone hall with four thick columns, a low aqua dome (#83DFC8)
  and a round vault-door motif on its face
- a post office: a warm coral (#FF8E7D) pitched-roof house with a small bell tower, a wide
  awning and an oversized rounded letter-slot arch beside the door
- an arrival registration office: an open gatehouse straddling the island's entry point,
  with a wide arch, a striped canopy and a low counter window, where a short wooden bridge
  connects to a small separate floating landing platform

A shallow stream (#9FD3E3) winds across the tiles and spills off two edges as thin waterfalls
that grow narrower and more transparent as they fall, dissolving into soft mist. Scatter eight
to twelve much smaller satellite islands around at different heights and distances, each
carrying only a tree or two or a single boulder. Fill the empty sky with clusters of four to
eight overlapping matte spheres forming soft clouds (#F2F5F7) against a low-saturation sky
(#BEDCEB); clouds never overlap the school's silhouette.

Material and lighting: hand-painted stylized game asset look, fully matte, no gloss, no metal,
no normal-map surface detail. Soft baked ambient occlusion in crevices only. Shading is warm on
top while the shadow side shifts slightly toward blue-violet and keeps its saturation. One soft
warm key light from the upper left, short soft shadows, no pure black. Chunky beveled edges
catch a gentle top highlight. Buildings are slightly exaggerated: wide sturdy bases, lighter
narrower tops. Small grass tufts, leaves and pebbles clustered unevenly at building bases.

Composition asymmetric with the visual weight offset to one side.

Absolutely no readable text, letters, numbers or lettering on signage. No magic, no ruins, no
weapons, no armor, no neon, no photorealism, no dark or gritty tones.
```

---

## v2 — 소유자 결정 반영

소유자 결정: 외곽선 제거, 랜드마크 5배, 대칭 구도 유지, 그라디언트 유지. 수정사항: 주변 콘텐츠 밀도 강화.

- job id: `6e604289-c0ca-4ae1-9f0b-79201129b6f5`
- 파일: `world-concept-02.png`, sha256 `c4c60436e27cd1c96ca091dc60ed7cbd3e8456ada7ab66cd18acdc3d3f90c3e6`
- 상태: 저장소 밖 보관, manifest 미등록

### 결과

| 지시             | 판정                                                                    |
| ---------------- | ----------------------------------------------------------------------- |
| 대칭 구도 유지   | 충족                                                                    |
| 주변 밀도 강화   | 충족 — 부유 섬 12개 이상, 밧줄다리, 풍차, 오두막, 구름 3개 층, 폭포 3개 |
| 외곽선 제거      | **역행** — v1보다 굵고 균일해짐. 벡터 일러스트에 근접                   |
| 큰 면 그라디언트 | 미충족 — 여전히 평면 단색                                               |
| 랜드마크 5배     | 미충족 — 실측 약 1.5배로 v1과 동일                                      |

### 실패 원인

1. **부정 지시의 역효과.** `NO outlines` · `no ink lines` · `no contour lines`를 반복할수록 모델이 해당 개념에 가중치를 준다.
2. **`hand-painted`가 2D를 부른다.** 지시서 §4.4의 정확한 용어지만 생성 프롬프트에서는 매체를 일러스트 쪽으로 끈다.
3. **배율 숫자는 구도에 밀린다.** `FIVE TIMES taller`를 균형 잡힌 4타일 대칭 구도와 함께 요구하면 모델이 구도를 우선해 정규화한다.

### 프롬프트

v1에서 바뀐 부분만 옮긴다. 나머지 문단은 v1과 같다.

```text
RENDERING STYLE - CRITICAL: absolutely NO outlines. No black contour lines, no ink lines, no
cel-shaded edge strokes, no comic outlines around any object. Form is read only by silhouette,
soft shading and color separation. Hand-painted stylized game asset look, fully matte, no
gloss, no metal, no reflections.

PAINTED SHADING - CRITICAL: every large surface carries a soft painted gradient rather than one
flat color. The bottom 20 percent of each wall, roof, cliff and meadow surface is painted darker
and the top 15 percent lighter, as if the light were painted in by hand. On the shadow side the
hue shifts slightly toward blue-violet while keeping its saturation; on the lit side it shifts
slightly toward warm yellow. Never desaturate to grey.

[학교] It is enormous, roughly FIVE TIMES taller than any other building, dominating the skyline.

RICH SURROUNDING WORLD - fill the whole frame, not just the center:
- Twenty to thirty additional floating islets of many different sizes scattered across the
  entire image at many depths and heights: a few large ones near the lower corners closer to
  the viewer, medium ones at mid distance, tiny ones far away and higher up. Each carries only
  simple content such as one or two trees, a boulder cluster, a patch of flowers, a small hut,
  a windmill, a lone bench or a lamp post.
- Several islets linked to each other and to the main cluster by small rope bridges and short
  wooden walkways.
- On the main tiles: winding light stone paths connecting the four buildings, low hedges, flower
  beds, scattered trees and bushes of varied heights, small fences, lamp posts, benches,
  planters, crates and a few pebbles.
- Three depth layers of clouds ... large soft cloud banks near the lower left and lower right
  corners partly passing in front of the island edges, medium clouds at mid depth between the
  islets, and small distant clouds high in the sky.
- A few tiny simple birds in the distance.
```

---

## v3 — 현행 프롬프트 (미실행)

v2의 실패 3건에 각각 다른 전략을 적용했다.

| 문제          | v2 표현                 | v3 전략                                                                          |
| ------------- | ----------------------- | -------------------------------------------------------------------------------- |
| 외곽선        | 부정형 3회 반복         | 부정형 삭제. **긍정 매체 앵커** — 소프트박스 스튜디오 촬영 미니어처 디오라마 CGI |
| 평면 단색     | `hand-painted stylized` | 해당 단어 삭제. 그라디언트를 **조명 현상**으로 서술                              |
| 랜드마크 배율 | `FIVE TIMES taller`     | 숫자 삭제. **기준물 비교** — 다른 건물 지붕이 학교 1층 아치 문 높이까지만        |
| 간판 낙서     | 언급 없음               | 간판·현판·배너를 빈 면으로 명시                                                  |

### 프롬프트

```text
A single stylized 3D CGI render of a floating island town, in the look of a physical
miniature diorama photographed in a softbox studio. Smooth rounded 3D geometry with wide
chamfered bevels, matte vinyl-clay material, soft global illumination, gentle contact
shadows. Isometric camera, azimuth 45 degrees, elevation 30 degrees, orthographic,
minimal perspective distortion.

SURFACE: every face carries a soft vertical light falloff produced by baked ambient
occlusion — each wall, roof, cliff face and meadow deck is brightest along its top edge
and darkens gradually toward where it meets the ground below it. Shadowed faces keep
their color saturation and drift slightly toward blue-violet; lit faces drift slightly
toward warm yellow. Surfaces are never a single uniform fill and never desaturate to
grey. Materials are fully matte: no gloss, no metal, no reflections.

SCALE — the single most important rule: the school is a colossal castle. The three other
buildings are small single-storey cottages, and their rooftops reach only as high as the
school's ground-floor entrance arch. The school's towers rise into the top quarter of
the frame.

CENTRAL CLUSTER: four thick square land tiles at slightly different heights, interlocking
in a balanced symmetrical cross. Each tile is a solid block: a flat bright meadow deck
(#8FCB7A), a clearly darker green rim band around the edge just below the deck (#6BA860),
an angular faceted cliff of a few large flat planes, soil (#7E7160) over rock (#9AA9A0),
and a rounded keel that narrows and closes softly at the bottom.

BUILDINGS
- Highest central tile — the school, a colossal friendly castle: chunky round towers,
  crenellated tops, tall pale violet conical roofs (#BBA7F8), soft butter-yellow walls
  (#FFD875), a wide arched main entrance, tall narrow windows.
- Left tile — a bank: a squat symmetrical stone hall, four thick columns, a low aqua dome
  (#83DFC8), a round vault-door motif on its face.
- Right tile — a post office: a coral (#FF8E7D) pitched-roof cottage with a small bell
  tower, a wide striped awning, an oversized rounded mailbox by the door.
- Front tile — an arrival registration office: an open gatehouse, wide arch, striped
  canopy, a low counter window, a short rope-and-plank bridge down to a small separate
  floating landing platform.

SURROUNDING WORLD, filling the whole frame: twenty to thirty additional floating islets of
varied size at many depths and heights, large ones near the lower corners, tiny ones far
and high; each carrying only a tree or two, a boulder cluster, a flower patch, a small
hut, a windmill, a bench or a lamp post. Several linked by small rope bridges. On the main
tiles: winding pale stone paths between the buildings, low hedges, flower beds, trees and
bushes of varied height, fences, lamp posts, benches, planters, crates, pebbles. A shallow
stream (#9FD3E3) crosses the tiles and spills off three edges as thin waterfalls that
narrow and fade into soft mist. Three depth layers of soft clouds built from clusters of
overlapping matte spheres (#F2F5F7): large banks near the lower corners passing in front
of island edges, medium clouds between the islets, small distant clouds high up; never
over the school's silhouette. A few tiny birds. Sky (#BEDCEB).

Lighting: one soft warm key from the upper left, short soft shadows, no pure black.

All signboards, plaques and banners are completely blank surfaces with no marks.

Avoid: 2D line art, drawn contour lines, cel shading, flat vector illustration, magic,
ruins, weapons, neon, photorealistic materials, dark tones.
```

### 예상 위험

`photographed in a softbox studio` 앵커가 결과를 지나치게 사실적인 점토 질감으로 끌 수 있다. 지시서 §4.4의 매끈한 매트 표면에서 벗어나면 이 구절을 빼고 `soft global illumination`만 남긴다.

---

## v4 — 컨셉 플레이트 등급

소유자 요청: "MVP 수준으로 보인다, 더 고급스럽게." 진단한 다섯 가지 결핍(조명 이야기 없음, 깊이 신호 없음, 초점 없음, 건물이 픽토그램, 재질 미분화)을 모두 프롬프트에 반영했다.

- job id: `8f8b3e44-c799-494d-b371-feaea1ca50c0`
- 파일: `world-concept-04.png`, sha256 `8ba7ce4cbadd876b74bc06bab2678f2c2534cb69df3df0a8bc16a5872604b87c`
- 상태: 저장소 밖 보관, manifest 미등록

### 등급 정의 — 재현 대상이 아님

이 이미지는 **컨셉 플레이트**다. 방향을 설명하기 위한 것이며 엔진이 재현할 목표가 아니다. 아래 장치는 런타임에 존재하지 않는다.

| 장치           | 이미지에서              | 런타임에서                                              |
| -------------- | ----------------------- | ------------------------------------------------------- |
| 얕은 심도      | 전경 구름·섬이 흐려짐   | 없음. 지시서 §3.6 세계 시선은 orthographic, 후처리 없음 |
| 약한 망원 원근 | 미니어처 촬영감         | 없음. orthographic 고정                                 |
| 대기 원근      | 먼 섬이 하늘색으로 탈색 | 정점 컬러 기반 거리 탈색으로 **부분 재현 가능**         |
| 강한 방향광    | 넓은 그림자 면적        | High 프리셋에서만. Low는 그림자 자체가 꺼짐             |

[Art + UX Bible](../art/art-ux-bible.md) §16의 인수 판정과 §14 대표 장면 비교에는 이 플레이트를 쓰지 않는다. 그 용도에는 orthographic·후처리 없음·세 품질 프리셋 전부를 갖춘 **엔진 목표 캡처**를 따로 만든다.

### 결과

| 항목                   | 판정                                                                  |
| ---------------------- | --------------------------------------------------------------------- |
| 외곽선 제거            | **충족** — v1 이후 처음. 긍정 매체 앵커가 작동했다                    |
| 재질 분화              | **충족** — 지붕 기와 열, 석재 블록, 목재 결, 벽 밑 이끼, 깨진 암반    |
| 건물 구체화            | **충족** — 굴뚝 연기, 덧댄 창고, 통·상자, 기대어 둔 자전거, 창가 화단 |
| 빈 간판                | 충족                                                                  |
| 나무·구름 변주         | 충족 — 4종 이상 수형, 구름 크기·개방도 변화                           |
| 심도·하늘 그라디언트   | 충족                                                                  |
| 대기 원근              | 부분 충족 — 원거리 헤이즈가 약함                                      |
| 초점 위계              | 부분 충족 — 외곽 섬에 소품이 여전히 많음                              |
| 그림자 면적 40%        | **미충족** — 여전히 부드러운 전역광 우세, 큰 어두운 덩어리 없음       |
| 림라이트·바운스광      | **미충족** — 관찰되지 않음                                            |
| 랜드마크 위계          | **미충족** — 약 2.5~3배. 우체국 지붕이 학교 1층 아치보다 훨씬 높다    |
| 절벽 색 `#7E7160` 흙층 | **미충족** — 대부분 회청색 암반으로 대체, 흙층이 사라짐               |
| 팔레트 정합            | 이탈 — 우체국이 Candy Coral보다 주황에 가깝고 입국등록소와 색이 겹침  |

### 독창성 위험

v4는 제작 완성도가 가장 높지만 동시에 **가장 일반적인 인상**이다. 조명·재질·소품 밀도가 올라가면서 Pastel Toy Kit의 고유 형태 언어(굵은 접합, 보이는 이음선, 파스텔 절제)가 흐려지고 흔한 모바일 게임 디오라마 쪽으로 이동했다. [Art + UX Bible](../art/art-ux-bible.md) §13의 D-01 ~ D-05가 이 이미지에서 읽히지 않는다.

고급스러움과 독창성은 자동으로 같이 오지 않는다. 다음 반복의 과제는 v4의 조명·재질 수준을 유지하면서 형태 언어를 Pastel Toy Kit 쪽으로 되돌리는 것이다.

### 프롬프트

```text
A stylized 3D CGI render of a floating island town, in the look of a handcrafted miniature
diorama photographed with a long lens. Smooth rounded geometry with wide chamfered bevels,
matte surfaces, no gloss, no metal, no reflections. Isometric-leaning three-quarter view,
azimuth 45 degrees, elevation 30 degrees, very slight telephoto perspective. Shallow depth
of field: the school at the center is critically sharp, the nearest foreground islets and
the lower cloud banks fall gently out of focus.

LIGHT: strong directional late-afternoon key light from the upper left at a low angle.
Roughly 40 percent of the scene sits in shadow - the right-hand faces of the land tiles, the
cliff undersides and the shaded walls of the buildings fall into deep cool shade that is
clearly darker than any lit surface, rich blue-violet, never washed out and never flat grey.
A warm amber rim light grazes the top edges of every island tile, roof and tower, separating
them crisply from the sky. Faint green bounce light from the meadow decks glows onto the
walls above them. Wide value range from deep shadow to bright highlight.

AERIAL PERSPECTIVE: the nearest foreground islets are fully saturated with crisp contrast;
mid-distance islets lose about a third of their saturation; the farthest islets and clouds
are pale, low-contrast and tinted toward the sky color until they almost dissolve into it.

FOCAL HIERARCHY: the school is the single focal point, carrying the scene's highest
contrast, sharpest detail and most saturated color. Detail density falls off with distance
from it. The bank and post office are simpler; the outer islets are reduced to large forms
with almost no small props.

SCALE - the most important structural rule: the school is a colossal castle. The three other
buildings are small single-storey cottages whose rooftops reach only as high as the school's
ground-floor entrance arch. The school's towers rise into the top quarter of the frame.

CENTRAL CLUSTER: four thick land tiles at slightly different heights interlocking in a
balanced symmetrical cross. Vary them: different thicknesses, slightly different rotations,
some rectangular rather than square. Each tile is a solid block reading in four layers - a
flat bright meadow deck (#8FCB7A), a clearly darker green rim band just below the deck
(#6BA860), an angular faceted cliff of a few large flat planes, soil (#7E7160) over rock
(#9AA9A0), and a rounded keel narrowing and closing softly at the bottom.

BUILDINGS - lived-in, not symbolic. Layered roofs with visible tile rows, chimneys, gutters
and downpipes, awnings hung at slightly different angles, a lean-to shed added onto one
side, stacked crates and barrels by a door, a bicycle leaning on a wall, window boxes with
overflowing flowers, a thin wisp of chimney smoke, soft weathering and moss where walls meet
the ground.
- Highest central tile: the school, a colossal friendly castle with chunky round towers,
  crenellated tops, tall pale violet conical roofs (#BBA7F8), soft butter-yellow walls
  (#FFD875), a wide arched entrance, tall narrow windows.
- Left tile: a bank, a squat stone hall with thick columns, a low aqua dome (#83DFC8) and a
  round vault-door motif.
- Right tile: a post office, a coral (#FF8E7D) pitched-roof cottage with a small bell tower,
  a striped awning and an oversized rounded mailbox by the door.
- Front tile: an arrival registration office, an open gatehouse with a wide arch, a striped
  canopy, a low counter window, and a rope-and-plank bridge down to a small separate
  floating landing platform.

MATERIALS: each material reads differently. Stone is slightly rough with chipped bevels;
painted plaster is smooth with patina near its base; wood shows plank direction; roof tiles
are laid in overlapping rows; grass has a soft velvet falloff; water is translucent with a
lighter foam edge.

SURROUNDING WORLD filling the whole frame: twenty to thirty additional floating islets of
varied size at many depths and heights, large ones near the lower corners, tiny ones far and
high, each carrying only a tree or two, a boulder cluster, a flower patch, a small hut, a
windmill or a lamp post. Several linked by small rope bridges. On the main tiles: winding
pale stone paths, low hedges, flower beds, fences, lamp posts, benches, planters. Vary the
trees across at least four distinct shapes and three green values. A shallow stream
(#9FD3E3) crosses the tiles and spills off three edges as thin waterfalls that narrow and
fade into soft mist. Soft clouds built from clusters of overlapping matte spheres (#F2F5F7)
in three depth layers, varied in size and openness, large banks near the lower corners
passing in front of the island edges, never over the school's silhouette. A few tiny birds.
Sky (#BEDCEB) with a subtle gradient, warmer toward the light.

A handful of tiny stylized people going about their day on the paths and bridges, small
enough to read as scale cues rather than characters.

All signboards, plaques and banners are completely blank surfaces with no marks.

Avoid: 2D line art, drawn contour lines, cel shading, flat vector illustration, uniform flat
lighting, magic, ruins, weapons, neon, photorealistic materials, dark or gritty mood.
```

---

## v8 — 승인된 기준 플레이트

v7의 잔여 문제 3건을 고쳤고 모두 해결됐다. 그러나 이전 7회에 없던 위반이 새로 발생했다.

- job id: `fa7c0c63-b860-4407-86a8-f5c13fe0587e`
- 파일: `world-concept-08.png`, sha256 `cf68020830e69ded218ca054cbb2439a44cb298037559364871f0b9a2a5d45f7`
- 16:9, 2752 × 1536
- 파일: [`world-concept-08.png`](./world-concept-08.png), manifest id `concept-world-v8`, `releaseScope: documentation`
- **상태: 2026-08-23 소유자 승인. 이 방향의 기준 플레이트로 확정됐다.**

### 결과

| 항목             | 판정                                                          |
| ---------------- | ------------------------------------------------------------- |
| 발판 재료 통일   | **해결** — 전부 잔디 상판 + 흙·암반 스커트. 흰 플라스틱 없음  |
| 발판 형태        | **유지** — 오목한 상판과 벌어진 스커트가 살아 있다            |
| 개울 → 폭포 연결 | **해결** — 개울이 데크를 가로질러 가장자리에서 떨어진다       |
| 우체국 지붕 색   | **해결** — 청회색 기와가 사라지고 코랄 계열로                 |
| 랜드마크 위계    | 유지 — v7 구도 그대로                                         |
| 계단 대체 경로   | 유지                                                          |
| L2 모티프 4건    | 유지. 전원 기호 원형 창이 가장 선명                           |
| **읽히는 글자**  | **위반** — 은행과 우체국 정면에 영문 상호가 또렷하게 들어갔다 |
| 외곽선           | 부분 회귀 — 계단·울타리에 어두운 선이 약간                    |
| 그림자 면적      | 후퇴 — v6 · v7보다 부드러워졌다                               |

### 소유자 승인

소유자가 2026-08-23 이 이미지를 보고 방향을 확정했다. 더 이상의 수정 없이 **이 프로젝트의 기준 플레이트**가 된다. 이후 컨셉 이미지와 에셋은 이 플레이트의 분위기·품질·형태 언어를 기준으로 판정한다.

승인 범위는 **분위기, 컨셉, 품질 수준**이다. 세부 배치나 소품 하나하나가 확정된 것이 아니다.

### 허용 이탈 — 건물 정면의 영문 상호

건물 정면에 영문 상호가 들어갔다. 이는 세 가지를 동시에 위반한다.

- [3D 에셋 컨셉 지시서](../art/asset-concept-brief.md) §8 — 읽히는 글자 없음
- 같은 문서 §3.8 — 주제는 형태로만 드러낸다
- 이 프롬프트 자신의 `All signboards, plaques and banners are completely blank with no marks`

소유자가 이 상태로 승인했으므로 **이미지 한 건에 한정한 허용 이탈로 기록한다.** 다만 규칙 자체는 유지된다.

- 이 플레이트는 문자가 들어간 채로 승인됐다.
- **개별 건물 에셋에는 문자를 넣지 않는다.** §3.8의 "주제는 형태로만 드러낸다"는 에셋 제작에 그대로 적용된다.
- 건물 식별이 필요하면 문자가 아니라 실루엣과 L2 모티프로 해결한다. 이미 그렇게 되어 있다 — 전원 기호 원형 창, 디스크 플래터 금고문, 접시 안테나, 빈 프레임 아치.

아래는 왜 글자가 들어갔는지에 대한 기록이다. 이후 생성에서 반복하지 않기 위해 남긴다.

**프롬프트가 스스로 글자를 불렀다.** 두 가지가 겹쳤다.

1. 건물을 `a bank`, `a post office`라는 **이름**으로 불렀다. 모델은 그 정체성을 강화하려 할 때 가장 확실한 수단인 문자를 쓴다.
2. `signboards, plaques and banners`라는 단어를 **언급했다.** 비워 두라고 지시해도 언급 자체가 간판을 그리게 만들고, 그려진 간판은 채워지기 쉽다. 규칙 1(부정형 역효과)과 같은 구조다.

해결은 둘 다 제거하는 것이다.

- 건물을 이름으로 부르지 않고 형태로만 서술한다. `a bank` → `a squat columned hall with a low dome and a round grooved door`
- 간판·현판·배너라는 단어를 프롬프트에서 완전히 뺀다. 비워 두라고 말하지 말고 **존재를 언급하지 않는다.**

---

## v7 — 구도로 위계를 만들다

v6의 두 과제를 각각 다른 방식으로 고쳤다. 배율 지시를 버리고 구도를 바꿨고, 발판은 형태를 먼저 못 박고 재료를 조건절로 붙였다.

- job id: `9490cedf-fdcf-4a7b-aee1-655cc45974f5`
- 파일: `world-concept-07.png`, sha256 `3ad1d82426bdb0c01295e06469c70086637f002813e7c24bd019e679df1db6be`
- 16:9, 2752 × 1536
- 상태: 저장소 밖 보관, manifest 미등록

### 결과

| 항목                | 판정                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------ |
| **랜드마크 위계**   | **해결** — 7회 만에 처음. 학교가 별도의 높은 섬에 단독으로 서고 긴 돌계단이 올라간다 |
| 키캡 형태           | 부분 복귀 — 오목한 상판과 스커트가 돌아왔다                                          |
| 키캡 재료           | **혼재** — 흰 키캡과 잔디 섬이 한 줄에 섞였다                                        |
| 계단 대체 경로      | 충족 — 발판 줄 옆에 나무 계단                                                        |
| 배경 섬 · 하늘 여백 | 충족                                                                                 |
| 조명                | 유지 — v6 수준                                                                       |
| L2 모티프 4건       | 충족. 전원 기호 원형 창이 특히 선명                                                  |
| 팔레트              | 부분 이탈 — 우체국 지붕이 청회색 기와                                                |
| 폭포                | 개울과의 연결이 불분명                                                               |

### 배율 문제의 해법 — 확인됨

v1 ~ v6에서 `three times`, `FIVE TIMES`, `아치 하나가 오두막 한 채 높이`, `오두막 8층 높이`를 모두 시도했으나 매번 약 2배로 수렴했다. v7에서 **배율 지시를 완전히 삭제하고 배치를 바꾸자 한 번에 해결됐다.**

> the school does NOT sit among the other buildings. It stands alone on its own island, floating clearly higher and slightly behind them, with open sky visible in the gap beneath its island.

일반화하면 이렇다. **크기 위계는 크기로 지시하지 말고 배치로 만든다.** 모델은 배율 숫자를 구도 요구와 충돌할 때 버리지만, 배치 지시는 구도 그 자체이므로 버리지 않는다.

### 남은 문제 — 키캡 재료의 혼재

v5는 흰 플라스틱 키캡, v6은 잔디 블록, v7은 둘이 한 줄에 섞였다. "키캡인데 재료가 땅"이라는 서술 순서 뒤집기는 형태를 되찾는 데는 성공했지만 재료를 일관되게 만들지는 못했다.

다음에는 예외를 명시적으로 차단한다.

> Every stepping platform without exception has a grass top and a soil-and-rock skirt. None of them are white, plastic or bare.

---

## v6 — 넓은 시야와 두 종류의 부유물

소유자 요청: 배경 섬 복귀, 하늘 여백 확대, 게임 아트 스튜디오 수준의 품질.

- job id: `6e871bdc-44cd-40f1-b610-10bfd3689bde`
- 파일: `world-concept-06.png`, sha256 `1cb0ead654e0234fb518829d3e1a2becb5c95d5f13cf3acb8896174a6396ee0f`
- 종횡비: **16:9** (2752 × 1536). 하늘 여백을 위해 4:3에서 변경
- 상태: 저장소 밖 보관, manifest 미등록

### 결과

| 항목                          | 판정                                                                  |
| ----------------------------- | --------------------------------------------------------------------- |
| 배경 섬 복귀                  | **충족** — 화면 전역에 자연 섬. 가장자리에서 잘려 세계가 이어진다     |
| 하늘 여백                     | **충족** — 16:9와 좌상단 광원으로 시야가 트인다                       |
| 조명                          | **충족** — 6회 만에 처음. 방향광, 하늘 그라디언트, 면별 명암 차       |
| 발판의 재료감                 | **충족** — 잔디 상판과 흙 밑동. 흰 플라스틱 문제 해결                 |
| 팔레트 정합                   | 개선 — 우체국이 코랄로, 성벽이 버터 옐로우로 돌아옴                   |
| L2 모티프 4건 · 퍼걸러 · 벤치 | 유지                                                                  |
| **키캡 형태**                 | **회귀** — 오목한 상판과 스커트 플레어가 사라져 둥근 초록 블록이 됐다 |
| 랜드마크 위계                 | 미충족 — 약 2배. "오두막 8층 높이" 미달. 6회 연속                     |
| 발판 경로의 목적지            | 불명확 — 어디서 시작해 어디로 이어지는지 읽히지 않는다                |
| 분기 나무                     | 미충족                                                                |

### 재료와 형태의 trade-off

v5는 형태(키캡)를 얻고 재료(땅)를 잃었고, v6은 재료를 얻고 형태를 잃었다. 한 프롬프트에서 둘을 동시에 요구하면 모델이 한쪽으로 수렴한다.

다음 반복에서는 **형태를 먼저 못 박고 재료를 조건절로 붙인다.**

> 발판은 키캡이다 — 오목한 상판, 아래로 벌어지는 스커트. 그 키캡이 돌과 흙으로 깎여 있고 상판에만 잔디가 덮여 있다.

"땅인데 키캡 모양"이 아니라 "키캡인데 재료가 땅"으로 서술 순서를 뒤집는다.

### 랜드마크 배율 — 6회 연속 실패

`three times` · `FIVE TIMES` · `입구 아치 하나가 오두막 한 채 높이` · `오두막 8층 높이` 를 모두 시도했으나 매번 약 2배에 수렴했다. 균형 잡힌 4타일 구도와 배율 요구가 충돌하면 모델은 구도를 택한다.

다음에는 **구도를 바꿔 배율을 얻는다.** 학교를 별도의 더 높은 섬에 올리고 나머지 세 건물을 아래 층에 두면, 배율이 아니라 높이 차로 위계가 생긴다.

---

## v5 — 에셋 레퍼런스 등급

소유자 수정 5건 반영: 키캡을 발판 섬 전용으로, 건물 기능 비확정, L3를 근접 보상으로, 밀도 규칙 이원화, 이미지 목적을 에셋 레퍼런스로.

- job id: `0682c24a-3cb0-4e82-8418-6796cb2ebf48`
- 파일: `world-concept-05.png`, sha256 `426205051fb277630856eb704bdc04c91a778bb050e246d5ecdfe6d1e2998ebf`
- 상태: 저장소 밖 보관, manifest 미등록

### 결과

| 항목                               | 판정                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| 키캡 발판 (L1)                     | **충족** — 상판 오목, 스커트 벌어짐, 각인 없음                                  |
| 본섬 4타일은 키캡 아님             | **충족** — 평범한 두꺼운 블록. 구분이 한눈에 읽힌다                             |
| 점프 없는 대체 경로                | **충족** — 계단형 워크웨이가 발판 경로와 나란히                                 |
| 심도 제거, 전면 선명               | **충족** — 에셋 레퍼런스로 쓸 수 있다                                           |
| L2 모티프 4건                      | **충족** — 전원 기호 원형 창, 디스크 플래터 금고문, 접시 안테나, 빈 프레임 아치 |
| 노드-엣지 퍼걸러 · 스페이스바 벤치 | **충족**                                                                        |
| 외곽선 없음 · 빈 간판              | 충족                                                                            |
| 사람 스케일 큐                     | 충족                                                                            |
| 랜드마크 위계                      | 부분 — 여전히 약 2배. "입구 아치 하나가 오두막 한 채 높이"는 미달               |
| 발판의 재료감                      | **미충족** — 흰 플라스틱 블록으로만 보이고 땅으로 읽히지 않는다                 |
| 팔레트 정합                        | **미충족** — 우체국이 테라코타, 성벽이 크림색으로 탈색                          |
| 그림자 면적 · 림라이트             | **미충족** — 4회 연속. 여전히 부드러운 전역광                                   |
| 분기 나무                          | 미충족 — 수형이 모두 비슷한 둥근 형태                                           |

### 발판의 재료감 문제

키캡 형태 자체는 정확히 나왔지만 순백 플라스틱 블록으로만 보인다. 잔디 상판도 흙 밑동도 없어서 **떠 있는 땅이 아니라 화면 위에 얹힌 UI 요소**처럼 읽힌다. 왼쪽 아래 하나만 초록 상판을 갖고 있고 나머지는 전부 흰색이다.

지시서 §3.8은 발판을 "주변의 작은 부유 섬"으로 정의한다. 형태는 키캡이되 **재료는 땅**이어야 한다. 다음 반복에서 발판 상판에 잔디를, 스커트 아래에 얕은 흙·암반층을 넣어 본섬과 같은 재료군에 속하게 한다. 형태로만 구분하고 재료로는 구분하지 않는다.

### 프롬프트

v4에서 바뀐 부분만 옮긴다. 나머지 문단은 v4와 같다.

```text
[목적] This is a reference sheet for building game assets, so every object must be clearly
legible: everything is in sharp focus edge to edge, nothing is blurred, and objects are
arranged so they do not hide each other's silhouette.

MAIN CLUSTER: four thick land tiles ... These four tiles are plain ground, NOT keycaps.

STEPPING PLATFORMS: the small floating islets scattered around the main cluster are shaped
like keyboard keycaps - top surface very gently concave, rim flaring slightly outward and
downward like a keycap skirt. The smallest are single keys; a few are two or three keys
joined. They are sized and spaced like platforms a person could hop across, sitting at
varied heights within one step of each other, forming readable hopping routes from a small
landing platform up toward the main cluster. Keep every keycap completely blank: no
letters, numbers or symbols engraved on any of them. The contrast between the plain ground
you stand on and the keycap platforms you hop across must be obvious at a glance. A gentle
stepped walkway of bridges runs alongside one of the hopping routes as an alternative path.

SCALE: the school is a colossal castle - its entrance arch alone is as tall as an entire
cottage.

[건물 L2 모티프 4건과 퍼걸러·스페이스바 벤치는 모티프 프롬프트 조각과 동일]

Avoid: depth of field, blur, ... engraved letters or numbers, binary digits, falling code,
circuit-board texture, gaming RGB, neon, dark tech aesthetics, robots, brains, lightbulbs.
```

### 다음 반복 과제

1. 발판에 잔디 상판과 흙·암반 밑동을 넣어 땅으로 읽히게 한다
2. 팔레트 hex를 건물별로 다시 못 박는다 — 특히 우체국 `#FF8E7D`
3. 그림자는 비율 대신 **어느 면이 어두운지**로 지정한다 (규칙 7)
4. 랜드마크는 층수로 지정해 본다 — "오두막은 1층, 학교는 그 8층 높이"

---

## 이미지 목적 재정의 (2026-08-23)

소유자가 이 컨셉 이미지의 목적을 확정했다. **이후 개별 에셋을 제작하기 위한 레퍼런스**이며, 합의 대상은 전체 분위기·컨셉·품질 수준이다. 완성된 화면이 아니고 세부 디테일을 확정하는 자리도 아니다.

이 재정의는 v4의 등급 전제를 뒤집는다.

| v4에서 넣은 장치 | v5에서   | 이유                                                       |
| ---------------- | -------- | ---------------------------------------------------------- |
| 얕은 심도        | **제거** | 흐려진 오브젝트는 에셋 레퍼런스로 쓸 수 없다               |
| 약한 망원 원근   | 유지     | 형태 판독을 방해하지 않는다                                |
| 대기 원근        | 약화     | 원거리 발판도 형태가 읽혀야 한다                           |
| 강한 방향광      | 유지     | 재질과 입체를 설명한다                                     |
| 초점 위계        | 완화     | 모든 오브젝트가 에셋 후보이므로 특정 구역만 뭉개면 안 된다 |

v4가 "고급스럽게 보이는 플레이트"였다면 v5는 **"에셋을 뽑아낼 수 있는 레퍼런스"** 다. 두 목표가 충돌하는 지점에서는 판독성을 우선한다.

근접에서만 보일 디테일(지시서 §3.8 L3)은 이 이미지에 없어도 된다. 개별 에셋 제작 단계에서 넣는다.

---

## 모티프 프롬프트 조각

[3D 에셋 컨셉 지시서](../art/asset-concept-brief.md) §3.8의 주제 모티프를 프롬프트로 옮긴 것이다. v4 프롬프트에 덧붙여 쓰며 단독으로 실행하지 않는다.

핵심은 **키캡 형태를 주변 작은 발판 섬에만 적용**하는 것이다. 본섬 네 타일에 적용하면 머무는 땅과 건너가는 발판의 구분이 사라진다.

```text
THEME - the island is a waypoint people pass through before entering a computer and AI
academy. The theme shows only through form, never through text, logos or signage.

STEPPING PLATFORMS: the small floating islets scattered around the main cluster are shaped
like keyboard keycaps - top surface very gently concave, rim flaring slightly outward and
downward like a keycap skirt. The smallest are single keys; a few are two or three keys
joined. They are spaced and sized like platforms a person could hop across, sitting at
varied heights within one step of each other. Keep them completely blank: no letters,
numbers or symbols engraved on any of them.

The four main land tiles that carry the buildings are NOT keycaps. They keep their plain
thick block form with a meadow deck, a darker rim band, a faceted cliff and a rounded keel.
The contrast between plain ground you stand on and keycap platforms you hop across should
be obvious.

QUIET BUILDING MOTIFS, one per building, easy to miss:
- the school has one large circular window above its entrance arch, a ring broken by a
  short vertical bar at the top
- the bank's round vault door reads as a disc platter, concentric grooves around a small
  central spindle
- the post office's bell tower doubles as a signal tower with a small dish on its roof
- the arrival gatehouse's arch frames an empty rectangular opening with a single vertical
  bar standing at its top edge

One pergola built from spherical nodes joined by smooth curved edges stands on a lower
tile. One tree species branches in regular two-way forks. Benches are shaped like long
blank spacebar keys.

Each building must still read first as a school, a bank, a post office and a gatehouse.
The motifs are a reward for looking closely, not the first thing seen.

Do not use: recognizable real-world devices or brands, engraved letters or numbers on any
keycap, binary digits, falling code, realistic circuit-board texture, gaming RGB, neon,
dark tech aesthetics, robots, brains or lightbulbs.
```

---

## 프롬프트 작성 규칙

이 세 번의 실행에서 확인한 규칙이다. 이후 월드·프롭·캐릭터 컨셉 생성에 공통 적용한다.

1. **금지 사항을 반복 강조하지 않는다.** 부정형은 해당 개념의 가중치를 올린다. 원하는 결과를 긍정형으로 서술하고, 부정형은 프롬프트 끝의 짧은 `Avoid:` 한 줄에 모은다.
2. **매체를 먼저 고정한다.** 첫 문장에서 무엇으로 만든 무엇인지(3D CGI 렌더 / 미니어처 디오라마 / 스튜디오 조명) 확정한다. 이것이 외곽선·질감·입체감을 한꺼번에 결정한다.
3. **문서 용어를 그대로 옮기지 않는다.** `hand-painted`처럼 지시서 안에서 정확한 용어가 생성 도구에서는 다른 매체를 부를 수 있다. 의도를 현상으로 풀어 쓴다.
4. **크기 위계는 크기로 지시하지 말고 배치로 만든다.** `N times taller`도 기준물 비교도 구도 요구와 충돌하면 무시된다(v1 ~ v6, 6회 실패). 대상을 다른 곳에 두는 배치 지시는 구도 그 자체이므로 버려지지 않는다(v7, 1회 성공).
5. **팔레트는 hex로 명시한다.** 세 실행 모두 hex 지정 색은 잘 지켜졌다.
6. **간판·현판·배너는 언급 자체를 하지 않는다.** v5 ~ v7에서는 "빈 면으로 둔다"가 통했지만 v8에서 뚫렸다. 언급하면 그려지고, 그려진 간판은 채워진다. 존재를 말하지 않는 것이 유일하게 확실하다.
7. **건물을 이름으로 부르지 않는다.** `a bank`, `a post office`처럼 정체성을 이름으로 주면 모델이 그것을 문자로 확인하려 든다. 형태로만 서술한다 — `a squat columned hall with a low dome and a round grooved door`.
8. **`no pure black`은 그림자를 막는다.** 넓은 그림자 면적을 원하면 이 구절을 빼야 한다. 다만 v4에서 지웠는데도 조명이 부드럽게 나온 것으로 보아, 그림자는 비율(`40 percent`)보다 **어느 면이 어두운지**를 지정해야 할 가능성이 높다.
9. **소품 밀도와 형태 언어는 trade-off다.** 디테일을 올리면 완성도는 오르지만 고유 형태 언어가 묻힌다. 독창성 항목 D-01 ~ D-05가 여전히 읽히는지 매번 확인한다.

## 저장소 반입 시 필요한 것

두 결과 파일은 현재 저장소 밖에 있고 manifest에 등록되어 있지 않다. 반입하려면 자산마다 아래를 채운다.

| 필드                          | 값                                                    |
| ----------------------------- | ----------------------------------------------------- |
| `type`                        | `concept-image`                                       |
| `creator`                     | higgsfield `nano_banana_2`, directed by project owner |
| `license`                     | 서비스 약관 확인 후 기재                              |
| `releaseScope`                | `documentation`                                       |
| `aiGeneration.promptEvidence` | `docs/art-concepts/world-concept-prompts.md`          |
| `aiGeneration.inputAssetIds`  | `[]`                                                  |
| `aiGeneration.inputStatement` | 참고 이미지·스타일 레퍼런스를 입력으로 사용하지 않음  |
| `sha256`                      | 위 각 절의 값                                         |

등록 후 `npm run audit:assets`로 hash 일치를 확인한다.

## 이력

| 버전 | 날짜       | 변경                                                                      | 결과                                                         |
| ---- | ---------- | ------------------------------------------------------------------------- | ------------------------------------------------------------ |
| v1   | 2026-08-23 | 초안                                                                      | 구조 충족, 재질 4건 미충족                                   |
| v2   | 2026-08-23 | 외곽선 제거 · 랜드마크 5배 · 밀도 강화 지시                               | 밀도 충족, 외곽선 역행                                       |
| v3   | 2026-08-23 | 긍정 앵커 · 조명 현상 서술 · 기준물 비교 · 빈 간판                        | 미실행                                                       |
| v4   | 2026-08-23 | v3 + 방향광 · 대기 원근 · 초점 위계 · 건물 구체화 · 재질 분화 · 심도      | 외곽선·재질·구체성 충족, 조명·위계 미충족, 독창성 후퇴       |
| v5   | 2026-08-23 | 키캡을 발판 전용으로 · 목적을 에셋 레퍼런스로 · 심도 제거 · L2 모티프 4건 | 발판 구분·모티프·판독성 충족, 발판 재료감·팔레트·조명 미충족 |
| v6   | 2026-08-23 | 배경 섬 복귀 · 16:9 하늘 여백 · 골든아워 조명 · 발판 재료감               | 조명·여백·배경 섬 충족, 키캡 형태 회귀, 배율 6회 연속 미달   |
| v7   | 2026-08-23 | 배율 지시 삭제 후 학교를 별도 상단 섬으로 · 키캡 형태 우선 서술           | **랜드마크 위계 해결**, 키캡 재료 혼재                       |
| v8   | 2026-08-23 | 발판 재료 예외 차단 · 개울-폭포 연결 · 우체국 지붕 색 지정                | 목표 3건 해결, **건물 정면에 영문 상호 유입으로 실격**       |
