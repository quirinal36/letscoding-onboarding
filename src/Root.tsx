import { lazy, Suspense, useEffect } from 'react';

import { resolveRootRoute } from './root-route';
import { ScrollWorldPage } from './scroll-world/ScrollWorldPage';
import { WorksPage } from './works/WorksPage';

const Creator = lazy(async () => {
  const module = await import('./App');
  return { default: module.App };
});

export function Root() {
  const route = resolveRootRoute(window.location.pathname);
  const title =
    route === 'world'
      ? '렛츠코딩 라운지 | 내가 만든 세계를 통해 성장합니다'
      : route === 'works'
        ? '학생 작품 | 렛츠코딩'
        : 'Creator | 렛츠코딩';

  useEffect(() => {
    document.title = title;
  }, [title]);

  if (route === 'works') return <WorksPage />;

  if (route === 'creator') {
    return (
      <Suspense
        fallback={
          <main className="loading-screen" aria-busy="true">
            <h1>작품 공간을 준비하고 있어요</h1>
          </main>
        }
      >
        <Creator />
      </Suspense>
    );
  }

  return <ScrollWorldPage />;
}
