# 프롭 컨셉 이미지 — 생성 프롬프트 기록

> 기준일: 2026-08-23
> 대상: 등급 H · S 프롭의 **근접 품질 기준** 확인
> 근거 문서: [3D 에셋 컨셉 지시서](../art/asset-concept-brief.md) §4.1 · §4.2 · §4.3 · §4.4 · §3.8 L3
> 짝 문서: [월드 컨셉 프롬프트 기록](./world-concept-prompts.md)

월드 레퍼런스([v8](./world-concept-08.png))가 합의한 것은 **멀리서 본 품질**이다. 지시서 §2는 세계 시선과 손 닿는 시선이 서로 다른 제작 등급이라고 정하고 있으므로, 프롭 등급의 품질 기준은 따로 확인해야 한다. 이 문서가 그 기록이다.

## 생성 조건 (공통)

| 항목        | 값                                                 |
| ----------- | -------------------------------------------------- |
| 도구        | higgsfield MCP `generate_image`                    |
| 요청 모델   | `nano_banana_pro` / 실행 `nano_banana_2`           |
| 종횡비      | 1:1 (2048 × 2048) — 단일 프롭 디오라마에 맞춘 비율 |
| 입력 이미지 | **0개** — `inputAssetIds: []`                      |

프롬프트는 지시서의 텍스트 사양에서만 도출했다. 참고 이미지나 스타일 레퍼런스를 입력으로 사용하지 않았다.

---

## p1 — 우체국 건물 단독

- job id: `8350fc47-5e8a-4e28-8983-b6bcda89541b`
- 파일: [`prop-postoffice-01.png`](./prop-postoffice-01.png), manifest id `concept-prop-postoffice-p1`, `releaseScope: documentation`

### 결과

| 항목                   | 판정                                                                          |
| ---------------------- | ----------------------------------------------------------------------------- |
| 읽히는 글자            | **없음** — 새 규칙 6 · 9가 처음 적용되어 v8의 문제가 재발하지 않았다          |
| 디오라마 받침 (§4.3)   | **충족** — 낮은 원반, 잔디 상판, 흙·암반 측면, 액센트가 한쪽에만 비대칭 배치  |
| L3 근접 디테일 (§3.8)  | **충족** — 기와 균일 열, 벽 하단 규칙 패널, 좌대 돌 반복 리듬, 홈통과 배수관  |
| L2 모티프              | 충족 — 종탑의 작은 원형 접시, 투입구 슬롯                                     |
| 재질 분화 (§4.4)       | **충족** — 회벽·기와·목재·석재·이끼가 각각 다르게 읽힌다                      |
| 표면에 그린 명암       | **충족** — 아래는 어둡고 위는 밝다. 그림자 쪽 색상이 청보라로 회전한다        |
| 베벨 하이라이트        | 충족 — 지붕 상단 모서리의 따뜻한 림                                           |
| 외곽선 없음            | 충족                                                                          |
| 실루엣 3단 위계 (§4.2) | 부분 — 받침 단이 약해 `2 : 5 : 3` 비례가 흐리다                               |
| 팔레트 분리 (§5.2)     | **미충족** — 벽·지붕·투입구가 모두 같은 코랄 계열이라 명도 차 12%에 못 미친다 |
| 그림자 색상 회전 강도  | 과함 — 지붕 우측이 두 가지 색처럼 보인다                                      |

### 확인된 것

**월드 시선에서 끝내 되지 않던 표면 명암이 프롭 스케일에서는 작동한다.** v1 ~ v8 월드 이미지에서 여덟 번 요구했지만 늘 부드러운 전역광으로 수렴했던 §4.4의 "큰 면에 명암 그라디언트"가 이 프롭에서는 한 번에 나왔다. 오브젝트가 화면을 채우면 모델이 면마다 명암을 배분할 여유를 갖는다는 뜻이다.

이는 지시서 §2의 전제 — 세계 시선과 손 닿는 시선은 서로 다른 제작 등급 — 를 생성 결과로도 확인해 준다. 월드 이미지에서 프롭 품질을 요구하는 것은 애초에 무리였다.

### 팔레트 실패는 프롬프트 탓

벽을 `coral plaster`, 지붕을 `coral tiles`, 투입구를 `deeper coral`로 지정했다. 세 부위를 같은 색 계열로 묶어 놓고 명도 차를 요구하지 않았으니 단조로워진 것은 당연하다.

다음 프롭부터는 **부위별로 서로 다른 팔레트 토큰을 배정하고 명도 차를 수치로 지정한다.** 예를 들어 벽은 Candy Coral, 지붕은 Slate Ink 계열의 어두운 값, 트림은 Milk Surface로 두면 §5.2의 명도 차 12%가 자연히 확보된다.

### 프롬프트

```text
A single stylized 3D game asset render: one small building standing alone on a round
display base, filling the frame. Three-quarter view, camera slightly above the roofline,
close enough that every surface is readable. Plain soft neutral backdrop, nothing else in
the scene. Fully matte, no gloss, no metal, no reflections, no outlines, no line art.
Sharp focus throughout.

THE BUILDING reads as three stacked masses: a broad sturdy footing, a taller wall body,
and a light narrow structure on top. The footing is wider than the body; the body is wider
than the top. Walls lean inward one or two degrees so nothing is perfectly rectangular.
Every edge carries a generous chamfer that catches a soft highlight.

Form: a compact cottage with a steep pitched roof of warm coral tiles laid in clean
overlapping rows, walls of soft coral plaster (#FF8E7D), and cream trim (#FFFEF8) around
the openings. A wide striped canopy in cream and coral shades a large arched serving window
on the front wall. Beside the door stands an oversized rounded drop box with a horizontal
slot, in a deeper coral, on a small stone plinth. A short open belfry sits on the roof
ridge, four slim posts under a tiny coral roof, with a small round dish mounted on one
post. A brick chimney with a thin wisp of smoke rises at the back. Wooden gutters run under
the eaves into a downpipe. Two window boxes overflow with small flowers.

CLOSE DETAIL, visible only at this distance: the roof tiles are laid in even courses; the
lower third of the walls is divided into regular panels by a shallow horizontal band; the
belfry posts are evenly spaced with matching grooves; the plinth stones repeat in a steady
rhythm. All of this is rhythm and proportion only, with no marks or symbols anywhere.

MATERIAL: painted plaster is smooth with soft patina near the ground; roof tiles are
slightly rough with tiny chipped corners; wood shows plank direction; stone has chipped
bevels. Shading is painted into the surfaces themselves: the lower fifth of each wall and
roof plane is noticeably darker, the top eighth noticeably lighter. Shadowed planes keep
their saturation and shift toward blue-violet; lit planes shift toward warm yellow. Gentle
ambient occlusion only where surfaces meet.

THE BASE is a low round disc, its diameter about one and a half times the building's widest
point and its thickness about a tenth of that diameter. Its top is grass (#8FCB7A), its
side is brown soil over grey rock. Scattered unevenly on one side only: three small grass
tufts, two pebbles and a few broad leaves, all low enough never to break the building's
silhouette. Bare ground on the opposite side. Soft moss where the walls meet the grass.

LIGHT: warm key light from the upper left, soft short shadow falling across the base, no
pure black, a faint amber rim along the top edges of the roof and belfry.

Avoid: any letters, numbers, symbols or writing on any surface, depth of field, blur, 2D
line art, contour lines, cel shading, flat vector illustration, flat uniform lighting,
gloss, chrome, neon, photorealistic materials, dark or gritty mood, clutter around the base.
```

### 다음 프롭에서 고칠 것

1. 부위별로 다른 팔레트 토큰을 배정하고 명도 차를 수치로 지정한다
2. 받침 단을 벽보다 눈에 띄게 넓고 두껍게 지정해 `2 : 5 : 3` 비례를 살린다
3. 그림자 색상 회전을 8 ~ 15° 범위로 명시해 과회전을 막는다

## p2 — 팔레트 분리

p1의 수정 3건을 모두 반영했고 모두 해결됐다. 대신 새 문제 두 가지가 생겼다.

- job id: `d449702c-de9b-4a8f-a6ba-3124bca05735`
- 파일: `prop-postoffice-02.png`, sha256 `f6d5a9f314bfb8d76bc2e332de2a0a3f2f1621b672295e8df53da30b8547f993`
- 상태: 저장소 밖 보관, manifest 미등록

### 결과

| 항목                       | 판정                                                                            |
| -------------------------- | ------------------------------------------------------------------------------- |
| 팔레트 분리 (§5.2)         | **해결** — 크림 → 코랄 → 회백 석재 → 바이올렛 슬레이트 → 네이비의 5단 명도 위계 |
| 받침 단 (§4.2 `2 : 5 : 3`) | **해결** — 석재 좌대가 벽보다 넓게 튀어나와 3단 위계가 명확                     |
| 그림자 색상 회전           | **해결** — 8 ~ 15° 명시로 지붕이 한 색으로 읽힌다                               |
| 읽히는 글자                | 없음 — 규칙 6 · 9 유지                                                          |
| L3 근접 디테일             | 충족 — 기와 열, 벽 하단 패널, 좌대 돌 리듬, 홈통·배수관, 종탑 기둥 간격         |
| 디오라마 받침 (§4.3)       | 충족 — 액센트가 한쪽에만                                                        |
| 재질 분화                  | 충족                                                                            |
| **L2 접시 안테나**         | **소실** — p1에 있던 신호탑 접시가 사라지고 종만 남았다                         |
| **건축 양식 특정**         | **위반** — 하프팀버 프레임과 십자 창살로 유럽 전통 건축·예배당처럼 읽힌다       |

### 양식 특정 — 프롬프트가 원인

지시서 §8은 "실존 국가·시대·건축 양식을 특정하는 표식, 문자, 문양을 넣지 않는다"고 정한다. p2의 벽에 들어간 크림색 목조 격자는 유럽 전통 반목조 양식을 곧바로 연상시킨다. 여기에 종탑의 종과 박공의 십자 창살이 겹치면서 건물이 우체국이 아니라 작은 예배당처럼 읽힌다.

원인은 L3 지시 문장이다.

> the lower third of the walls is divided into regular panels by a shallow horizontal band

"regular panels"가 수직 목조 프레임으로 해석됐다. L3는 **얕은 리듬**이어야 하는데 구조재가 되어 버렸다.

다음 프롬프트에서 고칠 것.

- 벽 분할은 **수평 띠 하나**로만 지정하고 수직 프레임을 명시적으로 배제한다
- 박공 창은 십자 창살 대신 **세로 창살 하나**로 지정한다
- 종탑에 종과 접시를 **함께** 명시한다. p2에서는 종만 언급해 접시가 밀려났다

### 프롬프트

p1에서 바뀐 부분만 옮긴다. 나머지 문단은 p1과 같다.

```text
PROPORTION - three stacked masses in a clear 2 : 5 : 3 rhythm of height. At the bottom, a
broad pale stone footing that juts out noticeably wider than the walls on every side, thick
and sturdy, about a fifth of the total height. In the middle, the tallest mass: the wall
body, set back from the footing. On top, a small open belfry, narrower again, about a third
of the total height. Each mass is clearly narrower than the one below it.

COLOUR - four clearly separated values, each part a different colour, never variations of
one hue:
- Walls: warm coral plaster (#FF8E7D), a light mid value.
- Roof: deep desaturated violet-slate (#6E5E8C), roughly thirty percent darker in value
  than the walls, laid in clean overlapping tile courses.
- Trim, window frames, the belfry posts and the awning stripes: near-white cream
  (#FFFEF8), the brightest value in the piece.
- Footing and plinth: pale grey stone (#9AA9A0), between the walls and the roof in value.
- One small dark navy accent (#31425B): the rounded drop box beside the door.
Adjacent surfaces always differ in value by at least a noticeable step. No two large
surfaces share the same lightness.

[재질] Shadowed planes shift only eight to fifteen degrees toward blue-violet - a subtle
warm-to-cool drift, not a colour change, so each surface still reads as one single colour
across its whole area.

Avoid: ... a monochrome or single-hue colour scheme, roof and walls sharing the same
lightness, ...
```

### 확인된 것

**부위별로 다른 팔레트 토큰을 배정하고 명도 관계를 문장으로 서술하면 한 번에 해결된다.** p1의 `deeper coral` 같은 상대 표현은 같은 색 계열 안에 머물게 만든다. 규칙 10이 검증됐다.

지붕의 `#6E5E8C`는 **제안 토큰**이다. 기존 Slate Ink `#31425B`는 [Art + UX Bible](../art/art-ux-bible.md) §7에서 "넓은 3D 표면 주색으로 사용하지 않는다"로 제한되어 지붕에 쓸 수 없다. Pale Violet `#BBA7F8`은 코랄 벽과 명도가 너무 가깝다. 그래서 Pale Violet을 어둡게 내린 값을 새로 제안했다. 승인 전까지는 시작값이다.

---

## p3 — 양식 제거

p2의 수정 3건 중 2건이 해결됐다. 남은 1건은 세 번째 시도에서도 뚫리지 않았다.

- job id: `0947896e-8420-4c80-8611-7217eb57c847`
- 파일: `prop-postoffice-03.png`, sha256 `cd1c5600328eaeb3b7e390bc2171e3aa4a3b21297985e443f388455ba58a09ad`
- 상태: 저장소 밖 보관, manifest 미등록

### 결과

| 항목                    | 판정                                                                |
| ----------------------- | ------------------------------------------------------------------- |
| 하프팀버 제거           | **해결** — 벽이 매끈한 회벽 한 장. 수직 프레임 없음, 수평 띠 하나만 |
| L2 접시 안테나 복귀     | **해결** — 종과 접시가 모두 종탑에 있다                             |
| 팔레트 5단 명도         | 유지                                                                |
| 받침 단 `2 : 5 : 3`     | 유지                                                                |
| 그림자 색상 회전        | 유지 — 지붕이 한 색으로 읽힌다                                      |
| 읽히는 글자             | 없음                                                                |
| L3 근접 디테일          | 유지 — 기와 열, 좌대 돌 리듬, 홈통·배수관, 차양 스캘럽 균등         |
| 디오라마 받침           | 유지 — 액센트 비대칭                                                |
| **박공 창의 십자 창살** | **미해결** — 세 번째 시도에서도 십자 그대로                         |

### 십자 창살 — 지시로 뚫리지 않는다

`SINGLE VERTICAL BAR` 를 대문자로 강조하고 `one upright bar only, no horizontal bar, never a cross shape` 로 부연했으며 `Avoid` 에 `cross-shaped window bars` 까지 넣었다. 세 겹으로 막았는데도 결과는 십자다.

두 가지가 겹친 것으로 보인다.

1. **아치 창 + 창살**이라는 조합의 학습 분포에서 십자가 압도적이다. 단일 수직 바로 밀어내기 어렵다.
2. `never a cross shape` 라는 부정 언급이 오히려 십자 개념을 활성화했을 수 있다. 규칙 1과 같은 구조다.

**형태를 바꿔 피하는 것이 확실하다.** 창살의 배치를 지시하지 말고 창살을 없애거나 창의 형태 자체를 바꾼다.

- 창살 없는 단일 유리면으로 지정한다, 또는
- 아치 창 대신 **원형 창**으로 바꾼다. 이 월드의 학교 정면에 이미 원형 창이 있으므로 형태 언어가 일관된다

원형 창을 권한다. 십자를 피하면서 §3.8 L2의 원형 창 모티프와도 맞물린다.

### 프롬프트

p2에서 바뀐 부분만 옮긴다.

```text
WALL SURFACE - the walls are smooth unbroken plaster. Their only division is a single
shallow horizontal band running low around the building, like a slight change of plane near
the base. There is no vertical framing of any kind: no timber posts, no exposed beams, no
criss-cross panelling, no grid of contrasting strips across the walls. The plaster is one
continuous surface from the band up to the eaves.

[종탑] On the roof ridge stands a small open belfry: four slim posts under a tiny roof,
with a small bell hanging inside it AND a small round dish mounted on the outside of one
post - both the bell and the dish are present.

Avoid: half-timbered walls, exposed timber framing, contrasting strips or panels across the
plaster, cross-shaped window bars, ...
```

### 확인된 것

**규칙 12와 13이 검증됐다.** L3를 "얕은 리듬"으로 한정하니 건축 양식 유입이 사라졌고, 유지하고 싶은 요소(접시)를 다시 쓰니 돌아왔다.

### 프롭 트랙 종료

2026-08-23 소유자가 p3 단계에서 프롭 트랙을 마치고 다음 단계로 이동했다. **p3를 프롭 품질 기준으로 삼는다.**

합의된 것은 근접 거리에서의 **재질 분화, 표면에 그린 명암, 디오라마 받침 규칙, 5단 명도 위계, L3 리듬의 밀도**다. 이 다섯 가지가 등급 H · S 에셋의 판정 기준이 된다.

미해결로 남긴 것은 박공 창의 십자 창살 하나다. 개별 에셋 제작 단계에서 창을 원형으로 바꾸거나 창살을 제거해 해결한다. 생성 이미지의 한계이지 사양의 문제가 아니다.

---

## 프롬프트 작성 규칙

[월드 컨셉 프롬프트 기록](./world-concept-prompts.md)의 규칙 1 ~ 9가 그대로 적용된다. 프롭 생성에서 추가로 확인된 것은 아래와 같다.

10. **부위별 색은 서로 다른 팔레트 토큰으로 배정한다.** 같은 색 계열 안에서 `deeper` · `lighter`로만 구분하면 단조로워진다. 명도 차를 수치로 함께 지정한다.
11. **규칙 6 · 9는 프롭에서도 유효하다.** 간판을 언급하지 않고 건물을 이름으로 부르지 않으면 글자가 들어가지 않는다. p1에서 처음 검증됐다.
12. **L3는 "얕은 리듬"임을 명시한다.** `divided into regular panels`처럼 분할을 말하면 구조재로 해석되어 특정 건축 양식이 유입된다(p2). 수평 띠 하나로 한정하고 수직 프레임을 명시적으로 배제한다.
13. **유지하고 싶은 요소는 매번 다시 쓴다.** p2에서 종탑에 종만 언급했더니 p1에 있던 접시가 사라졌다. 이전 버전에서 성공한 요소도 프롬프트에서 빠지면 사라진다.
14. **강한 학습 분포는 지시로 뚫리지 않는다. 형태를 바꿔 피한다.** p3에서 박공 아치 창의 십자 창살을 대문자 강조 · 부연 · `Avoid` 세 겹으로 막았지만 실패했다. 아치 창과 십자 창살의 결합이 너무 강하다. 세부를 지시해 교정하려 들지 말고, 창살을 없애거나 창을 원형으로 바꾸는 식으로 **문제가 생기는 형태 자체를 치운다.**
