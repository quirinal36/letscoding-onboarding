/** JSON-safe primitive and container types used at persistence boundaries. */
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export interface JsonObject {
  readonly [key: string]: JsonValue;
}

declare const uuidBrand: unique symbol;

/** Canonical UUID string. Construct with `asUUID` or `createUUID`. */
export type UUID = string & { readonly [uuidBrand]: 'UUID' };

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Rotation is expressed in degrees. Scale components must be positive. */
export interface Transform {
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly scale: Vec3;
}

export type MaterialStyle =
  'matte' | 'soft-plastic' | 'wood' | 'stone' | 'metal' | 'glass' | 'emissive';

export interface EntityAppearance {
  /** Six-digit sRGB hex color (`#rrggbb`). */
  readonly color: string;
  readonly material: MaterialStyle;
  readonly opacity: number;
  readonly roughness: number;
  readonly metalness: number;
  readonly emissiveColor?: string;
  readonly emissiveIntensity?: number;
}

interface EntityBase<Type extends string, Params> {
  readonly id: UUID;
  readonly type: Type;
  readonly name: string;
  readonly transform: Transform;
  readonly params: Params;
  readonly appearance: EntityAppearance;
  readonly parentId?: UUID;
  readonly order: number;
  readonly visible: boolean;
  readonly locked: boolean;
  readonly collision?: {
    readonly enabled: boolean;
  };
}

export type GroundEntity = EntityBase<
  'ground',
  {
    readonly width: number;
    readonly depth: number;
    readonly height: number;
    readonly cornerRadius: number;
  }
>;

export type PathEntity = EntityBase<
  'path',
  {
    readonly width: number;
    readonly length: number;
    readonly thickness: number;
    readonly cornerRadius: number;
  }
>;

export type PlatformEntity = EntityBase<
  'platform',
  {
    readonly width: number;
    readonly depth: number;
    readonly height: number;
    readonly cornerRadius: number;
  }
>;

export type SlopeEntity = EntityBase<
  'slope',
  {
    readonly width: number;
    readonly length: number;
    readonly rise: number;
  }
>;

export type RailingEntity = EntityBase<
  'railing',
  {
    readonly length: number;
    readonly height: number;
    readonly postSpacing: number;
  }
>;

export type PlantSpecies = 'round-tree' | 'cone-tree' | 'shrub' | 'flower-cluster' | 'grass-tuft';

export type PlantEntity = EntityBase<
  'plant',
  {
    readonly species: PlantSpecies;
    readonly canopyScale: number;
    readonly variation: number;
  }
>;

export type LightStyle = 'lamp-post' | 'bollard' | 'string-light';

export type LightEntity = EntityBase<
  'light',
  {
    readonly style: LightStyle;
    readonly intensity: number;
    readonly range: number;
    readonly castShadow: boolean;
  }
>;

export type SeatingStyle = 'bench' | 'picnic-table' | 'stool';

export type SeatingEntity = EntityBase<
  'seating',
  {
    readonly style: SeatingStyle;
    readonly seats: number;
  }
>;

export type DecorationStyle = 'fountain' | 'sign' | 'bin' | 'planter' | 'arch';

export type DecorationEntity = EntityBase<
  'decoration',
  {
    readonly style: DecorationStyle;
    readonly variant: number;
  }
>;

/** Every placeable module in the pastel toy park. Narrow on `type`. */
export type ParkEntity =
  | GroundEntity
  | PathEntity
  | PlatformEntity
  | SlopeEntity
  | RailingEntity
  | PlantEntity
  | LightEntity
  | SeatingEntity
  | DecorationEntity;

export type EntityType = ParkEntity['type'];

export interface LevelMetadata {
  readonly id: UUID;
  readonly name: string;
  readonly description: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly author: string;
  readonly tags: readonly string[];
}

export type EnvironmentPreset = 'pastel-day' | 'peach-sunset' | 'mint-morning' | 'lavender-evening';

export interface LevelEnvironment {
  readonly preset: EnvironmentPreset;
  readonly skyColor: string;
  readonly groundColor: string;
  readonly ambientIntensity: number;
  readonly sun: {
    readonly color: string;
    readonly intensity: number;
    readonly rotation: Vec3;
  };
  readonly fog: {
    readonly enabled: boolean;
    readonly color: string;
    readonly near: number;
    readonly far: number;
  };
}

export interface SpawnPoint {
  readonly position: Vec3;
  /** Player facing, in degrees around the vertical axis. */
  readonly yaw: number;
}

export const CURRENT_SCHEMA_VERSION = 1 as const;

/** Canonical, persisted M1 level schema. */
export interface LevelDocument {
  readonly schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  readonly metadata: LevelMetadata;
  readonly environment: LevelEnvironment;
  readonly spawn: SpawnPoint;
  readonly entities: readonly ParkEntity[];
}

export interface ValidationIssue {
  /** JSON Pointer path, with an empty string denoting the document root. */
  readonly path: string;
  readonly code:
    | 'invalid_type'
    | 'invalid_value'
    | 'missing_value'
    | 'duplicate_id'
    | 'dangling_reference'
    | 'cycle'
    | 'unsupported_version'
    | 'limit_exceeded'
    | 'unsafe_key'
    | 'invalid_json';
  readonly message: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T; readonly issues: readonly [] }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };

export type MigrationResult =
  | {
      readonly ok: true;
      readonly value: LevelDocument;
      readonly fromVersion: number;
      readonly toVersion: typeof CURRENT_SCHEMA_VERSION;
      readonly applied: readonly string[];
    }
  | {
      readonly ok: false;
      readonly issues: readonly ValidationIssue[];
      readonly fromVersion?: number;
    };
