import { describe, expect, it } from 'vitest';

import { createImportPreview, createStarterPark } from '../../src/application';

describe('JSON import preview', () => {
  it('summarizes the validated document before it is persisted', () => {
    const document = createStarterPark('미리 보는 공원');
    const preview = createImportPreview(JSON.stringify(document));
    expect(preview).toMatchObject({
      ok: true,
      name: '미리 보는 공원',
      entityCount: document.entities.length,
      fromVersion: 1,
      toVersion: 1,
      migrations: [],
    });
    if (preview.ok) expect(preview.confirmation).toContain('별도의 복사본');
  });

  it('does not offer a confirmation for invalid input', () => {
    expect(createImportPreview('{not json')).toMatchObject({ ok: false });
  });
});
