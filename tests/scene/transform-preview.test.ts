import { describe, expect, it, vi } from 'vitest';

import type { Transform } from '../../src/domain';
import { applyPlacementPreview } from '../../src/scene/transformPreview';

const RAW_TRANSFORM: Transform = {
  position: { x: 0.76, y: 0, z: 1.24 },
  rotation: { x: 0, y: 14, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

const RESOLVED_TRANSFORM: Transform = {
  ...RAW_TRANSFORM,
  position: { x: 1, y: 0, z: 1 },
  rotation: { x: 0, y: 15, z: 0 },
};

describe('gizmo placement preview', () => {
  it.each([true, false])(
    'applies the resolver position before commit even when valid=%s',
    (valid) => {
      const apply = vi.fn();
      const resolver = vi.fn(() => ({
        transform: RESOLVED_TRANSFORM,
        valid,
        ...(!valid ? { message: '다른 모듈과 겹칩니다.' } : {}),
      }));

      const result = applyPlacementPreview('entity-1', RAW_TRANSFORM, true, resolver, apply);

      expect(resolver).toHaveBeenCalledWith('entity-1', RAW_TRANSFORM, true);
      expect(apply).toHaveBeenCalledOnce();
      expect(apply).toHaveBeenCalledWith(RESOLVED_TRANSFORM);
      expect(result?.valid).toBe(valid);
    },
  );

  it('does not mutate the preview when no resolver is configured', () => {
    const apply = vi.fn();
    expect(
      applyPlacementPreview('entity-1', RAW_TRANSFORM, false, undefined, apply),
    ).toBeUndefined();
    expect(apply).not.toHaveBeenCalled();
  });
});
