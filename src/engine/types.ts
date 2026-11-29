export type CategoryId =
  | 'land'
  | 'liquids'
  | 'life'
  | 'powders'
  | 'solids'
  | 'energy'
  | 'weapons'
  | 'gases'
  | 'food'
  | 'machines'
  | 'special'
  | 'periodic';

export type ToolId =
  | 'draw'
  | 'erase'
  | 'drag'
  | 'pick'
  | 'mix'
  | 'heat'
  | 'cool'
  | 'lookup'
  | 'shock'
  | 'paint'
  | 'smash'
  | 'gravity';

export type MatterState = 'solid' | 'powder' | 'liquid' | 'gas' | 'energy';

export type PeriodicCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'halogen'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export type BrushShape = 'circle' | 'square' | 'spray';
export type QualityPreset = 'auto' | 'low' | 'balanced' | 'ultra';

export interface ElementDef {
  id: number;
  key: string;
  name: string;
  symbol?: string;
  atomicNumber?: number;
  atomicMass?: number;
  group?: number;
  period?: number;
  periodicCategory?: PeriodicCategory;
  category: CategoryId;
  state: MatterState;
  color: string;
  /** RGB tuple precomputed for zero-GC framebuffer writes */
  rgb: [number, number, number];
  /** Variation amplitude for natural visual texture */
  colorVariance: number;
  /** Density in g/cm³ (liquids/powders/gases displace lighter materials) */
  density: number;
  /** Default spawn temperature in °C */
  defaultTemp: number;
  /** Melting point in °C (undefined if non-melting) */
  meltC?: number;
  /** Boiling point in °C (undefined if non-boiling) */
  boilC?: number;
  /** Thermal conductivity 0..1 */
  conductivity: number;
  /** Viscosity 0..1 (higher = slower liquid spread) */
  viscosity?: number;
  /** Whether a solid can be shattered by Smash or explosions */
  brittle?: boolean;
  /** Whether a solid falls as a rigid grain/block or stays anchored */
  immovable?: boolean;
  /** Electrical conductivity 0..1 */
  electricConductivity?: number;
  /** Flammable threshold °C */
  flammableTemp?: number;
  /** Radioactive emission intensity 0..1 */
  radioactive?: number;
  /** Chemical reactivity profile for periodic & compound reactions */
  reactivity?: 'alkali' | 'alkaline' | 'acid' | 'base' | 'oxidizer' | 'fuel' | 'explosive' | 'noble' | 'cryo' | 'water' | 'metal' | 'organic';
  /** Emissive glow intensity 0..1 */
  glow?: number;
  description: string;
}

export interface GravityWell {
  id: string;
  /** Normalized grid coordinates 0..width, 0..height */
  x: number;
  y: number;
  /** Positive = attractor, negative = repulsor (range -60 to +60) */
  strength: number;
  radius: number;
  label: string;
}

export interface TelemetrySample {
  tick: number;
  timestampMs: number;
  elapsedSec: number;
  totalParticles: number;
  tps: number;
  avgTempC: number;
  minTempC: number;
  maxTempC: number;
  kineticEnergyJ: number;
  meanSpeed: number;
  reactionsPerSec: number;
  totalReactions: number;
  gravityX: number;
  gravityY: number;
  gravityWellsCount: number;
  solidCount: number;
  powderCount: number;
  liquidCount: number;
  gasCount: number;
  energyCount: number;
  topElements: Array<{
    id: number;
    name: string;
    symbol?: string;
    color: string;
    count: number;
    state: MatterState;
  }>;
}

export interface CellInspection {
  gridX: number;
  gridY: number;
  element: ElementDef | null;
  tempC: number;
  vx: number;
  vy: number;
  gx: number;
  gy: number;
  charged: number;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  accent: string;
}

export interface ToolMeta {
  id: ToolId;
  label: string;
  shortcut: string;
  accent: string;
  description: string;
}
