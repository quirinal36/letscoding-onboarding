import { useLayoutEffect, useRef } from 'react';

import { mountScrollWorld } from './scrub-engine';
import { scrollWorldSections } from './sections';
import './scroll-world.css';

export function ScrollWorldPage() {
  const worldRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const world = worldRef.current;
    if (!world || world.dataset.mounted === 'true') return;
    world.dataset.mounted = 'true';
    const unmount = mountScrollWorld(world, {
      brand: { name: '렛츠코딩', label: '렛츠코딩 홈', href: '/' },
      cta: { label: '작품 둘러보기', href: '/works' },
      hint: '스크롤해서 모아와 여행하기',
      nav: true,
      atmosphere: true,
      desktopOnly: true,
      diveScroll: 1.5,
      crossfade: 0.22,
      sections: scrollWorldSections,
      connectors: [],
    });

    return () => {
      unmount();
      delete world.dataset.mounted;
    };
  }, []);

  return (
    <>
      <a className="world-skip" href="#world-story">
        이야기로 바로가기
      </a>
      <h1 className="sr-only">렛츠코딩 라운지 — 모아의 성장 여행</h1>
      <main
        aria-label="모아의 성장 여행"
        className="scroll-world-page"
        id="world-story"
        ref={worldRef}
      />
    </>
  );
}
