import { describe, expect, it, vi } from 'vitest';

import { downloadProjectJson, safeProjectFilename } from '../../src/application';

describe('local recovery export', () => {
  it('creates a safe project filename', () => {
    expect(safeProjectFilename(' 봄빛 공원 / v1 ')).toBe('봄빛-공원-v1.park.json');
    expect(safeProjectFilename('***')).toBe('pastel-park.park.json');
  });

  it('downloads JSON through a revocable object URL', () => {
    const createObjectURL = vi.fn(() => 'blob:park-recovery');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    expect(downloadProjectJson('{"schemaVersion":1}', '복구 공원')).toBe(true);
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:park-recovery');

    vi.unstubAllGlobals();
  });
});
