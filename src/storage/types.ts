import type { LevelDocument, UUID, ValidationIssue } from '../domain';

export const STORAGE_RECORD_VERSION = 1 as const;

export type ThumbnailMimeType = 'image/png' | 'image/jpeg' | 'image/webp';

/** Preview metadata; `dataUrl` is optional so callers may manage pixels elsewhere. */
export interface ThumbnailMetadata {
  readonly mimeType: ThumbnailMimeType;
  readonly width: number;
  readonly height: number;
  readonly byteLength: number;
  readonly capturedAt: string;
  readonly dataUrl?: string;
}

export interface StoredLevelRecord {
  readonly recordVersion: typeof STORAGE_RECORD_VERSION;
  readonly id: UUID;
  readonly document: LevelDocument;
  readonly revision: number;
  readonly savedAt: string;
  readonly thumbnail?: ThumbnailMetadata;
}

export interface SaveLevelOptions {
  readonly revision?: number;
  readonly savedAt?: string;
  readonly thumbnail?: ThumbnailMetadata;
}

export interface LevelSummary {
  readonly id: UUID;
  readonly name: string;
  readonly schemaVersion: number;
  readonly updatedAt: string;
  readonly savedAt: string;
  readonly revision: number;
  readonly entityCount: number;
  readonly thumbnail?: ThumbnailMetadata;
}

export type RecoveryReason = 'newer-autosave' | 'primary-invalid' | 'autosave-only';

/** Explicit result forces callers to handle missing and corrupt local data. */
export type RecoveryResult =
  | {
      readonly status: 'loaded';
      readonly record: StoredLevelRecord;
      readonly warnings: readonly ValidationIssue[];
    }
  | {
      readonly status: 'recovered';
      readonly record: StoredLevelRecord;
      readonly reason: RecoveryReason;
      readonly warnings: readonly ValidationIssue[];
    }
  | { readonly status: 'missing' }
  | {
      readonly status: 'corrupt';
      readonly issues: readonly ValidationIssue[];
    };

export interface ListLevelsResult {
  readonly levels: readonly LevelSummary[];
  readonly skipped: readonly CorruptLevelSummary[];
}

export interface CorruptLevelSummary {
  readonly key: string;
  readonly issues: readonly ValidationIssue[];
}

export interface RawLevelRecoveryExport {
  readonly format: 'pastel-park-raw-recovery-v1';
  readonly key: string;
  readonly exportedAt: string;
  readonly primary?: unknown;
  readonly autosave?: unknown;
}
