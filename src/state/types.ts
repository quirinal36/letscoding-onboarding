import type {
  LevelDocument,
  LevelEnvironment,
  ParkEntity,
  SpawnPoint,
  UUID,
  ValidationIssue,
  Vec3,
} from '../domain';

export type EditorTool = 'select' | 'move' | 'rotate' | 'scale' | 'paint' | 'place' | 'erase';

export interface EditorSelection {
  readonly ids: readonly UUID[];
  readonly primaryId?: UUID;
}

export interface EditorViewportState {
  readonly cameraTarget: Vec3;
  readonly distance: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly gridVisible: boolean;
  readonly snapEnabled: boolean;
  readonly snapSize: number;
}

/** UI-only authoring state. Only `document` crosses the persistence boundary. */
export interface EditorState {
  readonly mode: 'editor';
  readonly document: LevelDocument;
  readonly revision: number;
  readonly lastSavedRevision: number;
  readonly selection: EditorSelection;
  readonly activeTool: EditorTool;
  readonly viewport: EditorViewportState;
  readonly history: {
    readonly undoCount: number;
    readonly redoCount: number;
  };
  readonly saveStatus: 'clean' | 'dirty' | 'saving' | 'error';
  readonly saveError: string | undefined;
}

export interface RuntimeLevelSnapshot {
  readonly documentId: UUID;
  readonly sourceRevision: number;
  readonly environment: LevelEnvironment;
  readonly spawn: SpawnPoint;
  readonly entities: readonly ParkEntity[];
}

export interface RuntimePlayerState {
  readonly position: Vec3;
  readonly yaw: number;
  readonly velocity: Vec3;
  readonly grounded: boolean;
}

/** Immutable play snapshot; editor selection/history/tool state cannot leak in. */
export interface RuntimeState {
  readonly mode: 'runtime';
  readonly level: RuntimeLevelSnapshot;
  readonly player: RuntimePlayerState;
  readonly startedAt: string;
  readonly paused: boolean;
}

export type ApplicationState = EditorState | RuntimeState;

export type EnterRuntimeResult =
  | { readonly ok: true; readonly state: RuntimeState }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };
