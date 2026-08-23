import { describe, expect, it } from 'vitest';

import { resolveRootRoute } from '../../src/root-route';

describe('root route resolution', () => {
  it('keeps the scroll world at the public root', () => {
    expect(resolveRootRoute('/')).toBe('world');
    expect(resolveRootRoute('/unknown')).toBe('world');
  });

  it('keeps the existing Creator isolated and gives works a truthful gallery route', () => {
    expect(resolveRootRoute('/creator')).toBe('creator');
    expect(resolveRootRoute('/creator/')).toBe('creator');
    expect(resolveRootRoute('/works')).toBe('works');
    expect(resolveRootRoute('/works/')).toBe('works');
  });
});
