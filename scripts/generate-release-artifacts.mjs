import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const lockText = readFileSync(resolve(root, 'package-lock.json'), 'utf8');
const lock = JSON.parse(lockText);
const outputDirectory = resolve(root, 'release');
const printOnly = process.argv.includes('--print');

function deterministicUuid(input) {
  const hex = createHash('sha256').update(input).digest('hex').slice(0, 32).split('');
  hex[12] = '5';
  hex[16] = ['8', '9', 'a', 'b'][Number.parseInt(hex[16], 16) % 4];
  const value = hex.join('');
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}

function sourceTimestamp() {
  const value = process.env.SOURCE_DATE_EPOCH;
  if (value === undefined) return undefined;
  if (!/^\d+$/u.test(value)) throw new Error('SOURCE_DATE_EPOCH must be whole Unix seconds.');
  const timestamp = new Date(Number(value) * 1_000);
  if (!Number.isFinite(timestamp.getTime())) throw new Error('SOURCE_DATE_EPOCH is out of range.');
  return timestamp.toISOString();
}

const overrides = new Map([['node_modules/webgl-constants', 'MIT']]);
const components = Object.entries(lock.packages)
  .filter(([path]) => path)
  .map(([path, pkg]) => ({
    type: 'library',
    name: pkg.name ?? path.split('node_modules/').at(-1),
    version: pkg.version,
    licenses: [{ license: { id: pkg.license ?? overrides.get(path) ?? 'NOASSERTION' } }],
    purl:
      pkg.name && pkg.version
        ? `pkg:npm/${encodeURIComponent(pkg.name)}@${pkg.version}`
        : undefined,
  }))
  .sort((a, b) => {
    const left = `${String(a.name)}\0${String(a.version)}`;
    const right = `${String(b.name)}\0${String(b.version)}`;
    return left < right ? -1 : left > right ? 1 : 0;
  });

const application = { type: 'application', name: 'pastel-park-creator', version: '0.9.0-beta.1' };
const releaseIdentity =
  process.env.RELEASE_COMMIT?.trim() || createHash('sha256').update(lockText).digest('hex');
const timestamp = sourceTimestamp();

const sbom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  serialNumber: `urn:uuid:${deterministicUuid(`${application.name}:${application.version}:${releaseIdentity}`)}`,
  version: 1,
  metadata: {
    ...(timestamp ? { timestamp } : {}),
    component: application,
  },
  components,
};

const notices = [
  '# Third-Party Notices',
  '',
  'Generated from package-lock.json. Review package source distributions for complete license texts.',
  '',
  '| Package | Version | License |',
  '| --- | --- | --- |',
  ...components.map(
    (component) =>
      `| ${component.name} | ${component.version ?? 'unknown'} | ${component.licenses[0].license.id} |`,
  ),
  '',
].join('\n');

if (printOnly) {
  process.stdout.write(`${JSON.stringify({ sbom, notices })}\n`);
} else {
  mkdirSync(outputDirectory, { recursive: true });
  writeFileSync(resolve(outputDirectory, 'sbom.cdx.json'), `${JSON.stringify(sbom, null, 2)}\n`);
  writeFileSync(resolve(outputDirectory, 'THIRD_PARTY_NOTICES.md'), notices);
  console.log(`릴리스 감사 산출물 생성: ${components.length}개 컴포넌트`);
}
