import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { Root } from './Root';
import { resolveRootRoute } from './root-route';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/tokens.css';
import './styles/global.css';

const root = document.getElementById('root');

document.documentElement.dataset.route = resolveRootRoute(window.location.pathname);

if (!root) {
  throw new Error('애플리케이션 루트 요소를 찾을 수 없습니다.');
}

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>
  </StrictMode>,
);
