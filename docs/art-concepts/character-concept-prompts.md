# 캐릭터 컨셉 이미지 — 생성 프롬프트 기록

> 기준일: 2026-08-23
> 대상: C-03 승계에 따른 **사람 형태 산책 아바타**
> 근거 문서: [3D 에셋 컨셉 지시서](../art/asset-concept-brief.md) §7, [캐릭터 제작 기록](../art/character-moa.md)
> 짝 문서: [월드 컨셉](./world-concept-prompts.md) · [프롭 컨셉](./prop-concept-prompts.md)

지시서 §7은 비율·얼굴·의상·색·리그·예산까지 상세히 정해 두었으나 한 번도 시각화된 적이 없다. 이 문서는 그 사양이 실제로 의도한 인상을 만드는지 확인한 기록이다.

## 생성 조건 (공통)

| 항목        | 값                                       |
| ----------- | ---------------------------------------- |
| 도구        | higgsfield MCP `generate_image`          |
| 요청 모델   | `nano_banana_pro` / 실행 `nano_banana_2` |
| 종횡비      | 1:1 (2048 × 2048)                        |
| 입력 이미지 | **0개** — `inputAssetIds: []`            |

프롭 컨셉과 같은 디오라마 받침 위에 세워 두 자산군의 품질과 스케일을 나란히 비교할 수 있게 했다.

---

## c1 — 첫 시각화

- job id: `5c2f3b30-3c31-429e-9f6a-f69f1852e437`
- 파일: `char-moa-01.png`, sha256 `81c20d128605c23cacc6c1177450462baa09beebc7ece7f754c5b22a131fc7c0`
- 파일: [`char-moa-01.png`](./char-moa-01.png), manifest id `concept-character-moa-c1`
- **상태: 2026-08-23 소유자가 비율을 승인. §7.2가 이 이미지 기준으로 개정됐다.**

### 결과

| 항목                 | 판정                                                                                |
| -------------------- | ----------------------------------------------------------------------------------- |
| 팔레트 (§7.5)        | **정확** — 크림 셔츠 · 바이올렛 멜빵바지 · 버터 캡과 가방 · 네이비 부츠 · 코랄 단추 |
| 명도 차 55% 이상     | **충족** — 부츠와 셔츠가 확실히 분리되어 실루엣이 읽힌다                            |
| 큰 발 (§7.2)         | 충족 — 안정감 있게 지면에 붙는다                                                    |
| 미튼 손              | 충족 — 엄지 분리, 나머지 한 덩어리                                                  |
| 목 거의 없음         | 충족                                                                                |
| 표정 (§7.3)          | 충족 — 차분하고 중립적. 눈썹이 분리된 굵은 캡슐                                     |
| 뺨 코랄 원           | 충족                                                                                |
| 금지 항목 (§7.4)     | **전부 없음** — 망토 · 갑옷 · 무기 · 동물 귀 · 꼬리 없음                            |
| 포즈 (§7.1)          | 충족 — 한 손은 가방끈, 한 손은 늘어뜨림. 영웅적이지 않다                            |
| 디오라마 받침        | 충족 — 액센트 비대칭                                                                |
| 글자 · 외곽선        | 없음                                                                                |
| **등신 비율 (§7.2)** | **미달** — 4.2등신 요구, 실제 약 3.5등신. 머리가 크고 다리가 짧다                   |
| 성별 중립성 (§7.1)   | 약함 — 짧은 머리와 각진 눈썹으로 한쪽으로 기운다                                    |
| 코                   | 경계 — "없음 또는 아주 작은 점"보다 조금 크다                                       |
| 머리카락 노출        | 경계 — 캡 아래로 예상보다 많이 나온다                                               |

### 소유자 승인 — 사양을 결과에 맞춘다

2026-08-23 소유자가 **이 비율을 그대로 채택**했다. 4.2등신이라는 시작값보다 실제로 만들어 본 3.3등신이 이 세계의 동행자에 더 맞는다고 판단했다.

따라 [지시서 §7.2](../art/asset-concept-brief.md)의 수치를 이 이미지의 실측값으로 개정했다.

| 항목      | 개정 전      | 개정 후                |
| --------- | ------------ | ---------------------- |
| 등신      | 4.2          | **3.3**                |
| 머리 지름 | 신장의 24%   | **신장의 30%**         |
| 어깨 폭   | 머리의 1.6배 | **머리의 1.4배**       |
| 다리 길이 | 신장의 42%   | 신장의 41% (거의 유지) |
| 발 길이   | 머리의 55%   | **머리의 60%**         |

실측해 보니 바뀐 것은 사실상 **머리 크기 하나**다. 다리 비율은 42% → 41%로 거의 그대로였고, 등신이 줄어든 원인은 머리가 커진 것이다. 신장 1.6 m는 유지되므로 §3.1의 타일 치수와 건물 높이는 전부 유효하다.

### 참고 — 등신 비율은 숫자로 지시되지 않았다

`about four and a fifth heads tall`, `head diameter roughly a quarter of the total height`, `legs a little under half the total height` 를 모두 썼지만 결과는 약 3.5등신이다. 월드 이미지의 랜드마크 배율이 여섯 번 실패한 것과 같은 구조다 — **모델은 비율 숫자를 학습 분포에 밀린다.**

규칙 4의 해법을 캐릭터에 적용한다. 숫자 대신 **부위 간 관계**로 서술한다.

> The legs alone are as long as the head and torso stacked together. The head is clearly smaller than the torso.

등신 비율은 사소한 취향이 아니다. §7.7의 스케일 검증이 여기 걸려 있다. 8 m 타일 위에서 신장 1.6 m로 읽혀야 하고, 세계 시선에서 점이 아니라 사람으로 보여야 한다. 3.5등신은 유아 쪽으로 치우쳐 아카데미 입학생이라는 설정과 어긋난다.

### 성별 중립성

§7.1은 "성별을 특정하지 않는 기본형으로 설계하고 변형은 §7.9의 파라미터로 제공한다"고 정한다. c1은 중립이라기엔 한쪽으로 기운다. 다음 프롬프트에서 명시한다.

> Androgynous - not clearly a boy or a girl. Soft rounded jaw, no strong brow ridge, hair length that reads either way.

### 프롬프트

```text
A single stylized 3D game character render: one small friendly figure standing alone on a
low round display base, filling the frame. Three-quarter view, camera at about the figure's
chest height. Plain soft cream backdrop, nothing else in the scene. Fully matte, no gloss,
no metal, no reflections, no outlines, no line art. Sharp focus throughout.

PROPORTION - the figure is about four and a fifth heads tall. The head is a large smooth
sphere, its diameter roughly a quarter of the total height. Shoulders are about one and a
half head-widths across. Legs are short, a little under half the total height. There is
almost no neck. The feet are noticeably large and rounded, each about half a head long.
Hands are simple mittens: a separate thumb and the remaining fingers as one soft rounded
mass. Arms and legs are smooth capsules with generous chamfers.

FACE - simple and calm. Two large vertical oval eyes, each about a fifth of the head's
width, set a little more than one eye-width apart. Solid dark colour with no whites, each
carrying a single small round highlight. Thick soft capsule eyebrows clearly separated
above them. No nose at all, or at most a tiny soft dot. The mouth is one small simple
curve. Two faint pale coral circles on the cheeks. The expression is relaxed and neutral.

CLOTHING:
- A loose shirt with the sleeves rolled up, near-white cream (#FFFEF8), the brightest value.
- Work trousers with shoulder straps over the shirt, soft pale violet (#BBA7F8).
- Thick rounded boots covering the ankles, dark navy (#31425B), the darkest value.
- A soft cap with a short brim, butter yellow (#FFD875), brim no wider than half the head.
- A square satchel on a shoulder strap, same butter yellow, about a third of the torso's
  height, one simple flap and buckle.
- A few tiny warm coral details (#FF8E7D) on buttons and strap ends.
Skin is a warm medium tone. Hair is a soft muted brown, short and simple, just visible
under the cap.

POSE - standing calmly and squarely, weight evenly on both feet, one hand resting on the
satchel strap, the other relaxed at the side. Chin slightly up, looking gently toward the
viewer. Grounded and at ease, not heroic, not posing, not in motion.

MATERIAL - smooth matte surfaces with soft painted shading: the lower fifth of each cloth
panel noticeably darker, the top eighth lighter. Shadowed planes drift only eight to
fifteen degrees toward blue-violet while keeping their saturation. Fabric folds are few,
large and soft.

THE BASE is a low round disc, diameter about one and a half times the figure's shoulder
width, thickness about a tenth of that diameter. Top is grass (#8FCB7A), side is brown soil
over grey rock. Two grass tufts, one pebble and a couple of broad leaves on one side only.

LIGHT - warm key from the upper left, soft short shadow across the base, no pure black, a
faint amber rim along the top of the head, shoulders and cap.

Avoid: any letters, numbers, symbols or writing, a cape, armour, epaulettes, a sword, a
staff, a wand, any weapon, animal ears, a tail, wings, oversized eyes filling the face, an
exaggerated toddler body, a heroic or dynamic action pose, depth of field, blur, 2D line
art, contour lines, cel shading, flat vector illustration, flat uniform lighting, gloss,
chrome, neon, photorealistic skin, dark or gritty mood.
```

### c2에서 고칠 것

비율은 승인됐으므로 제외한다. 남은 것은 둘이다.

1. 성별 중립성을 명시한다
2. 코를 없애거나 점으로 한정하고, 캡 아래 머리 노출을 줄인다

다음 프롬프트에서는 §7.2의 개정된 수치를 그대로 쓰되, 규칙 15에 따라 숫자와 함께 부위 간 관계도 병기해 c1의 비율이 재현되게 한다.

## 프롬프트 작성 규칙

[월드 컨셉 프롬프트 기록](./world-concept-prompts.md)의 규칙 1 ~ 9와 [프롭 컨셉](./prop-concept-prompts.md)의 규칙 10 ~ 14가 그대로 적용된다. 캐릭터에서 추가로 확인된 것은 아래와 같다.

15. **등신 비율도 숫자로 지시되지 않는다.** 규칙 4가 캐릭터에도 적용된다. `N heads tall`이나 `a quarter of the total height` 대신 **부위 간 관계**로 서술한다 — "다리만으로 머리와 몸통을 합친 길이".
