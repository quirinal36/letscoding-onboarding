## 변경 결과

<!-- 사용자가 얻게 되는 결과를 2~4문장으로 설명하세요. -->

- 관련 이슈: #
- milestone 항목:
- 주요 변경 경로:
- 비범위/후속 작업:

## 검증

<!-- 실행한 명령과 결과를 적으세요. 실행하지 못한 항목은 이유와 위험을 남기세요. -->

| 검사                  | 명령 또는 방법 | 결과 |
| --------------------- | -------------- | ---- |
| lint/format/typecheck |                |      |
| unit/integration/E2E  |                |      |
| production build      |                |      |
| provenance/license    |                |      |
| 수동 UX/접근성        |                |      |

## 독립 구현 확인 — 작성자 필수

[독립 개발 헌장](https://github.com/quirinal36/letscoding-onboarding/blob/main/docs/compliance/independent-development-charter.md)을 기준으로 확인합니다.

- [ ] 원본 프로젝트의 소스, 주석, 상수, 데이터 구조, 셰이더, geometry 식, 레벨 치수, 카메라·이동 수치 또는 UI 문구를 복사·번역·변형하지 않았다.
- [ ] 원본 캐릭터, 모델, 리그, 애니메이션, 음악, 효과음, 이미지, 로고, 폰트, 아이콘 또는 레퍼런스를 저장소·이슈·프롬프트·fixture에 반입하지 않았다.
- [ ] 참고한 공식 문서·일반 알고리즘 자료와 새로 내린 설계 결정을 아래에 기록했다. 참고가 없으면 `없음`이라고 썼다.
- [ ] 나의 원본 자료 노출 여부를 확인했고 관련 사건 ID 또는 `없음`을 아래에 기록했다.
- [ ] 헌장 1.0의 참여자 확인문에 동의하며 이 변경의 사람 검토 책임을 맡는다.

### 허용 자료와 독자 결정

| 자료 URL/문서 | 버전·확인일 | 얻은 일반 사실 | 새로 내린 결정 |
| ------------- | ----------- | -------------- | -------------- |
|               |             |                |                |

- 원본 자료 노출: 없음 / `EXP-YYYY-NNN`
- 노출 전 독립 증거 또는 재도출 기록:

## 자산·dependency 출처 — 작성자 필수

[출처 대장과 감사 정책](https://github.com/quirinal36/letscoding-onboarding/blob/main/docs/compliance/provenance-policy.md)을 기준으로 확인합니다.

아래 두 항목 중 정확히 하나를 선택하세요.

- [ ] 외부·binary·AI 자산, vendored/generated code와 별도 라이선스 파일을 새로 추가하거나 변경하지 않았다.
- [ ] 신규·변경 자산이 있으며 아래 ID를 [canonical manifest](https://github.com/quirinal36/letscoding-onboarding/blob/main/assets/manifest.json)에 등록하고 원본 위치, 취득일, 제작자, license evidence, 수정 여부, SHA-256, 원본 작업 파일과 최초 commit 상태를 검토했다.

- provenance ID: 없음 / `ID 목록`
- 원본 작업 파일·prompt·계약·license evidence 위치:
- 승인된 사용 범위: 문서 / 시험 / 개발 / production

dependency 상태도 아래 두 항목 중 정확히 하나를 선택하세요.

- [ ] dependency와 lockfile을 변경하지 않았다.
- [ ] dependency 또는 lockfile을 변경했고 직접·전이 license scan 결과와 새 license 검토를 첨부했다.

- dependency license 결과/증빙:

## 시각 자료와 사용자 영향

<!-- UI/3D 변경이면 같은 장면의 전후 캡처, 해상도, 브라우저와 접근성 상태를 첨부하세요. 해당 없으면 없음. -->

- 전/후 캡처 또는 영상:
- 키보드, screen reader, reduced-motion, 색 이외 상태 단서 확인:
- 저장 schema·기존 프로젝트·성능 예산 영향:

## 검토자 확인 — merge 전 필수

- [ ] diff와 기록을 바탕으로 원본 프로젝트의 코드, 상수, 데이터, 셰이더, UI 문구 또는 자산을 사용하지 않았음을 독립적으로 확인했다.
- [ ] 신규 외부·binary·AI 자산이 있다면 manifest 등록, hash, license, 증빙, 원본 작업 파일과 승인 범위를 확인했다.
- [ ] 신규 dependency가 있다면 lockfile과 license scan의 unknown/unreviewed 결과가 없음을 확인했다.
- [ ] 이슈 완료 조건과 테스트 증거를 확인했으며 미완료 항목은 후속 이슈로 명시됐다.

검토자:

<!--
참여자 확인문:
나는 독립 개발 헌장을 읽었다. 이 변경에 원본 프로젝트의 코드, 주석, 상수, 데이터 구조, 셰이더, 레벨 치수, UI 문구, 캐릭터, 모델, 음악, 효과음, 이미지 또는 레퍼런스를 복사·번역·변형하여 사용하지 않았다. 허용 자료, 원본 노출과 신규 외부·바이너리·AI 자산을 빠짐없이 기록했다.
-->
