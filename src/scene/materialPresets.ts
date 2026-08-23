import type { EntityAppearance, MaterialStyle } from '../domain';

export interface MaterialRenderPreset {
  readonly roughness: number;
  readonly metalness: number;
  readonly opacity: number;
  readonly emissive: boolean;
}

export const MATERIAL_RENDER_PRESETS = Object.freeze({
  matte: { roughness: 0.9, metalness: 0, opacity: 1, emissive: false },
  'soft-plastic': { roughness: 0.68, metalness: 0, opacity: 1, emissive: false },
  wood: { roughness: 0.82, metalness: 0, opacity: 1, emissive: false },
  stone: { roughness: 0.96, metalness: 0, opacity: 1, emissive: false },
  metal: { roughness: 0.38, metalness: 0.72, opacity: 1, emissive: false },
  glass: { roughness: 0.14, metalness: 0.04, opacity: 0.48, emissive: false },
  emissive: { roughness: 0.42, metalness: 0, opacity: 1, emissive: true },
} satisfies Readonly<Record<MaterialStyle, MaterialRenderPreset>>);

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export interface ResolvedEntityMaterial {
  readonly color: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly opacity: number;
  readonly emissiveColor: string;
  readonly emissiveIntensity: number;
}

/** Resolves the semantic material style while retaining bounded user fine tuning. */
export function resolveEntityMaterial(appearance: EntityAppearance): ResolvedEntityMaterial {
  const preset = MATERIAL_RENDER_PRESETS[appearance.material];
  return {
    color: appearance.color,
    roughness: clamp01(preset.roughness * 0.65 + appearance.roughness * 0.35),
    metalness:
      appearance.material === 'metal'
        ? Math.max(preset.metalness, clamp01(appearance.metalness))
        : clamp01(preset.metalness + appearance.metalness * 0.25),
    opacity:
      appearance.material === 'glass'
        ? Math.min(preset.opacity, clamp01(appearance.opacity))
        : clamp01(appearance.opacity),
    emissiveColor: preset.emissive ? (appearance.emissiveColor ?? appearance.color) : '#000000',
    emissiveIntensity: preset.emissive ? (appearance.emissiveIntensity ?? 0.8) : 0,
  };
}

/** Produces an atomic Inspector patch with a visibly distinct PBR baseline. */
export function appearancePatchForMaterial(
  material: MaterialStyle,
): Pick<EntityAppearance, 'material' | 'roughness' | 'metalness' | 'opacity'> &
  Partial<Pick<EntityAppearance, 'emissiveColor' | 'emissiveIntensity'>> {
  const preset = MATERIAL_RENDER_PRESETS[material];
  return {
    material,
    roughness: preset.roughness,
    metalness: preset.metalness,
    opacity: preset.opacity,
    ...(preset.emissive ? { emissiveColor: '#fff1a8', emissiveIntensity: 0.9 } : {}),
  };
}
