import { describe, expect, it } from 'vitest';

import {
  GENERIC_ENGINE_BASELINE,
  PHYSICS_APPROACH_COMPARISON,
  runPhysicsSpikeEvidence,
} from '../../src/play';

describe('renderer-neutral physics approach spike', () => {
  it('pins the non-installed generic engine candidate evidence', () => {
    expect(GENERIC_ENGINE_BASELINE).toMatchObject({
      packageName: '@dimforge/rapier3d-compat',
      version: '0.20.0',
      license: 'Apache-2.0',
      packageTarballBytes: 3_316_431,
      packageUnpackedBytes: 10_170_768,
      wasmBytes: 2_021_200,
      installedAtRuntime: false,
    });
    expect(PHYSICS_APPROACH_COMPARISON.map((row) => row.criterion)).toEqual([
      'license-and-supply-chain',
      'shipping-size',
      'determinism',
      'performance-scope',
      'debuggability',
    ]);
  });

  it('matches shape-cast/autostep baseline tolerances for slope, curve and long-frame boundary', () => {
    const evidence = runPhysicsSpikeEvidence();
    expect(evidence.map((entry) => entry.scenario)).toEqual([
      'slope-surface',
      'curved-obstacle',
      'long-frame-boundary',
    ]);
    expect(evidence.every((entry) => entry.passed)).toBe(true);
    expect(evidence.every((entry) => Number.isFinite(entry.absoluteError))).toBe(true);
    expect(evidence.find((entry) => entry.scenario === 'slope-surface')).toMatchObject({
      tolerance: 0.02,
      unit: 'm',
    });
    expect(evidence.find((entry) => entry.scenario === 'curved-obstacle')).toMatchObject({
      tolerance: 0.0001,
      unit: 'm',
    });
    expect(evidence.find((entry) => entry.scenario === 'long-frame-boundary')).toMatchObject({
      customValue: 5,
      genericEngineBaseline: 5,
      absoluteError: 0,
      unit: 'substeps',
    });
  });

  it('is deterministic across repeated headless runs', () => {
    expect(runPhysicsSpikeEvidence()).toEqual(runPhysicsSpikeEvidence());
  });
});
