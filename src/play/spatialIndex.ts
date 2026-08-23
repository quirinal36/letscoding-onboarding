import type { Aabb, Vec3 } from './physics';

export interface SpatialBounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

type PointXZ = Pick<Vec3, 'x' | 'z'>;

function overlaps2D(item: Aabb, bounds: SpatialBounds2D): boolean {
  return (
    item.min.x <= bounds.maxX &&
    item.max.x >= bounds.minX &&
    item.min.z <= bounds.maxZ &&
    item.max.z >= bounds.minZ
  );
}

/**
 * Static x/z broad-phase for level AABBs.
 *
 * Each collider is inserted into every uniform-grid cell it overlaps. Queries
 * still apply an exact 2D bounds check, so a caller receives a conservative,
 * de-duplicated candidate list in the same order as the source array.
 */
export class SpatialAabbIndex<Item extends Aabb = Aabb> {
  private readonly buckets = new Map<string, Item[]>();
  private readonly order = new Map<Item, number>();

  public constructor(
    items: readonly Item[],
    public readonly cellSize = 4,
  ) {
    if (!Number.isFinite(cellSize) || cellSize <= 0) {
      throw new RangeError('SpatialAabbIndex cellSize must be a positive finite number.');
    }

    items.forEach((item, index) => {
      this.order.set(item, index);
      this.forEachCell(
        {
          minX: Math.min(item.min.x, item.max.x),
          maxX: Math.max(item.min.x, item.max.x),
          minZ: Math.min(item.min.z, item.max.z),
          maxZ: Math.max(item.min.z, item.max.z),
        },
        (key) => {
          const bucket = this.buckets.get(key);
          if (bucket) bucket.push(item);
          else this.buckets.set(key, [item]);
        },
      );
    });
  }

  public query(bounds: Readonly<SpatialBounds2D>): Item[] {
    const normalized = {
      minX: Math.min(bounds.minX, bounds.maxX),
      maxX: Math.max(bounds.minX, bounds.maxX),
      minZ: Math.min(bounds.minZ, bounds.maxZ),
      maxZ: Math.max(bounds.minZ, bounds.maxZ),
    };
    const candidates = new Set<Item>();
    this.forEachCell(normalized, (key) => {
      for (const item of this.buckets.get(key) ?? []) {
        if (overlaps2D(item, normalized)) candidates.add(item);
      }
    });
    return [...candidates].sort(
      (left, right) => (this.order.get(left) ?? 0) - (this.order.get(right) ?? 0),
    );
  }

  public queryRadius(center: Readonly<PointXZ>, radius: number): Item[] {
    const safeRadius = Math.max(0, radius);
    return this.query({
      minX: center.x - safeRadius,
      maxX: center.x + safeRadius,
      minZ: center.z - safeRadius,
      maxZ: center.z + safeRadius,
    });
  }

  /** Returns every candidate that could intersect the segment in the x/z plane. */
  public querySegment(from: Readonly<PointXZ>, to: Readonly<PointXZ>, padding = 0): Item[] {
    const safePadding = Math.max(0, padding);
    return this.query({
      minX: Math.min(from.x, to.x) - safePadding,
      maxX: Math.max(from.x, to.x) + safePadding,
      minZ: Math.min(from.z, to.z) - safePadding,
      maxZ: Math.max(from.z, to.z) + safePadding,
    });
  }

  private forEachCell(bounds: SpatialBounds2D, visit: (key: string) => void): void {
    const minimumCellX = Math.floor(bounds.minX / this.cellSize);
    const maximumCellX = Math.floor(bounds.maxX / this.cellSize);
    const minimumCellZ = Math.floor(bounds.minZ / this.cellSize);
    const maximumCellZ = Math.floor(bounds.maxZ / this.cellSize);

    for (let cellX = minimumCellX; cellX <= maximumCellX; cellX += 1) {
      for (let cellZ = minimumCellZ; cellZ <= maximumCellZ; cellZ += 1) {
        visit(`${cellX}:${cellZ}`);
      }
    }
  }
}
