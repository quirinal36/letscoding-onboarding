import { describe, expect, it } from 'vitest';

import { isVideoResponse, sceneCrossfadeOpacity } from '../../src/scroll-world/scrub-engine';

describe('scroll world media safeguards', () => {
  it('rejects an HTML SPA fallback even when the response is successful', () => {
    const htmlFallback = {
      ok: true,
      headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
    };
    const video = {
      ok: true,
      headers: new Headers({ 'content-type': 'video/mp4' }),
    };

    expect(isVideoResponse(htmlFallback)).toBe(false);
    expect(isVideoResponse(video)).toBe(true);
  });

  it('keeps adjacent scenes at complementary opacity through the seam', () => {
    const fade = 220;
    const seam = 1_700;

    const outgoing = sceneCrossfadeOpacity(seam, 0, seam, fade, true, false);
    const incoming = sceneCrossfadeOpacity(seam, seam, 3_200, fade, false, true);

    expect(outgoing).toBeCloseTo(0.5, 5);
    expect(incoming).toBeCloseTo(0.5, 5);
    expect(outgoing + incoming).toBeCloseTo(1, 5);
  });
});
