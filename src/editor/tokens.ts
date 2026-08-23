/**
 * Pastel Toy Kit design tokens deliberately use semantic names. Renderers may
 * translate these into engine-specific materials without leaking that concern
 * into editor state.
 */
export const PASTEL_TOY_PALETTE = {
  mint: '#AEE8D2',
  grass: '#C8EDB7',
  peach: '#FFC8AE',
  coral: '#FF9F9C',
  lemon: '#FFE899',
  lavender: '#CFC4F5',
  sky: '#B8DDF5',
  cream: '#FFF4DB',
  cocoa: '#A97967',
  ink: '#514D68',
} as const;

export type PastelColorToken = keyof typeof PASTEL_TOY_PALETTE;

export const PASTEL_TOY_MATERIALS = {
  'mint-matte': {
    color: 'mint',
    roughness: 0.88,
    metalness: 0,
    finish: 'matte',
  },
  'grass-matte': {
    color: 'grass',
    roughness: 0.92,
    metalness: 0,
    finish: 'matte',
  },
  'peach-rubber': {
    color: 'peach',
    roughness: 0.72,
    metalness: 0,
    finish: 'soft-touch',
  },
  'coral-rubber': {
    color: 'coral',
    roughness: 0.7,
    metalness: 0,
    finish: 'soft-touch',
  },
  'lemon-glow': {
    color: 'lemon',
    roughness: 0.46,
    metalness: 0,
    finish: 'glow',
  },
  'lavender-matte': {
    color: 'lavender',
    roughness: 0.84,
    metalness: 0,
    finish: 'matte',
  },
  'sky-matte': {
    color: 'sky',
    roughness: 0.84,
    metalness: 0,
    finish: 'matte',
  },
  'cream-ceramic': {
    color: 'cream',
    roughness: 0.62,
    metalness: 0,
    finish: 'satin',
  },
} as const;

export type PastelMaterialToken = keyof typeof PASTEL_TOY_MATERIALS;

export const PASTEL_TOY_SHAPES = {
  ground: 'rounded-tile',
  path: 'capsule-plank',
  platform: 'stacked-block',
  ramp: 'soft-wedge',
  rail: 'bead-rail',
  plant: 'lollipop-foliage',
  light: 'candy-lamp',
  bench: 'toy-bench',
} as const;

export type PastelShapeToken = (typeof PASTEL_TOY_SHAPES)[keyof typeof PASTEL_TOY_SHAPES];

export interface PastelMaterialStyle {
  color: PastelColorToken;
  roughness: number;
  metalness: number;
  finish: 'matte' | 'soft-touch' | 'glow' | 'satin';
}

export function resolvePastelMaterial(token: PastelMaterialToken): PastelMaterialStyle {
  return { ...PASTEL_TOY_MATERIALS[token] };
}
