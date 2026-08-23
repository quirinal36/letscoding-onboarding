import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const generator = resolve(root, 'scripts/generate-release-artifacts.mjs');
const environment = {
  ...process.env,
  RELEASE_COMMIT: 'local-reproducibility-contract',
  SOURCE_DATE_EPOCH: '1787443200',
};

function generate() {
  return execFileSync(process.execPath, [generator, '--print'], {
    cwd: root,
    encoding: 'utf8',
    env: environment,
  });
}

const first = generate();
const second = generate();
if (first !== second) throw new Error('Release artifact generation is not byte reproducible.');

const parsed = JSON.parse(first);
if (parsed.sbom.metadata.timestamp !== '2026-08-23T00:00:00.000Z') {
  throw new Error('SOURCE_DATE_EPOCH was not preserved in the SBOM metadata timestamp.');
}
if (!/^urn:uuid:[a-f0-9-]{36}$/u.test(parsed.sbom.serialNumber)) {
  throw new Error('The deterministic CycloneDX serial number is invalid.');
}
if (typeof parsed.notices !== 'string' || !parsed.notices.includes('# Third-Party Notices')) {
  throw new Error('Third-party notices were not generated.');
}

console.log('릴리스 산출물 재현성 검사 통과: 동일 입력 2회 byte-equal');
