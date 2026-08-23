import { Icon } from './Icon';

interface GraphicsRecoveryProps {
  mode: 'unsupported' | 'lost' | 'fatal';
  detail?: string;
  onOpenGallery: () => void;
  onExport: () => void;
  onLowRetry: () => void;
}

export function GraphicsRecovery({
  mode,
  detail,
  onOpenGallery,
  onExport,
  onLowRetry,
}: GraphicsRecoveryProps) {
  const lost = mode === 'lost';
  const fatal = mode === 'fatal';
  return (
    <section className="graphics-recovery" role="alert" aria-live="assertive">
      <span className="graphics-recovery-icon" aria-hidden="true">
        <Icon name={lost || fatal ? 'reset' : 'cube'} size={28} />
      </span>
      <span className="eyebrow">GRAPHICS RECOVERY</span>
      <h2>
        {fatal
          ? '3D 연결이 반복해서 끊겼어요'
          : lost
            ? '3D 화면 연결이 잠시 끊겼어요'
            : 'WebGL2를 사용할 수 없어요'}
      </h2>
      <p>
        {fatal
          ? '무한 재시도 대신 안전 복구 모드로 전환했습니다. 먼저 JSON 사본을 내려받거나 Low 품질의 새 3D 화면을 여세요.'
          : lost
            ? '브라우저가 그래픽 장치를 다시 연결하는 동안 편집 내용은 그대로 유지됩니다.'
            : '최신 브라우저에서 하드웨어 가속을 켠 뒤 다시 시도하세요. 프로젝트 데이터는 브라우저 저장소에 남아 있습니다.'}
      </p>
      {detail && <code>{detail}</code>}
      <div>
        <button className="secondary-button" type="button" onClick={onOpenGallery}>
          프로젝트 목록
        </button>
        <button className="secondary-button" type="button" onClick={onExport}>
          JSON 내보내기
        </button>
        <button className="primary-button" type="button" onClick={onLowRetry}>
          Low로 다시 연결
        </button>
      </div>
    </section>
  );
}
