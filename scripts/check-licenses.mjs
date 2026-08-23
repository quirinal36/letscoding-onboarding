import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
const approved = new Set([
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BlueOak-1.0.0',
  'CC-BY-4.0',
  'CC0-1.0',
  'ISC',
  'MIT',
  'MIT-0',
  'MPL-2.0',
]);
const documentedOverrides = new Map([['node_modules/webgl-constants', 'MIT']]);
const violations = [];
let checked = 0;

for (const [path, dependency] of Object.entries(lock.packages)) {
  if (!path) continue;
  checked += 1;
  const license = dependency.license ?? documentedOverrides.get(path);
  if (!license || !approved.has(license)) {
    violations.push(`${path} (${dependency.version ?? 'unknown'}): ${license ?? 'UNKNOWN'}`);
  }
}

if (violations.length) {
  console.error(`검토되지 않은 라이선스:\n${violations.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`의존성 라이선스 감사 통과: ${checked}개 패키지`);
}
