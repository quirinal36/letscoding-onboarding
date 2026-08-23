# M5 오디오 제작·통합 기록

> 대상: M5-04 / v0.9 Public Beta  
> 기준일: 2026-08-23  
> 상태: 절차 합성 엔진과 단위 테스트 완료, 프로덕션 UI 연결 및 브라우저 청음 검수 대기

## 결과

Pastel Park Creator의 음악, 환경음과 효과음은 외부 오디오 파일 없이 Web Audio API로 실행 시점에 합성한다. 저장소에 녹음, 음원, sample pack, stem, DAW 프로젝트 또는 가상 악기를 추가하지 않았다. 오디오를 끄거나 브라우저에서 재생할 수 없는 경우에도 기능상 중요한 사건은 같은 API의 시각 cue로 전달된다.

## 소리 방향

- 음악은 8초 길이의 작은 mallet 계열 음색을 메모리에서 합성하고 반복한다. 긴 멜로디나 특정 작품의 구조를 사용하지 않고 편집을 방해하지 않는 낮은 음량의 배경층으로 둔다.
- 환경음은 4초 길이의 완만한 바람 질감을 noise와 smoothing 식으로 생성한다. 실제 장소 녹음이나 사람 목소리는 사용하지 않는다.
- 효과음은 `place`, `remove`, `save`, `warning`, `mode-enter` 사건별로 짧은 oscillator와 gain envelope를 생성한다.
- master limiter를 대신해 합성 진폭과 master gain을 보수적으로 제한한다. 브라우저·헤드폰별 청음 검수에서 clipping과 피로도를 다시 확인한다.

## 사용자 활성화와 생명주기

`ParkAudioEngine` 생성은 `AudioContext`를 만들지 않는다. 클릭 또는 키 입력 이벤트 핸들러에서 `startFromUserGesture()`를 직접 호출해야 context 생성과 `resume()`이 브라우저의 사용자 활성화 task 안에서 시작된다.

```ts
import { ParkAudioEngine } from './audio';

const audio = new ParkAudioEngine();

enableSoundButton.addEventListener('click', () => {
  void audio.startFromUserGesture();
});

const unsubscribe = audio.subscribe((snapshot) => {
  renderAudioStatus(snapshot.status, snapshot.channels, snapshot.lastCue);
});

// 화면/애플리케이션 종료 시
unsubscribe();
void audio.dispose();
```

초기 상태는 `locked`다. 성공하면 `running`, 탭·OS에 의해 멈추면 `suspended`, 미지원 환경은 `unavailable`, 시작 실패는 `error`로 나타난다. `dispose()`는 loop와 진행 중인 one-shot source를 모두 정지하고 node를 분리한 뒤 context를 닫으며 여러 번 호출해도 안전하다.

## 믹서와 시각 피드백 계약

음악, 환경음, 효과음 채널은 각각 `setVolume(channel, 0..1)`, `setMuted(channel, boolean)`, `toggleMuted(channel)`로 제어한다. 범위를 벗어난 유한 volume은 0~1로 제한하고 `NaN`과 무한대는 거부한다. 초기값은 음악 0.30, 환경음 0.42, 효과음 0.65다.

`getSnapshot()`과 `subscribe()`가 제공하는 상태는 다음과 같다.

- 전체 생명주기와 실패 문구
- 채널별 volume, muted, 현재 실제로 들릴 수 있는지를 나타내는 `audible`
- 마지막 기능 cue의 증가하는 `sequence`, 종류, 표시 문구와 발생 시각

`playEffect()`는 context가 잠겨 있거나 효과음이 muted인 때에도 먼저 `lastCue`를 발행한다. UI는 `sequence` 변경을 기준으로 toast, 상태 영역 또는 `aria-live` 알림을 갱신해야 한다. 소리만으로 배치, 저장, 오류 또는 모드 전환을 전달해서는 안 된다.

## 제작 이력과 사용 조건

| 항목                 | 사용 여부  | 제작·권리 기록                                       |
| -------------------- | ---------- | ---------------------------------------------------- |
| 런타임 합성 소스     | 사용       | `src/audio/**`, 이 저장소에서 독립 작성한 TypeScript |
| 오디오 바이너리      | 사용 안 함 | WAV, MP3, OGG 등 없음                                |
| 직접·현장 녹음       | 사용 안 함 | 원본 녹음 및 release 불필요                          |
| sample pack / loop   | 사용 안 함 | 외부 sample license 없음                             |
| 가상 악기 / plug-in  | 사용 안 함 | VST/AU 및 preset 없음                                |
| DAW 프로젝트 / stems | 사용 안 함 | 런타임 소스가 canonical 제작 파일                    |
| 외부·AI 생성 오디오  | 사용 안 함 | provenance manifest 오디오 항목 없음                 |

합성 상수, 음 배열, envelope와 noise 식은 이 프로젝트의 Pastel Toy Kit 촉감에 맞춰 새로 정했다. 원본 프로젝트의 음악, 효과음, 녹음, MIDI, patch 또는 분석값을 열람·반입하지 않았다. 이후 바이너리 오디오를 추가한다면 이 기록의 “없음” 상태를 유지할 수 없으며, production 사용 전에 canonical asset manifest, hash, 제작 원본과 license evidence를 등록해야 한다.

## 검증

자동 테스트 `tests/audio/engine.test.ts`가 다음을 확인한다.

- gesture 호출 전에는 context factory가 실행되지 않음
- suspended context의 resume와 상태 복구
- 음악·환경 buffer가 메모리에서 생성되고 유한한 비영(非零) sample을 포함함
- 세 채널의 독립 volume/mute/audible 상태
- locked·muted 상태에서도 시각 cue가 발행됨
- 효과음이 oscillator로 생성되고 mute 시 생성되지 않음
- 미지원·resume 실패 상태가 throw 대신 UI용 snapshot으로 나타남
- dispose가 모든 source와 context를 한 번만 정리함

릴리스 전 실제 지원 브라우저에서 첫 클릭 이후 시작, 탭 background/foreground 복귀, 장치 변경, 개별 mute, 무음 환경의 시각 알림, 30분 soak 중 source 증가가 없는지를 수동 확인한다.

## 허용 참고 범위

구현은 브라우저 표준 API의 일반 동작만 참고 대상으로 삼는다.

- [Web Audio API 명세](https://www.w3.org/TR/webaudio/): `AudioContext`, node graph와 scheduled source의 일반 계약
- [HTML 사용자 활성화](https://html.spec.whatwg.org/multipage/interaction.html#tracking-user-activation): 사용자 gesture 기반 시작의 일반 계약

위 문서에서 코드, 예제 수치 또는 음향 구성을 복사하지 않았다.
