import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, relative, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const root = resolve(process.env.ASSET_AUDIT_ROOT ?? resolve(import.meta.dirname, '..'));
const manifestPath = resolve(root, process.env.ASSET_AUDIT_MANIFEST ?? 'assets/manifest.json');
const schemaPath = resolve(
  process.env.ASSET_AUDIT_SCHEMA ??
    resolve(root, 'docs/compliance/provenance-manifest.schema.json'),
);
const releaseMode = process.argv.includes('--release');
const binaryExtensions = new Set([
  '.7z',
  '.avif',
  '.bin',
  '.blend',
  '.exr',
  '.fbx',
  '.flac',
  '.gif',
  '.glb',
  '.gltf',
  '.gz',
  '.hdr',
  '.ico',
  '.jpeg',
  '.jpg',
  '.ktx',
  '.ktx2',
  '.mid',
  '.midi',
  '.mp3',
  '.mp4',
  '.obj',
  '.ogg',
  '.otf',
  '.png',
  '.psd',
  '.svg',
  '.tar',
  '.ttf',
  '.wav',
  '.wasm',
  '.webm',
  '.webp',
  '.woff',
  '.woff2',
  '.zip',
]);
const ignoredDirectories = new Set(['.git', '.tmp', 'coverage', 'dist', 'node_modules']);

function collectBinaryFiles(directory, files = []) {
  for (const entry of readdirSync(directory)) {
    if (ignoredDirectories.has(entry)) continue;
    const absolute = resolve(directory, entry);
    const stats = statSync(absolute);
    if (stats.isDirectory()) collectBinaryFiles(absolute, files);
    else if (binaryExtensions.has(extname(entry).toLowerCase())) {
      files.push(relative(root, absolute).replaceAll('\\', '/'));
    }
  }
  return files;
}

function asList(value) {
  return Array.isArray(value) ? value : value ? [value] : [];
}

function pathExists(repositoryPath) {
  return existsSync(resolve(root, repositoryPath));
}

if (!existsSync(manifestPath)) throw new Error('assets/manifest.json이 없습니다.');
if (!existsSync(schemaPath)) throw new Error('provenance manifest JSON Schema가 없습니다.');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
addFormats(ajv);
const validate = ajv.compile(schema);
const records = new Map(manifest.assets.map((asset) => [asset.path, asset]));
const binaries = collectBinaryFiles(root).sort();
const errors = [];

if (!validate(manifest)) {
  for (const error of validate.errors ?? []) {
    errors.push(`PROV-SCHEMA ${error.instancePath || '/'} ${error.message ?? 'invalid'}`);
  }
}

const ids = new Set();
const paths = new Set();
for (const record of manifest.assets) {
  if (ids.has(record.id)) errors.push(`PROV-DUPLICATE-ID ${record.id}`);
  if (paths.has(record.path)) errors.push(`PROV-DUPLICATE-PATH ${record.path}`);
  ids.add(record.id);
  paths.add(record.path);

  for (const evidencePath of [
    ...asList(record.evidence),
    ...asList(record.sourceFiles),
    ...asList(record.licenseReview?.evidence),
    ...asList(record.aiGeneration?.promptEvidence),
  ]) {
    if (!pathExists(evidencePath)) {
      errors.push(`PROV-EVIDENCE ${record.id} ${evidencePath}: 연결 파일이 없습니다.`);
    }
  }

  if (record.releaseScope === 'production') {
    if (!record.sourceFiles?.length) {
      errors.push(`PROV-SOURCE ${record.id}: production 자산의 sourceFiles가 없습니다.`);
    }
    if (!record.firstCommit) {
      errors.push(`PROV-COMMIT ${record.id}: production 자산의 firstCommit이 없습니다.`);
    }
    if (record.licenseReview?.status !== 'approved') {
      errors.push(
        `PROV-REVIEW ${record.id}: production 자산의 라이선스 검토가 승인되지 않았습니다.`,
      );
    }
  }

  const looksAiGenerated = /\b(ai|openai|image generation|image_gen)\b/i.test(
    `${record.creator} ${record.source}`,
  );
  if (looksAiGenerated && !record.aiGeneration) {
    errors.push(`PROV-AI ${record.id}: AI 생성 정보와 prompt/input 증빙이 없습니다.`);
  }

  if (releaseMode && record.firstCommit === 'PENDING_INITIAL_COMMIT') {
    errors.push(
      `PROV-PENDING ${record.id}: release 감사에서는 pending commit을 허용하지 않습니다.`,
    );
  }
  if (releaseMode && /unknown|unverified|quarantined/i.test(record.license)) {
    errors.push(`PROV-LICENSE ${record.id}: release 감사에서 미확인 라이선스를 허용하지 않습니다.`);
  }
  if (releaseMode && record.licenseReview && record.licenseReview.status !== 'approved') {
    errors.push(
      `PROV-REVIEW ${record.id}: release 감사에서 pending/rejected 검토를 허용하지 않습니다.`,
    );
  }
  if (releaseMode && /^[a-f0-9]{40}$/.test(record.firstCommit ?? '')) {
    try {
      execFileSync('git', ['cat-file', '-e', `${record.firstCommit}^{commit}`], {
        cwd: root,
        stdio: 'ignore',
      });
    } catch {
      errors.push(`PROV-COMMIT ${record.id}: firstCommit이 이 저장소의 commit이 아닙니다.`);
    }
  }
}

for (const path of binaries) {
  const record = records.get(path);
  if (!record) {
    errors.push(`PROV-UNREGISTERED ${path}: 추적 자산을 manifest에 등록하세요.`);
    continue;
  }
  const digest = createHash('sha256')
    .update(readFileSync(resolve(root, path)))
    .digest('hex');
  if (digest !== record.sha256) {
    errors.push(
      `PROV-HASH ${record.id} ${path}: expected ${record.sha256}, got ${digest}; 의도한 수정이면 hash와 수정 기록을 갱신하세요.`,
    );
  }
}

for (const path of records.keys()) {
  if (!binaries.includes(path)) {
    errors.push(`PROV-MISSING ${path}: manifest가 가리키는 추적 자산이 없습니다.`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    `자산 감사 통과: schema v${manifest.schemaVersion}, 등록된 추적 자산 ${binaries.length}개, 누락 0개${releaseMode ? ', release 규칙 적용' : ''}`,
  );
}
