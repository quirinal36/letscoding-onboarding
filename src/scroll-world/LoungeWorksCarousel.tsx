import { useCallback, useEffect, useRef, useState } from 'react';

import { loungeWorks } from './works-data';

interface LoungeWorksCarouselProps {
  visible: boolean;
}

export function LoungeWorksCarousel({ visible }: LoungeWorksCarouselProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const move = useCallback((direction: -1 | 1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const step = Math.max(220, viewport.clientWidth * 0.62) * direction;
    const atEnd = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 8;
    const atStart = viewport.scrollLeft <= 8;
    const left =
      direction > 0 && atEnd
        ? 0
        : direction < 0 && atStart
          ? viewport.scrollWidth
          : viewport.scrollLeft + step;
    viewport.scrollTo({ left, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!visible || paused || reduceMotion) return;
    const timer = window.setInterval(() => move(1), 3200);
    return () => window.clearInterval(timer);
  }, [move, paused, visible]);

  return (
    <section
      aria-hidden={!visible}
      aria-label="실제 학생 작품 캐러셀"
      className={`lounge-works${visible ? ' is-visible' : ''}`}
      data-testid="lounge-works-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <header className="lounge-works__header">
        <div>
          <span>LIVE FROM THE LOUNGE</span>
          <strong>지금 공개된 작품 10개</strong>
        </div>
        <div className="lounge-works__controls">
          <a className="lounge-works__enter" href="https://lounge.letscoding.kr/works">
            라운지 입장
          </a>
          <button
            aria-label="이전 작품 보기"
            disabled={!visible}
            onClick={() => move(-1)}
            type="button"
          >
            ←
          </button>
          <button
            aria-label="다음 작품 보기"
            disabled={!visible}
            onClick={() => move(1)}
            type="button"
          >
            →
          </button>
        </div>
      </header>
      <div className="lounge-works__viewport" ref={viewportRef}>
        <ul>
          {loungeWorks.map((work) => (
            <li key={work.href}>
              <a href={work.href} rel="noreferrer" tabIndex={visible ? 0 : -1} target="_blank">
                <img
                  alt={`${work.title} 작품 썸네일`}
                  decoding="async"
                  loading="lazy"
                  src={work.image}
                />
                <span>{work.category}</span>
                <strong>{work.title}</strong>
                <small>{work.author}</small>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
