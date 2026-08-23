import { describe, expect, it } from 'vitest';

import { clipCameraToObstacles } from '../../src/play';

describe('follow camera obstacle clipping', () => {
  it('keeps an unobstructed camera at its requested position', () => {
    expect(clipCameraToObstacles({ x: 0, y: 1, z: 0 }, { x: 0, y: 3, z: 6 }, [])).toEqual({
      x: 0,
      y: 3,
      z: 6,
    });
  });

  it('pulls the camera in front of an obstacle between target and camera', () => {
    const result = clipCameraToObstacles(
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 1, z: 8 },
      [
        {
          id: 'wall',
          min: { x: -2, y: 0, z: 3 },
          max: { x: 2, y: 4, z: 4 },
        },
      ],
      0.05,
    );
    expect(result.z).toBeGreaterThan(0);
    expect(result.z).toBeLessThan(3);
  });
});
