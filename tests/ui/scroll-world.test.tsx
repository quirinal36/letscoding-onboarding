import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ScrollWorldPage } from '../../src/scroll-world/ScrollWorldPage';
import { mountScrollWorld } from '../../src/scroll-world/scrub-engine';
import { scrollWorldSections } from '../../src/scroll-world/sections';

vi.mock('../../src/scroll-world/scrub-engine', () => ({
  mountScrollWorld: vi.fn(() => vi.fn()),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('렛츠코딩 라운지 스크롤 월드', () => {
  it('mounts the approved six-scene desktop journey with safe fallbacks', () => {
    render(<ScrollWorldPage />);

    expect(
      screen.getByRole('heading', { name: '렛츠코딩 라운지 — 모아의 성장 여행' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '이야기로 바로가기' })).toHaveAttribute(
      'href',
      '#world-story',
    );
    expect(scrollWorldSections).toHaveLength(6);
    expect(scrollWorldSections.map((scene) => scene.id)).toEqual([
      'world-overview',
      'admission-studio',
      'lounge-bank',
      'making-academy',
      'works-carousel',
      'lounge-entry',
    ]);
    expect(scrollWorldSections.at(0)?.cta).toBeUndefined();
    expect(scrollWorldSections.at(-1)?.cta?.primary.href).toBe(
      'https://lounge.letscoding.kr/works',
    );

    expect(mountScrollWorld).toHaveBeenCalledTimes(1);
    const config = vi.mocked(mountScrollWorld).mock.calls.at(0)?.at(1);
    expect(config).toMatchObject({
      desktopOnly: true,
      crossfade: 0.18,
      connectors: [],
      sections: scrollWorldSections,
    });
  });
});
