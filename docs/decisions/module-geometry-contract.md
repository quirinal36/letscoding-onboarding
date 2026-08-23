# 모듈 geometry 계약

M2의 8개 기본 모듈은 [`src/editor/moduleGeometry.ts`](../../src/editor/moduleGeometry.ts)의 렌더러 중립 indexed mesh 계약을 사용한다. 이 계약은 WebGL 컨텍스트 없이도 다음 불변식을 자동 검사할 수 있게 한다.

- position과 normal은 vertex마다 XYZ 세 값을 가지며 모두 유한하다.
- normal은 단위 벡터다.
- UV는 vertex마다 한 쌍이고 `0..1` 범위다.
- index는 유효한 vertex를 가리키며, 모든 삼각형은 면적이 있고 normal과 같은 counter-clockwise 방향을 쓴다.
- 실제 position에서 다시 계산한 bounding box가 계약의 bounds와 일치한다.
- selection proxy는 같은 bounds에서 중심과 크기를 파생한다.

생성 전에 catalog parameter schema를 검증한다. 오류가 하나라도 있으면 geometry를 부분 생성하지 않고 구조화된 validation issue를 반환하므로 `NaN`이나 `Infinity`가 GPU buffer까지 전달되지 않는다. geometry 테스트는 8종의 기본값을 모두 순회하고, 손상 데이터를 주입해 각 검사가 실제로 실패하는지도 확인한다.

화면의 R3F renderer는 둥근 모서리와 식생 디테일처럼 품질별 표현을 더할 수 있다. editor의 저장·배치·선택 경계는 이 작은 공통 계약을 기준으로 하며, renderer 전용 디테일이 문서 형식이나 selection hit area를 바꾸지 않는다.
