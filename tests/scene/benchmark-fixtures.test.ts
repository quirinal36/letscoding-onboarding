import { describe, expect, it } from 'vitest';

import { validateLevelDocument } from '../../src/domain';
import {
  BENCHMARK_SCENES,
  BENCHMARK_SEED,
  benchmarkCategory,
  createBenchmarkLevel,
} from '../../src/scene/benchmarkFixtures';

describe('M5 deterministic benchmark fixtures', () => {
  for (const name of ['park-500', 'park-1000'] as const) {
    it(`builds ${name} with its exact category budget`, () => {
      const document = createBenchmarkLevel(name);
      const actual = { terrain: 0, structure: 0, vegetation: 0, prop: 0 };
      for (const entity of document.entities) actual[benchmarkCategory(entity)] += 1;

      expect(document.entities).toHaveLength(name === 'park-500' ? 500 : 1_000);
      expect(actual).toEqual(BENCHMARK_SCENES[name]);
      expect(document.metadata.description).toContain(BENCHMARK_SEED);
      expect(validateLevelDocument(document).ok).toBe(true);
    });
  }

  it('repeats byte-for-byte for the same fixture name', () => {
    expect(createBenchmarkLevel('park-500')).toEqual(createBenchmarkLevel('park-500'));
    const ids = createBenchmarkLevel('park-1000').entities.map((entity) => entity.id);
    expect(new Set(ids).size).toBe(1_000);
  });
});
