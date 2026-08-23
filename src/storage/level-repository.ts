import {
  CURRENT_SCHEMA_VERSION,
  migrateLevelDocument,
  validateLevelDocument,
  type LevelDocument,
  type UUID,
  type ValidationIssue,
  type ValidationResult,
} from '../domain';
import type { StorageAdapter } from './adapter';
import {
  STORAGE_RECORD_VERSION,
  type LevelSummary,
  type ListLevelsResult,
  type RecoveryResult,
  type RawLevelRecoveryExport,
  type SaveLevelOptions,
  type StoredLevelRecord,
  type ThumbnailMetadata,
} from './types';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function issue(path: string, message: string): ValidationIssue {
  return { path, code: 'invalid_value', message };
}

function validateThumbnail(value: unknown): ValidationResult<ThumbnailMetadata> {
  if (!isRecord(value)) {
    return { ok: false, issues: [issue('/thumbnail', 'Thumbnail metadata must be an object')] };
  }
  const issues: ValidationIssue[] = [];
  const mimeTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (typeof value.mimeType !== 'string' || !mimeTypes.includes(value.mimeType)) {
    issues.push(issue('/thumbnail/mimeType', 'Unsupported thumbnail MIME type'));
  }
  for (const field of ['width', 'height', 'byteLength'] as const) {
    const number = value[field];
    const maximum = field === 'byteLength' ? 5_000_000 : 8_192;
    if (typeof number !== 'number' || !Number.isInteger(number) || number < 0 || number > maximum) {
      issues.push(issue(`/thumbnail/${field}`, `${field} is outside the allowed range`));
    }
  }
  if (typeof value.capturedAt !== 'string' || !Number.isFinite(Date.parse(value.capturedAt))) {
    issues.push(issue('/thumbnail/capturedAt', 'Expected an ISO date string'));
  }
  if (
    value.dataUrl !== undefined &&
    (typeof value.dataUrl !== 'string' ||
      !/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value.dataUrl) ||
      value.dataUrl.length > 7_000_000)
  ) {
    issues.push(issue('/thumbnail/dataUrl', 'Invalid or oversized thumbnail data URL'));
  }
  if (issues.length > 0) return { ok: false, issues };
  return {
    ok: true,
    value: {
      mimeType: value.mimeType as ThumbnailMetadata['mimeType'],
      width: value.width as number,
      height: value.height as number,
      byteLength: value.byteLength as number,
      capturedAt: value.capturedAt as string,
      ...(typeof value.dataUrl === 'string' ? { dataUrl: value.dataUrl } : {}),
    },
    issues: [],
  };
}

function validateStoredRecord(
  value: unknown,
  expectedId: string,
): ValidationResult<StoredLevelRecord> {
  if (!isRecord(value)) {
    return { ok: false, issues: [issue('', 'Stored level record must be an object')] };
  }
  const issues: ValidationIssue[] = [];
  if (value.recordVersion !== STORAGE_RECORD_VERSION) {
    issues.push(issue('/recordVersion', 'Unsupported storage record version'));
  }
  const migrated = migrateLevelDocument(value.document);
  if (!migrated.ok) issues.push(...migrated.issues);
  const id = migrated.ok ? migrated.value.metadata.id : undefined;
  if (typeof value.id !== 'string' || value.id !== id || value.id !== expectedId) {
    issues.push(issue('/id', 'Storage key, record id, and document id must match'));
  }
  if (
    typeof value.revision !== 'number' ||
    !Number.isSafeInteger(value.revision) ||
    value.revision < 0
  ) {
    issues.push(issue('/revision', 'Revision must be a non-negative safe integer'));
  }
  if (typeof value.savedAt !== 'string' || !Number.isFinite(Date.parse(value.savedAt))) {
    issues.push(issue('/savedAt', 'Expected an ISO date string'));
  }
  const checkedThumbnail =
    value.thumbnail === undefined ? undefined : validateThumbnail(value.thumbnail);
  if (checkedThumbnail && !checkedThumbnail.ok) issues.push(...checkedThumbnail.issues);

  if (issues.length > 0 || !migrated.ok) return { ok: false, issues };
  return {
    ok: true,
    value: {
      recordVersion: STORAGE_RECORD_VERSION,
      id: migrated.value.metadata.id,
      document: migrated.value,
      revision: value.revision as number,
      savedAt: value.savedAt as string,
      ...(checkedThumbnail?.ok ? { thumbnail: checkedThumbnail.value } : {}),
    },
    issues: [],
  };
}

function invalidRecordIssues(
  source: 'primary' | 'autosave',
  issues: readonly ValidationIssue[],
): ValidationIssue[] {
  return issues.map((item) => ({
    ...item,
    path: `/${source}${item.path}`,
  }));
}

function isDraftNewer(draft: StoredLevelRecord, primary: StoredLevelRecord): boolean {
  if (draft.revision !== primary.revision) return draft.revision > primary.revision;
  return Date.parse(draft.savedAt) > Date.parse(primary.savedAt);
}

function migrationWarning(source: 'primary' | 'autosave', raw: unknown): ValidationIssue[] {
  if (!isRecord(raw) || !isRecord(raw.document)) return [];
  const fromVersion = raw.document.schemaVersion;
  if (
    typeof fromVersion !== 'number' ||
    !Number.isInteger(fromVersion) ||
    fromVersion === CURRENT_SCHEMA_VERSION
  ) {
    return [];
  }
  return [
    {
      path: `/${source}/document/schemaVersion`,
      code: 'invalid_value',
      message: `프로젝트 문서를 스키마 v${fromVersion}에서 v${CURRENT_SCHEMA_VERSION}(으)로 변환했습니다. 원본 저장 레코드는 변경하지 않았습니다.`,
    },
  ];
}

export class InvalidLevelDocumentError extends Error {
  readonly name = 'InvalidLevelDocumentError';

  constructor(readonly issues: readonly ValidationIssue[]) {
    super(
      `Level document failed validation (${issues.length} issue${issues.length === 1 ? '' : 's'})`,
    );
  }
}

export class LevelRepository {
  constructor(private readonly adapter: StorageAdapter) {}

  private makeRecord(document: LevelDocument, options: SaveLevelOptions): StoredLevelRecord {
    const checked = validateLevelDocument(document);
    if (!checked.ok) throw new InvalidLevelDocumentError(checked.issues);
    const revision = options.revision ?? 0;
    if (!Number.isSafeInteger(revision) || revision < 0) {
      throw new RangeError('revision must be a non-negative safe integer');
    }
    const savedAt = options.savedAt ?? new Date().toISOString();
    if (!Number.isFinite(Date.parse(savedAt)))
      throw new TypeError('savedAt must be an ISO date string');
    const checkedThumbnail =
      options.thumbnail === undefined ? undefined : validateThumbnail(options.thumbnail);
    if (checkedThumbnail && !checkedThumbnail.ok) {
      throw new InvalidLevelDocumentError(checkedThumbnail.issues);
    }
    return {
      recordVersion: STORAGE_RECORD_VERSION,
      id: checked.value.metadata.id,
      document: checked.value,
      revision,
      savedAt,
      ...(checkedThumbnail?.ok ? { thumbnail: checkedThumbnail.value } : {}),
    };
  }

  /** Commits a manual save and clears its superseded autosave draft. */
  async save(document: LevelDocument, options: SaveLevelOptions = {}): Promise<StoredLevelRecord> {
    const record = this.makeRecord(document, options);
    await this.adapter.applyAtomically([
      { type: 'put', store: 'levels', key: record.id, value: record },
      { type: 'delete', store: 'recovery', key: record.id },
    ]);
    return record;
  }

  /** Writes a recovery-only draft; it does not overwrite the last explicit save. */
  async saveDraft(
    document: LevelDocument,
    options: SaveLevelOptions = {},
  ): Promise<StoredLevelRecord> {
    const record = this.makeRecord(document, options);
    await this.adapter.put('recovery', record.id, record);
    return record;
  }

  async load(id: UUID): Promise<RecoveryResult> {
    const [rawPrimary, rawDraft] = await Promise.all([
      this.adapter.get('levels', id),
      this.adapter.get('recovery', id),
    ]);
    if (rawPrimary === undefined && rawDraft === undefined) return { status: 'missing' };

    const primary = rawPrimary === undefined ? undefined : validateStoredRecord(rawPrimary, id);
    const draft = rawDraft === undefined ? undefined : validateStoredRecord(rawDraft, id);
    const warnings = [
      ...(primary && !primary.ok ? invalidRecordIssues('primary', primary.issues) : []),
      ...(draft && !draft.ok ? invalidRecordIssues('autosave', draft.issues) : []),
      ...(primary?.ok ? migrationWarning('primary', rawPrimary) : []),
      ...(draft?.ok ? migrationWarning('autosave', rawDraft) : []),
    ];

    if (draft?.ok && (!primary || !primary.ok)) {
      return {
        status: 'recovered',
        record: draft.value,
        reason: rawPrimary === undefined ? 'autosave-only' : 'primary-invalid',
        warnings,
      };
    }
    if (primary?.ok && draft?.ok && isDraftNewer(draft.value, primary.value)) {
      return {
        status: 'recovered',
        record: draft.value,
        reason: 'newer-autosave',
        warnings,
      };
    }
    if (primary?.ok) {
      return { status: 'loaded', record: primary.value, warnings };
    }
    return { status: 'corrupt', issues: warnings };
  }

  /** Promotes whichever valid version `load` selects, then removes the draft. */
  async commitRecovery(id: UUID): Promise<RecoveryResult> {
    const result = await this.load(id);
    if (result.status !== 'loaded' && result.status !== 'recovered') return result;
    await this.adapter.applyAtomically([
      { type: 'put', store: 'levels', key: id, value: result.record },
      { type: 'delete', store: 'recovery', key: id },
    ]);
    return { status: 'loaded', record: result.record, warnings: result.warnings };
  }

  async discardRecovery(id: UUID): Promise<void> {
    await this.adapter.delete('recovery', id);
  }

  /** Exports untouched storage values for support/recovery without promoting or deleting either copy. */
  async exportRaw(key: string, exportedAt = new Date().toISOString()): Promise<string | null> {
    const [primary, autosave] = await Promise.all([
      this.adapter.get('levels', key),
      this.adapter.get('recovery', key),
    ]);
    if (primary === undefined && autosave === undefined) return null;
    const payload: RawLevelRecoveryExport = {
      format: 'pastel-park-raw-recovery-v1',
      key,
      exportedAt,
      ...(primary !== undefined ? { primary } : {}),
      ...(autosave !== undefined ? { autosave } : {}),
    };
    return JSON.stringify(payload, null, 2);
  }

  async delete(id: UUID): Promise<void> {
    await this.adapter.applyAtomically([
      { type: 'delete', store: 'levels', key: id },
      { type: 'delete', store: 'recovery', key: id },
    ]);
  }

  async list(): Promise<ListLevelsResult> {
    const entries = await this.adapter.list('levels');
    const levels: LevelSummary[] = [];
    const skipped: ListLevelsResult['skipped'][number][] = [];
    for (const entry of entries) {
      const checked = validateStoredRecord(entry.value, entry.key);
      if (!checked.ok) {
        skipped.push({ key: entry.key, issues: checked.issues });
        continue;
      }
      const record = checked.value;
      levels.push({
        id: record.id,
        name: record.document.metadata.name,
        schemaVersion: record.document.schemaVersion,
        updatedAt: record.document.metadata.updatedAt,
        savedAt: record.savedAt,
        revision: record.revision,
        entityCount: record.document.entities.length,
        ...(record.thumbnail ? { thumbnail: record.thumbnail } : {}),
      });
    }
    levels.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
    return { levels, skipped };
  }

  close(): void {
    this.adapter.close();
  }
}
