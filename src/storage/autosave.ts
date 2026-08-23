import {
  validateLevelDocument,
  type LevelDocument,
  type ValidationIssue,
  type ValidationResult,
} from '../domain';
import type { LevelRepository } from './level-repository';
import type { StoredLevelRecord, ThumbnailMetadata } from './types';

export type AutosaveStatus =
  | { readonly state: 'idle' }
  | { readonly state: 'scheduled'; readonly revision: number }
  | { readonly state: 'saving'; readonly revision: number }
  | { readonly state: 'saved'; readonly revision: number; readonly savedAt: string }
  | { readonly state: 'error'; readonly revision: number; readonly error: unknown };

export interface AutosaveOptions {
  readonly delayMs?: number;
  readonly now?: () => string;
  readonly onStatusChange?: (status: AutosaveStatus) => void;
}

export interface ScheduleAutosaveOptions {
  readonly revision: number;
  readonly thumbnail?: ThumbnailMetadata;
}

interface PendingSave {
  readonly document: LevelDocument;
  readonly revision: number;
  readonly thumbnail?: ThumbnailMetadata;
}

/** Debounced, single-flight recovery draft writer. */
export class AutosaveController {
  private readonly delayMs: number;
  private readonly now: () => string;
  private readonly onStatusChange: ((status: AutosaveStatus) => void) | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private pending: PendingSave | undefined;
  private inFlight: Promise<StoredLevelRecord> | undefined;
  private disposed = false;
  private status: AutosaveStatus = { state: 'idle' };

  constructor(
    private readonly repository: LevelRepository,
    options: AutosaveOptions = {},
  ) {
    this.delayMs = options.delayMs ?? 750;
    if (!Number.isFinite(this.delayMs) || this.delayMs < 0) {
      throw new RangeError('Autosave delay must be a non-negative finite number');
    }
    this.now = options.now ?? (() => new Date().toISOString());
    this.onStatusChange = options.onStatusChange;
  }

  private emit(status: AutosaveStatus): void {
    this.status = status;
    try {
      this.onStatusChange?.(status);
    } catch {
      // Observer failures must never break persistence.
    }
  }

  getStatus(): AutosaveStatus {
    return this.status;
  }

  private queuedSave(): PendingSave | undefined {
    return this.pending;
  }

  schedule(document: LevelDocument, options: ScheduleAutosaveOptions): ValidationResult<true> {
    if (this.disposed) {
      return {
        ok: false,
        issues: [
          {
            path: '',
            code: 'invalid_value',
            message: 'Autosave controller has been disposed',
          },
        ],
      };
    }
    if (!Number.isSafeInteger(options.revision) || options.revision < 0) {
      const issues: ValidationIssue[] = [
        {
          path: '/revision',
          code: 'invalid_value',
          message: 'Revision must be a non-negative safe integer',
        },
      ];
      return { ok: false, issues };
    }
    const checked = validateLevelDocument(document);
    if (!checked.ok) return checked;
    this.pending = {
      document: checked.value,
      revision: options.revision,
      ...(options.thumbnail ? { thumbnail: options.thumbnail } : {}),
    };
    if (this.timer) clearTimeout(this.timer);
    this.emit({ state: 'scheduled', revision: options.revision });
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.flush().catch(() => {
        // `flush` emits the observable error status.
      });
    }, this.delayMs);
    return { ok: true, value: true, issues: [] };
  }

  async flush(): Promise<StoredLevelRecord | undefined> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    if (this.inFlight) {
      const record = await this.inFlight;
      return this.pending ? this.flush() : record;
    }
    const pending = this.pending;
    if (!pending) return undefined;
    this.pending = undefined;
    this.emit({ state: 'saving', revision: pending.revision });
    const save = this.repository.saveDraft(pending.document, {
      revision: pending.revision,
      savedAt: this.now(),
      ...(pending.thumbnail ? { thumbnail: pending.thumbnail } : {}),
    });
    this.inFlight = save;
    try {
      const record = await save;
      this.emit({ state: 'saved', revision: record.revision, savedAt: record.savedAt });
      return record;
    } catch (error) {
      this.emit({ state: 'error', revision: pending.revision, error });
      throw error;
    } finally {
      this.inFlight = undefined;
      const queued = this.queuedSave();
      if (queued && !this.disposed && !this.timer) {
        const nextRevision = queued.revision;
        this.emit({ state: 'scheduled', revision: nextRevision });
        this.timer = setTimeout(() => {
          this.timer = undefined;
          void this.flush().catch(() => {});
        }, this.delayMs);
      }
    }
  }

  cancel(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    this.pending = undefined;
    if (!this.inFlight) this.emit({ state: 'idle' });
  }

  dispose(): void {
    this.disposed = true;
    this.cancel();
  }
}
