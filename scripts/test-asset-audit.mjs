import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const repositoryRoot = resolve(import.meta.dirname, '..');
const auditScript = resolve(repositoryRoot, 'scripts/audit-assets.mjs');
const schemaPath = resolve(repositoryRoot, 'docs/compliance/provenance-manifest.schema.json');
const fixtureRoot = mkdtempSync(join(tmpdir(), 'pastel-park-asset-audit-'));
const assetPath = 'assets/sample.png';
const assetBytes = Buffer.from('deterministic binary fixture');
const assetHash = createHash('sha256').update(assetBytes).digest('hex');
const videoPath = 'assets/unregistered.mp4';

const validRecord = {
  id: 'fixture-sample',
  path: assetPath,
  type: 'test-image',
  creator: 'Asset audit fixture',
  source: 'Generated locally by the fixture test',
  acquiredAt: '2026-08-23',
  license: 'CC0-1.0',
  modified: false,
  sha256: assetHash,
  evidence: 'evidence.txt',
  releaseScope: 'test',
};

function writeManifest(assets) {
  writeFileSync(
    resolve(fixtureRoot, 'assets/manifest.json'),
    `${JSON.stringify({ schemaVersion: 1, assets }, null, 2)}\n`,
  );
}

function runAudit(args = []) {
  return spawnSync(process.execPath, [auditScript, ...args], {
    cwd: fixtureRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      ASSET_AUDIT_ROOT: fixtureRoot,
      ASSET_AUDIT_SCHEMA: schemaPath,
    },
  });
}

function expectResult(label, { args = [], assets, success, messages = [] }) {
  writeManifest(assets);
  const result = runAudit(args);
  const output = `${result.stdout}${result.stderr}`;

  if ((result.status === 0) !== success) {
    throw new Error(`${label}: 예상과 다른 종료 코드 ${result.status}\n${output}`);
  }
  for (const message of messages) {
    if (!output.includes(message)) {
      throw new Error(`${label}: ${message} 진단이 없습니다.\n${output}`);
    }
  }
}

try {
  mkdirSync(dirname(resolve(fixtureRoot, assetPath)), { recursive: true });
  writeFileSync(resolve(fixtureRoot, assetPath), assetBytes);
  writeFileSync(resolve(fixtureRoot, 'evidence.txt'), 'fixture provenance evidence\n');

  expectResult('valid manifest', {
    assets: [validRecord],
    success: true,
    messages: ['자산 감사 통과'],
  });
  expectResult('unregistered binary', {
    assets: [],
    success: false,
    messages: ['PROV-UNREGISTERED'],
  });
  writeFileSync(resolve(fixtureRoot, videoPath), Buffer.from('deterministic mp4 fixture'));
  expectResult('unregistered mp4', {
    assets: [validRecord],
    success: false,
    messages: [`PROV-UNREGISTERED ${videoPath}`],
  });
  rmSync(resolve(fixtureRoot, videoPath));
  expectResult('duplicate id and path', {
    assets: [validRecord, validRecord],
    success: false,
    messages: ['PROV-DUPLICATE-ID', 'PROV-DUPLICATE-PATH'],
  });
  expectResult('hash mismatch', {
    assets: [{ ...validRecord, sha256: '0'.repeat(64) }],
    success: false,
    messages: ['PROV-HASH'],
  });
  expectResult('release quarantine', {
    args: ['--release'],
    assets: [
      {
        ...validRecord,
        firstCommit: 'PENDING_INITIAL_COMMIT',
        license: 'LicenseRef-UNKNOWN-QUARANTINED',
        licenseReview: {
          status: 'pending',
          reviewedBy: 'Fixture reviewer',
          reviewedAt: '2026-08-23',
          scope: 'Release audit fixture',
          evidence: 'evidence.txt',
        },
      },
    ],
    success: false,
    messages: ['PROV-PENDING', 'PROV-LICENSE', 'PROV-REVIEW'],
  });

  console.log('자산 감사 fixture 통과: 정상/누락/중복/hash/release 격리');
} finally {
  rmSync(fixtureRoot, { recursive: true, force: true });
}
