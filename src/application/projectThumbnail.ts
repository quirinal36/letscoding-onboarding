import type { LevelDocument, ParkEntity } from '../domain';
import { createCanvasThumbnail } from '../platform';
import type { ThumbnailMetadata } from '../storage';

const WIDTH = 960;
const HEIGHT = 540;
const WORLD_SCALE = 23;

function moduleFootprint(entity: ParkEntity): readonly [number, number] {
  switch (entity.type) {
    case 'ground':
    case 'platform':
      return [entity.params.width, entity.params.depth];
    case 'path':
      return [entity.params.width, entity.params.length];
    case 'slope':
      return [entity.params.width, entity.params.length];
    case 'railing':
      return [entity.params.length, 0.22];
    case 'plant': {
      const diameter = entity.params.canopyScale * 1.45;
      return [diameter, diameter];
    }
    case 'light':
      return [0.42, 0.42];
    case 'seating':
      return [entity.params.style === 'picnic-table' ? 2.2 : 1.7, 0.72];
    case 'decoration':
      return [
        entity.params.style === 'fountain' ? 2.1 : 0.9,
        entity.params.style === 'fountain' ? 2.1 : 0.9,
      ];
  }
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const safeRadius = Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  context.lineTo(x + width, y + height - safeRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  context.lineTo(x + safeRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  context.lineTo(x, y + safeRadius);
  context.quadraticCurveTo(x, y, x + safeRadius, y);
  context.closePath();
}

/** Creates a deterministic gallery preview without reading the WebGL drawing buffer. */
export function createProjectThumbnail(level: LevelDocument): ThumbnailMetadata | undefined {
  if (typeof document === 'undefined') return undefined;
  try {
    const source = document.createElement('canvas');
    source.width = WIDTH;
    source.height = HEIGHT;
    const context = source.getContext('2d', { alpha: false });
    if (!context) return undefined;

    const sky = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
    sky.addColorStop(0, level.environment.skyColor);
    sky.addColorStop(1, '#fffaf2');
    context.fillStyle = sky;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.save();
    context.translate(WIDTH / 2, HEIGHT / 2 - 16);
    context.transform(1, -0.18, 0.46, 0.72, 0, 0);
    for (const entity of [...level.entities].sort((a, b) => a.order - b.order)) {
      if (!entity.visible) continue;
      const [worldWidth, worldDepth] = moduleFootprint(entity);
      const width = Math.max(8, worldWidth * WORLD_SCALE * entity.transform.scale.x);
      const depth = Math.max(8, worldDepth * WORLD_SCALE * entity.transform.scale.z);
      context.save();
      context.translate(
        entity.transform.position.x * WORLD_SCALE,
        entity.transform.position.z * WORLD_SCALE,
      );
      context.rotate((-entity.transform.rotation.y * Math.PI) / 180);
      context.fillStyle = entity.appearance.color;
      context.strokeStyle = 'rgba(72, 58, 46, 0.16)';
      context.lineWidth = 2;
      context.shadowColor = 'rgba(59, 50, 43, 0.14)';
      context.shadowBlur = entity.type === 'ground' ? 2 : 9;
      context.shadowOffsetY = entity.type === 'ground' ? 2 : 6;
      if (
        entity.type === 'plant' ||
        entity.type === 'light' ||
        (entity.type === 'decoration' && entity.params.style === 'fountain')
      ) {
        context.beginPath();
        context.ellipse(0, 0, width / 2, depth / 2, 0, 0, Math.PI * 2);
      } else {
        roundedRect(context, -width / 2, -depth / 2, width, depth, Math.min(15, depth / 3));
      }
      context.fill();
      context.shadowColor = 'transparent';
      context.stroke();
      context.restore();
    }
    context.restore();

    const footer = context.createLinearGradient(0, HEIGHT - 100, 0, HEIGHT);
    footer.addColorStop(0, 'rgba(255, 253, 248, 0)');
    footer.addColorStop(0.42, 'rgba(255, 253, 248, 0.9)');
    footer.addColorStop(1, '#fffdf8');
    context.fillStyle = footer;
    context.fillRect(0, HEIGHT - 100, WIDTH, 100);
    context.fillStyle = '#34312f';
    context.font = '700 28px system-ui, sans-serif';
    context.fillText(level.metadata.name, 34, HEIGHT - 30, WIDTH - 230);
    context.fillStyle = '#756f69';
    context.font = '600 18px system-ui, sans-serif';
    context.textAlign = 'right';
    context.fillText(`${level.entities.length}개 모듈`, WIDTH - 34, HEIGHT - 32);

    const result = createCanvasThumbnail(source);
    return result.ok ? result.thumbnail : undefined;
  } catch {
    return undefined;
  }
}
