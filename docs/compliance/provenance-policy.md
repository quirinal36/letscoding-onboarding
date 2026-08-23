# 코드·에셋·AI 생성물 출처 대장과 감사 정책

> 버전: 1.0  
> 시행일: 2026-08-23  
> Canonical 대장: [assets/manifest.json](../../assets/manifest.json)  
> 스키마: [provenance-manifest.schema.json](./provenance-manifest.schema.json)  
> 비정본 예시: [provenance-manifest.example.json](./provenance-manifest.example.json)  
> 상위 규칙: [독립 개발 헌장](./independent-development-charter.md)

## 1. 목적

저장소와 출시물에 들어가는 코드·에셋·AI 생성물에 대해 누가, 어디에서, 언제, 어떤 조건으로 만들거나 취득했고 어떤 파일로 수정했는지를 재현 가능하게 만든다. 출처 불명 자료를 임시 허용하는 제도가 아니라 **등록·검토되지 않은 자료를 merge와 출시 전에 차단하는 제도**다.

manifest와 자동 검사는 권리 판단을 대신하지 않는다. 비표준 조건, 계약, 상표, 개인정보 또는 불명확한 권리는 별도 검토가 필요하다.

## 2. 추적 범위

### 반드시 개별 manifest 항목이 필요한 것

- PNG, JPEG, WebP, GIF, SVG 등 이미지와 아이콘
- WOFF/WOFF2/TTF/OTF 등 폰트
- HDR/EXR과 환경 이미지, texture와 material source
- GLB/GLTF/FBX/OBJ/BLEND 등 모델·리그·애니메이션과 편집 원본
- WAV/MP3/OGG/FLAC/MIDI, DAW 프로젝트, stems, 효과음과 sample
- binary fixture, archive, dataset와 실행 파일
- 생성형 AI가 만든 코드·문서·이미지·모델·음원 중 저장소 또는 출시물에 남는 산출물
- vendored/copied/generated code, shader, dataset 또는 외부 snippet
- 프로젝트 기본 라이선스와 다른 조건을 가진 모든 파일

### Git과 PR을 1차 출처 대장으로 쓰는 것

프로젝트 참여자가 빈 파일에서 직접 작성한 일반 source code와 Markdown은 Git author, 최초 commit, PR의 허용 자료·독자 결정 기록을 1차 provenance로 사용한다. 다음 중 하나면 텍스트 파일도 개별 manifest에 등록한다.

- 외부 또는 AI 생성 내용이 실질적으로 포함됨
- 자동 생성되어 generator와 입력을 추적해야 함
- 별도 라이선스·저작자·귀속 조건이 있음
- vendored source 또는 수정된 제3자 코드임

package manager dependency는 `package.json`·lockfile·registry metadata·license scan 결과를 대장으로 사용하며, 직접 vendoring하거나 patch 파일을 저장하면 manifest에도 등록한다.

## 3. 필수 필드

스키마 version 1의 모든 항목은 `id`부터 `evidence`까지의 기준 필드를 빠짐없이 가진다. 자체 제작 production 자산은 `sourceFiles`·`firstCommit`, production 배포물은 `releaseScope`·`licenseReview`, 신규 AI 산출물은 `aiGeneration`을 추가한다.

| 필드                            | 의미                                                                  |
| ------------------------------- | --------------------------------------------------------------------- |
| `id`                            | 변경되지 않는 kebab-case 식별자. 예: `concept-pastel-toy-kit`         |
| `path`                          | 저장소 루트 기준 파일 경로. 절대 경로와 `..` 금지                     |
| `type`, `mediaType`             | 자산 종류와 선택적인 MIME type                                        |
| `creator`                       | 제작자 또는 책임 팀과 제작 방식                                       |
| `source`                        | 내부 원본, 위탁, 외부 URL, package registry 또는 AI 세션 위치         |
| `acquiredAt`                    | 처음 생성·취득한 날짜                                                 |
| `license`                       | SPDX expression, `LicenseRef-*` 또는 적용 조건을 식별하는 명확한 문구 |
| `modified`, `modificationNotes` | 수정 여부와 수정한 경우의 설명                                        |
| `sha256`                        | 저장된 파일 bytes의 SHA-256                                           |
| `evidence`                      | prompt, 계약, 원문 라이선스, 제작 기록 또는 결정 문서의 저장소 경로   |
| `sourceFiles`, `firstCommit`    | 자체 제작물의 편집 원본과 최초 full commit SHA                        |
| `releaseScope`, `licenseReview` | 문서·시험·개발·프로덕션 승인 범위와 검토 기록                         |
| `aiGeneration`                  | provider, tool/model, 생성일, prompt, 입력 자산과 입력 진술           |

`unknown`, 빈 URL, 삭제되는 채팅 링크나 검색 결과 페이지만으로 필드를 채우지 않는다. 원본 URL이 변할 수 있으면 확인한 라이선스·계약 증거의 불변 사본 또는 hash가 있는 내부 증빙을 함께 둔다. 증빙 사본을 저장할 권리가 없다면 접근일, 문서 제목·버전과 검토 기록을 남긴다.

## 4. 자체 제작물

### 코드와 문서

- 최초 작성 PR에 요구사항, 허용 자료와 새로 내린 결정을 적는다.
- Git commit을 제작 이력으로 보존한다. squash merge를 쓰면 merge commit이 최초 commit이다.
- AI가 실질적인 초안을 만들었다면 “자체 작성”으로 숨기지 않고 AI 생성 조건을 PR과 필요한 manifest에 기록한다.

### 모델·이미지·오디오

- export 파일과 함께 편집 가능한 원본 파일(`.blend`, layered source, DAW project 등)을 `sourceFiles`로 연결한다.
- 원본 파일을 저장소에 둘 수 없으면 접근 통제된 보관 위치, 파일명, hash와 담당자를 evidence로 기록한다.
- `firstCommit`은 파일이 처음 들어온 40자리 full commit SHA다.
- 최초 commit 전 같은 PR에서는 `PENDING_INITIAL_COMMIT`을 허용한다. 첫 commit 직후 값으로 교체해야 하며 release audit는 이 값을 거부한다.
- 자체 녹음에 사람 목소리, 위치 정보, 상표나 제3자 음악이 포함되지 않았는지 검토한다.

## 5. 외부 자산과 dependency

외부 자료를 다운로드하기 전에 다음을 검토한다.

1. 원저작자와 canonical location을 식별할 수 있는가?
2. 라이선스 전문 또는 계약 증빙이 있는가?
3. 수정, 소스·binary 배포, 상업적 사용, attribution과 notice 의무가 제품 범위와 맞는가?
4. 폰트 embedding, sample 재배포, 모델·HDRI의 별도 조건처럼 매체별 제한이 있는가?
5. 원본 프로젝트 또는 출처 불명 mirror에서 온 자료가 아닌가?
6. 동일 목적을 독립 제작 자산으로 달성하는 편이 더 안전하고 단순한가?

검토 결과가 `approved`가 아니면 저장소의 실제 사용 경로에 추가하지 않는다. 평가가 필요하면 저장소 밖 격리 작업 공간에서 확인하고 폐기한다.

dependency 변경은 lockfile diff와 직접/전이 dependency license scan을 함께 검토한다. `UNKNOWN`, `NOASSERTION`, license file 누락, source와 metadata 불일치 또는 금지 조건이 있으면 CI를 통과시키지 않고 개별 판단한다. allowlist는 법률 판단을 자동화하지 않으며 새 license expression은 검토자 승인을 받아 갱신한다.

## 6. AI 생성물

AI 생성물은 적어도 다음을 기록한다.

- provider, tool, 알 수 있는 경우 model/version과 생성일
- 최종 prompt 또는 재현 가능한 prompt 증빙 위치
- 입력 자산의 provenance ID 전체와 “입력 이미지 없음” 같은 명시적 입력 진술
- 원본 프로젝트 자료, 개인정보, 비밀정보와 권리 미확인 입력을 사용하지 않았다는 확인
- 원본 output hash와 후처리 여부·도구·수정 설명
- 적용되는 계정/서비스 조건의 검토 증빙과 승인 범위
- 사람 검토자의 독창성, 품질, 안전과 과도한 유사성 검토

AI 결과는 출처가 없는 제3자 요소를 포함할 가능성이 있으므로 도구 출력이라는 사실만으로 production 승인을 주지 않는다. 콘셉트 이미지를 runtime texture, logo 또는 마케팅 이미지로 재사용하면 별도 항목·범위 검토가 필요하다.

현재 M0의 세 후보는 입력·스타일 레퍼런스 이미지 없이 생성됐고, prompt가 [후보 생성 기록](../art-concepts/README.md)에 보관됐다. version 1 기준선 항목은 이 사실을 `creator`, `source`, `evidence`로 기록했으며 문서상 방향 비교 용도로만 승인했다. 2026-08-23 이후 추가되는 AI 산출물은 구조화된 `aiGeneration`도 필수로 기록한다.

## 7. 등록 절차

1. 경로를 정하기 전에 안정적인 kebab-case ID를 발급한다. 파일 교체 후에도 같은 저작물의 수정이면 ID를 유지하고 hash·수정 기록을 바꾼다.
2. 파일 종류, 제작자, 원본 위치, 취득일과 배포 범위를 기록한다.
3. 라이선스·계약·prompt·원본 작업 파일의 증빙을 저장하고 경로를 연결한다.
4. 저장될 정확한 bytes에서 SHA-256을 계산한다.
5. manifest를 같은 PR에서 갱신한다.
6. provenance 검토자가 파일, 원본, 조건과 범위를 확인하여 `approved` 또는 `rejected`로 기록한다.
7. 자동 검사와 PR checklist를 통과한 뒤 merge한다.
8. merge 후 `PENDING_INITIAL_COMMIT`을 full SHA로 교체한다.

파일 이름만 바뀌면 `path`와 hash(변한 경우)를 갱신한다. 내용이 다른 자산으로 교체되면 새 ID를 발급한다. 파생물은 독립 항목으로 등록하고 `basedOnAssetIds`로 원본을 연결한다.

## 8. CI 검사 계약

CI의 `provenance` gate는 일반 PR에서 다음을 모두 검사해야 한다.

1. canonical `assets/manifest.json`이 JSON Schema Draft 2020-12 스키마에 맞는다. docs의 example 파일을 실행 시 대장으로 읽지 않는다.
2. `id`와 `path`가 각각 중복되지 않는다.
3. 각 `path`, `evidence`와, 값이 있다면 `sourceFiles`·`licenseReview.evidence`·`aiGeneration.promptEvidence`가 존재한다.
4. 각 파일 bytes의 SHA-256이 manifest 값과 일치한다.
5. 추적 확장자의 모든 신규·변경 파일이 manifest에 등록돼 있다.
6. production 범위의 `licenseReview`가 `approved`이고 pending 또는 rejected 항목이 사용 경로에 없다.
7. 2026-08-23 이후 신규 AI output은 `aiGeneration`과 prompt/input 증빙을 가진다.
8. lockfile 변경 시 dependency license scan이 실행되고 unknown/unreviewed 결과가 0이다.
9. PR 본문의 독립 구현·출처 checklist가 작성됐다.

릴리스 모드에서는 추가로 다음을 차단한다.

- `PENDING_INITIAL_COMMIT`이 하나라도 있음
- `releaseScope`가 실제 번들·사이트 용도와 일치하지 않음
- build output에 manifest가 가리키지 않는 binary asset이 있음
- production asset의 원본 작업 파일 또는 제작 이력 누락
- 열린 `open`/`contained` 노출 사건과 미완료 독창성 검토

### 추적 확장자 기준선

```text
png jpg jpeg webp gif svg ico
woff woff2 ttf otf
hdr exr ktx ktx2
glb gltf fbx obj blend
wav mp3 ogg flac mid midi
zip tar gz 7z bin wasm
```

shader, generated code, dataset와 sample은 확장자만으로 구분하기 어려우므로 경로(`assets/`, `public/`, `vendor/`, `samples/`, shader source 폴더)와 PR diff 검사를 함께 사용한다. 확장자 목록에서 빼는 것은 허용 예외가 아니다.

### 검사 결과 형식

실패는 최소한 `규칙 ID`, manifest ID(있다면), 경로, 기대값, 실제값과 해결 방법을 출력한다. 예:

```text
PROV-HASH concept-pastel-toy-kit docs/art-concepts/02-pastel-toy-kit.png
expected 057198... got <actual>; intentional edit이면 hash와 modification notes를 함께 갱신하세요.
```

CI 구현은 M1-01의 품질 gate에 포함한다. 로컬과 CI가 같은 명령을 실행하고, 검사 script 자체의 정상·누락·중복·hash mismatch·pending release fixture를 테스트한다.

## 9. 감사 정책

### PR 감사

- 작성자: 모든 신규·변경 자산, 외부 코드와 dependency를 신고한다.
- provenance 검토자: 원본 위치, license evidence, 수정 관계와 승인 범위를 확인한다.
- 코드 검토자: 실제 import/번들 경로와 manifest 범위가 일치하는지 확인한다.
- 독립 구현 검토자: 원본 프로젝트의 코드·상수·데이터·셰이더·UI 문구·자산 유입 여부를 확인한다.

한 사람이 여러 역할을 맡을 수 있으나, 신규 production binary와 비표준 라이선스는 작성자 외 한 명의 검토가 반드시 필요하다.

### milestone 감사

M1~M5 종료 때 다음을 수행한다.

- manifest 경로와 실제 저장소 전체 재대조
- hash 전수 재계산
- 삭제된 파일, 고아 evidence와 미사용 production 자산 확인
- dependency와 license notice 재생성
- `PENDING_INITIAL_COMMIT`, pending/rejected review와 열려 있는 노출 사건 확인
- AI input/output 연결과 원본 작업 파일의 복구 시험

### Public Beta 감사

M5-08에서 독립 검토자가 clean checkout과 production build를 기준으로 전수 감사한다. 감사 report에는 commit SHA, build hash, 검사 도구 버전, 실패·조치, 잔여 위험과 승인자를 적는다. 미등록 binary 또는 미검토 dependency는 예외 없이 출시를 차단한다.

## 10. 불일치 대응

미등록·변조·출처 불명 항목을 발견하면 다음을 수행한다.

1. merge/release와 영향받은 배포를 중지한다.
2. 파일을 실제 사용 경로와 build에서 제거한다. 검토 목적으로 저장소 안에 남기지 않는다.
3. 이미 배포됐다면 영향을 받는 버전과 artifact를 식별하고 Maintainer에게 보고한다.
4. 원본 자료 노출 가능성이 있으면 [노출 기록](./source-exposure-log.md)을 추가한다.
5. 독립 제작 대체물 또는 적법하게 검토된 자료로 교체한다.
6. hash, manifest, license notice, tests와 감사 report를 갱신한 뒤 재검토한다.

출처 불명 임시 자산에 시간 제한 예외를 주지 않는다. 빈 placeholder geometry, CSS 색면 또는 명시적으로 자체 생성한 tone처럼 provenance가 분명한 대체물을 쓴다.

## 11. 현재 대장 상태

M0에서 존재하는 binary 3개를 등록했다.

| ID                            | 파일                         | 용도           | 상태                      |
| ----------------------------- | ---------------------------- | -------------- | ------------------------- |
| `concept-soft-commons`        | Soft Commons 후보 PNG        | 문서 비교      | 등록·hash 확인, 문서 범위 |
| `concept-pastel-toy-kit`      | Pastel Toy Kit 후보 PNG      | 선정 방향 증빙 | 등록·hash 확인, 문서 범위 |
| `concept-paper-garden-studio` | Paper Garden Studio 후보 PNG | 문서 비교      | 등록·hash 확인, 문서 범위 |

세 항목의 생성 prompt, 도구, 입력 없음 진술과 날짜는 연결된 evidence에 있다. 이 PNG들은 편집 가능한 원본이 별도로 없는 AI output이며 최종 생성 파일과 prompt 기록을 제작 원본으로 보존한다. production으로 승격하지 않으며, 용도를 바꾸려면 구조화된 AI·license 검토 필드와 `firstCommit`을 추가한다.

## 12. M0 추적성

이 정책, schema와 manifest는 [M0-04](https://github.com/quirinal36/letscoding-onboarding/issues/4)의 기준선이다.

- ID, 경로, 유형, 제작자, 원본 위치, 취득일, 라이선스, 수정, hash, 증빙: §3 및 schema
- 자체 제작 원본과 최초 commit: §4, `sourceFiles`·`firstCommit`
- font, icon, HDRI, texture, model, audio, sample, AI 범위: §2, §6
- 미등록 binary·미검토 dependency 출시 차단: §8~10
- 현재 신규 binary 등록과 license 범위 검토: §6, §11 및 manifest
