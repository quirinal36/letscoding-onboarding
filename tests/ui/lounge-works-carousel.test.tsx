import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { LoungeWorksCarousel } from '../../src/scroll-world/LoungeWorksCarousel';
import { loungeWorks } from '../../src/scroll-world/works-data';

afterEach(cleanup);

describe('실제 학생 작품 캐러셀', () => {
  it('renders ten real Lounge work links and local thumbnails', () => {
    const { container } = render(<LoungeWorksCarousel visible />);

    expect(loungeWorks).toHaveLength(10);
    expect(container.querySelectorAll('.lounge-works__viewport a')).toHaveLength(10);
    expect(screen.getByRole('link', { name: '라운지 입장' })).toHaveAttribute(
      'href',
      'https://lounge.letscoding.kr/works',
    );
    expect(screen.getByRole('link', { name: /태안: 서해안의 기적/ })).toHaveAttribute(
      'href',
      'https://lounge.letscoding.kr/works/adam5102/storygame',
    );
    expect(screen.getAllByRole('img')).toHaveLength(10);
    expect(screen.getByRole('img', { name: /Word Racing/ })).toHaveAttribute(
      'src',
      '/scroll-world/works/04-word-racing.webp',
    );
  });
});
