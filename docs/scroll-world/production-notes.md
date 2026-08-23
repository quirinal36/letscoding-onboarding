# 렛츠코딩 Scroll World 제작·검증 기록

작성일: 2026-08-24 (Asia/Seoul)

## 제작 기준

- 원본 스토리·카피·장면 설계: `docs/story.md`
- 워크플로: `$scroll-world:scroll-world`
- 스틸: OpenAI built-in image generation, service-selected model
- 영상: Higgsfield Seedance 2.5, `video_extension`, 16:9, 5초, 무음
- 최종 소스: 1920×1080 HEVC 10-bit, 24fps
- 웹 배포본: 1920×1080 H.264 High / yuv420p / 24fps / GOP 8 / CRF 20 / faststart
- 모바일: 승인된 네이티브 9:16 자산이 없으므로 영상을 내려받지 않고 16:9 포스터·HTML 카피를 사용한다.

## 스틸 생성 입력

모든 장면은 `docs/story.md` 3장의 공통 스타일 프리앰블을 동일하게 사용하고,
5장의 장면별 `subject`, `premium_props`, `start_frame`, `moa_action`,
`focal_point`, `end_frame`, `transition_direction`을 이어 붙여 생성했다.

공통 이미지 레퍼런스:

- `docs/art-concepts/char-moa-reimagined-v1.png`: 얼굴·의상·재질 기준
- `docs/art-concepts/char-moa-reimagined-turnaround-v1.png`: 4등신·가방·왼손목 컴퍼스 기준
- `docs/art-concepts/char-moa-reimagined-actions-v1.png`: 한 장면 한 행동 기준
- `docs/art-concepts/world-map-moa-v3.png`: 여섯 섬의 상대 위치·이동 방향 기준

Scene 1 승인본을 Scene 2–6의 스타일 앵커로 추가 사용했다. 생성 영상에는 읽을 수 있는
텍스트, 로고, 실제 학생 작품 또는 학생 신원을 넣지 않았다.

### 스틸 검수

| 장면           | 최종 판정 | 핵심 연속성                                |
| -------------- | --------- | ------------------------------------------ |
| 01 아이디어 섬 | 통과      | 오른쪽 위 제작 공방과 연결 디딤돌          |
| 02 제작 공방   | 통과      | 왼쪽 위 황동 링 공개 관측소                |
| 03 공개 관측소 | 통과      | 정면 위 수로·전시대 작품 정원              |
| 04 작품 정원   | 통과      | 오른쪽 성장 기록관과 빛의 길               |
| 05 성장 기록관 | 통과      | 성장 궤도에서 라운지 성으로 연결           |
| 06 라운지      | 통과      | 전경 성 1개, 배경의 이전 섬 5개, 추상 포털 |

전 장면에서 모아의 얼굴, 라벤더 코트, 노란 스카프, 겨자색 가방, 왼손목 컴퍼스,
단일 행동, 상단 여백, 조명·팔레트·렌즈감을 육안 검수했다.

## Seedance 2.5 자격 시험과 구조 결정

Seedance 2.5는 이 계정의 현재 serving stack에서 직접 시작 이미지와 종료 이미지를
동시에 고정하는 Architecture B 신뢰도를 충족하지 못했다. 따라서 크레딧을 더 쓰기
전에 연결형 본편 제작을 중단했다.

| 시험                          | Job                                    | 비용 |    PSNR / SSIM | 판정                        |
| ----------------------------- | -------------------------------------- | ---: | -------------: | --------------------------- |
| 직접 시작 이미지, 480p        | `803baa35-d1c0-4658-9b7b-c9d0613b3436` | 12.5 | 12.485 / 0.363 | 시작 구도 재생성, 실패      |
| 2초 정지 seed → extension     | `7b89318d-8ecb-409e-8c87-15df411e8b1a` | 12.5 | 30.428 / 0.924 | 경계 통과                   |
| 연속 체인 leg 2               | `237c4662-bd7b-4a26-a9ab-24279d1f266e` | 12.5 | 32.689 / 0.945 | 경계·도착 통과              |
| 연속 체인 leg 3 + 이미지 참조 | `df678fe5-d6d8-4fee-b327-366d0e951854` | 12.5 | 10.679 / 0.308 | 새 구도 생성, 실패          |
| 연속 체인 leg 3 재시도        | `807b5ad9-b968-46a7-afbe-f187b8abfaf1` | 12.5 | 21.520 / 0.652 | 경계는 근접, 모아 행동 소실 |

최종 구조는 각 승인 스틸에서 독립적으로 시작하는 장면 6개와 의도적인
`0.22vh` 양방향 챕터 디졸브다. 이는 완전한 무컷 카메라 플라이트가 아니다.
독립 장면 방식은 한 장면의 실패가 다른 장면을 오염시키지 않고, 실패한 장면만
재생성할 수 있어 제한된 크레딧 조건에서 가장 안전한 품질 선택이었다.

## 480p 프리비즈

Scene 1은 자격 시험 통과본을 재사용했다. Scene 2, 4, 5, 6은 첫 시도 통과,
Scene 3은 첫 시도의 시작 프레임 변화(16.231 / 0.335) 때문에 1회만 재생성했다.
재생성 Job `8e8121e0-304d-4f90-a265-7d9b4173cb1c`은 30.582 / 0.931로 통과했다.

## 최종 영상 프롬프트와 Job

공통 생성 파라미터: Seedance 2.5 / `video_extension` / forward / 1080p /
5초 / 16:9 / audio off / standard bitrate.

### 01 — `dc0d952b-8e0d-47ee-b1e7-fd4a610fa97b`

> Extend the supplied still clip as one continuous gentle camera move with no cut. Preserve the exact first frame, Moa identity, lavender coat, yellow scarf, mustard satchel, compass wrist, island geometry, warm upper-left morning light and premium soft matte clay materials. Push forward and descend very slowly toward Moa and the glowing idea seed with subtle cloud and grass parallax. Moa performs one simple action: she gently lifts the glowing idea seed in both hands. End on a stable readable view with the Creator Atelier still visible at upper right. No travel to another island, no running, no new character, no costume change, no text, no captions, no logo, no camera shake.

### 02 — `9b93aee0-da0b-410c-b035-db92178e73a3`

> Extend the supplied still clip as one continuous gentle camera move with no cut. Preserve the exact first frame, Moa identity, lavender coat, yellow scarf, mustard satchel, compass wrist, workshop geometry, warm upper-left morning light and premium soft matte clay materials. Track slowly and laterally beside the refined wood workbench with subtle foreground parallax. Moa performs one simple action: the glowing idea seed on the bench becomes one small living miniature artwork, and she watches it begin to move. End on a stable readable view of Moa and the finished artwork. No travel to another island, no running, no new character, no costume change, no readable UI, no text, no captions, no logo, no camera shake.

### 03 — `9a05d441-29e1-46be-91f6-6645e59ec454`

> Extend the supplied still clip forward with no cut. The first generated frame must keep the identical composition, subject positions, scale, colors, lighting, and background geometry of the supplied video. Hold still for the first half second, then make only a very slow restrained half-orbit around the brass observatory rings. Moa stays beside the glass pedestal and raises the one glowing cube slightly; the cube emits one clean light line toward the gallery garden. Keep Moa's face, short wavy brown hair, lavender coat, yellow scarf, mustard satchel, dark navy leggings, blue boots, and left-wrist compass unchanged. End on a stable readable composition. No zoom, no reframing, no extra character, no costume change, no extra buildings, no text, no caption, no logo, no UI, no camera shake.

### 04 — `b7297cf3-e1a0-4b6a-977f-91dda4719782`

> Extend the supplied still clip as one continuous gentle camera move with no cut. Preserve the exact first frame, Moa identity, clothing, gallery garden geometry, warm upper-left morning light and premium soft matte clay materials. Glide low and slowly between the stone display plinths with subtle reflections and parallax, keeping Moa in the central safe area. Moa performs one simple action: she pauses at the central abstract miniature world and leans in slightly as its luminous core brightens. End on a stable readable view of Moa and the discovered artwork. No actual student artwork, no travel to another island, no running, no new character, no costume change, no text, no captions, no logos, no camera shake.

### 05 — `b6104b2d-9ef5-4222-af4d-03722d57cf52`

> Extend the supplied still clip as one continuous gentle camera move with no cut. Preserve the exact first frame, Moa identity, clothing, archive geometry, warm upper-left morning light and premium soft matte clay materials. Crane upward very slowly through the floating luminous archive fragments while keeping Moa visible. Moa performs one simple action: she places the newest light fragment at the end of the golden growth orbit, causing the orbit to connect and glow in sequence. End on a stable readable view of Moa and the complete trajectory toward the Lounge. No travel to another island, no running, no new character, no costume change, no text, no captions, no logo, no camera shake.

### 06 — `6a053264-8763-496c-a700-751bfdb3be41`

> Extend the supplied still clip as one continuous gentle camera move with no cut. Preserve the exact first frame, Moa identity, clothing, the single foreground Lounge castle, all five distinct background islands, warm upper-left morning light and premium soft matte clay materials. Glide slowly forward and slightly upward along the stone steps, then settle almost still before the open arched doorway. Moa performs one simple welcoming action: she presents the abstract luminous portals with one open hand. End with calm negative space around the doorway for the webpage call to action. No second castle, no real student work, no readable UI, no new character, no costume change, no text, no captions, no logo, no camera shake.

## 최종 경계·내용 검수

| 장면 |   PSNR |  SSIM | 내용 판정                                            |
| ---- | -----: | ----: | ---------------------------------------------------- |
| 01   | 25.807 | 0.794 | 씨앗을 들어 올리고 공방 방향 유지, 통과              |
| 02   | 24.127 | 0.741 | 작업대 작품이 살아나고 관측소 유지, 통과             |
| 03   | 36.288 | 0.969 | 큐브와 빛의 궤도, 정원 방향 유지, 통과               |
| 04   | 25.745 | 0.793 | 추상 작품의 핵심을 발견, 실제 학생 작품 없음, 통과   |
| 05   | 35.020 | 0.965 | 성장 궤도가 라운지 방향으로 연결, 통과               |
| 06   | 27.165 | 0.835 | 성 1개, 배경 섬 5개, 모아 환영 동작과 CTA 여백, 통과 |

## 크레딧 원장

- 시작: 1005.72998046875
- 자격 시험·프리비즈·Scene 3 재시도: 137.5
- 최종 1080p 6개 × 45: 270
- 총 사용: 407.5
- 종료: 598.22998046875

실패한 저해상도 시험 이후에는 연속 체인을 더 생성하지 않았고, 최종 1080p는
Scene 1 한 편을 먼저 통과시킨 뒤 나머지 다섯 편만 병렬 생성했다.
