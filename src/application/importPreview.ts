import { importLevelFromJson } from '../storage';

export type ImportPreview =
  | { readonly ok: false; readonly message: string }
  | {
      readonly ok: true;
      readonly name: string;
      readonly entityCount: number;
      readonly fromVersion: number;
      readonly toVersion: number;
      readonly migrations: readonly string[];
      readonly confirmation: string;
    };

export function createImportPreview(json: string): ImportPreview {
  const imported = importLevelFromJson(json);
  if (!imported.ok) {
    return { ok: false, message: imported.issues[0]?.message ?? '가져올 수 없는 문서입니다.' };
  }
  const name = imported.document.metadata.name;
  const entityCount = imported.document.entities.length;
  const toVersion = imported.document.schemaVersion;
  const versionSummary = imported.migrations.length
    ? `스키마 v${imported.fromVersion} → v${toVersion} 변환 ${imported.migrations.length}단계`
    : `스키마 v${toVersion}, 변환 없음`;
  return {
    ok: true,
    name,
    entityCount,
    fromVersion: imported.fromVersion,
    toVersion,
    migrations: imported.migrations,
    confirmation: `“${name}”을 가져올까요?\n${entityCount}개 모듈 · ${versionSummary}\n현재 프로젝트와 별도의 복사본으로 저장됩니다.`,
  };
}
