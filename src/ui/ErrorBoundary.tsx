import { Component, type ErrorInfo, type ReactNode } from 'react';

import { downloadProjectJson, useParkStore } from '../application';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
  errorId: string;
}

function errorId(error: Error): string {
  let hash = 2_166_136_261;
  for (const character of error.message) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16_777_619);
  }
  return `PPC-${(hash >>> 0).toString(16).padStart(8, '0').toUpperCase()}`;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { error: null, errorId: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error, errorId: errorId(error) };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('렌더링 오류', error, info.componentStack);
  }

  public render(): ReactNode {
    if (!this.state.error) return this.props.children;

    const park = useParkStore.getState();
    const exportRecoveryCopy = () => {
      const json = park.exportJson();
      if (json) downloadProjectJson(json, park.document.metadata.name);
    };
    const retryInLow = () => {
      useParkStore.getState().setSetting('quality', 'low');
      this.setState({ error: null, errorId: '' });
    };

    return (
      <main className="fatal-error" role="alert">
        <div>
          <span aria-hidden="true">🌱</span>
          <h1>공원 화면을 불러오지 못했어요</h1>
          <p>
            <strong>{park.document.metadata.name}</strong> · 오류 ID {this.state.errorId}
          </p>
          <p>작업 내용은 브라우저 저장소에 남아 있습니다. 화면을 새로고침해 다시 연결하세요.</p>
          <details>
            <summary>오류 정보</summary>
            <code>{this.state.error.message}</code>
          </details>
          <div>
            <button type="button" onClick={exportRecoveryCopy}>
              JSON 내보내기
            </button>
            <button type="button" onClick={retryInLow}>
              Low 안전 모드
            </button>
            <button type="button" onClick={() => window.location.reload()}>
              새로고침
            </button>
          </div>
        </div>
      </main>
    );
  }
}
