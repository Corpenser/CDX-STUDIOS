import {
  AnimalMotionMode,
  CreatureContext,
  CreatureEngine,
  CreatureOutcome,
  PlantStage,
  unpackAnimalMode,
  unpackPlantStage,
} from './creatureEngine';
import { getElementId } from './elements';

export interface PlantGrowthIntervalConfig {
  /** Base interval in simulation ticks between growth state evaluations */
  baseTicks: number;
  /** Multiplier when hydrated by Water or illuminated by GodRay/Light/Bless (< 1 = faster) */
  boostFactor: number;
  /** Minimum clamped interval in ticks */
  minTicks: number;
}

export interface AnimalVelocityProfile {
  /** Nominal horizontal cruise velocity (grid cells/tick scale) */
  cruiseVx: number;
  /** Nominal vertical cruising/swooping amplitude */
  cruiseVy: number;
  /** Ballistic leap horizontal velocity (for hoppers & jumpers) */
  leapVx: number;
  /** Ballistic leap vertical velocity (negative = upward impulse) */
  leapVy: number;
  /** Smooth exponential velocity damping between locomotion impulses */
  drag: number;
  /** Minimum ticks between full active locomotion impulses */
  stepInterval: number;
}

export interface LifecycleTransitionStats {
  tick: number;
  plantEvaluations: number;
  plantGrowthOps: number;
  plantStateTransitions: number;
  animalSteps: number;
  animalStateTransitions: number;
  velocityUpdates: number;
  matureFastSkips: number;
}

const DEFAULT_PLANT_INTERVAL: PlantGrowthIntervalConfig = {
  baseTicks: 10,
  boostFactor: 0.45,
  minTicks: 2,
};

const DEFAULT_ANIMAL_VELOCITY: AnimalVelocityProfile = {
  cruiseVx: 1.0,
  cruiseVy: 0.6,
  leapVx: 1.4,
  leapVy: -1.8,
  drag: 0.85,
  stepInterval: 1,
};

// Pre-resolved element IDs for O(1) growth-interval & velocity profile lookup
const PLANT_INTERVAL_TABLE: Array<PlantGrowthIntervalConfig | undefined> = [];
const ANIMAL_VELOCITY_TABLE: Array<AnimalVelocityProfile | undefined> = [];

function registerPlantInterval(key: string, cfg: PlantGrowthIntervalConfig): void {
  const id = getElementId(key);
  if (id > 0) PLANT_INTERVAL_TABLE[id] = cfg;
}

function registerAnimalVelocity(key: string, profile: AnimalVelocityProfile): void {
  const id = getElementId(key);
  if (id > 0) ANIMAL_VELOCITY_TABLE[id] = profile;
}

// Species-specific botanical growth intervals (in ticks)
registerPlantInterval('bamboo_plant', { baseTicks: 4, boostFactor: 0.5, minTicks: 1 });
registerPlantInterval('sapling', { baseTicks: 6, boostFactor: 0.45, minTicks: 2 });
registerPlantInterval('flower_seed', { baseTicks: 6, boostFactor: 0.45, minTicks: 2 });
registerPlantInterval('seed', { baseTicks: 7, boostFactor: 0.4, minTicks: 2 });
registerPlantInterval('kelp', { baseTicks: 8, boostFactor: 0.5, minTicks: 2 });
registerPlantInterval('vine', { baseTicks: 9, boostFactor: 0.45, minTicks: 2 });
registerPlantInterval('plant', { baseTicks: 9, boostFactor: 0.42, minTicks: 2 });
registerPlantInterval('grass', { baseTicks: 10, boostFactor: 0.42, minTicks: 2 });
registerPlantInterval('mushroom_spore', { baseTicks: 9, boostFactor: 0.45, minTicks: 2 });
registerPlantInterval('cactus', { baseTicks: 11, boostFactor: 0.5, minTicks: 3 });
registerPlantInterval('algae', { baseTicks: 10, boostFactor: 0.5, minTicks: 2 });
registerPlantInterval('pinecone', { baseTicks: 12, boostFactor: 0.4, minTicks: 3 });
registerPlantInterval('coral', { baseTicks: 13, boostFactor: 0.5, minTicks: 3 });
registerPlantInterval('lichen', { baseTicks: 15, boostFactor: 0.55, minTicks: 4 });

// Species-specific autonomous animal movement velocity profiles
registerAnimalVelocity('bird', { cruiseVx: 1.95, cruiseVy: 1.15, leapVx: 2.3, leapVy: -1.35, drag: 0.92, stepInterval: 1 });
registerAnimalVelocity('bee', { cruiseVx: 1.45, cruiseVy: 1.25, leapVx: 1.65, leapVy: -1.1, drag: 0.88, stepInterval: 1 });
registerAnimalVelocity('fly', { cruiseVx: 1.8, cruiseVy: 1.65, leapVx: 2.2, leapVy: -1.5, drag: 0.86, stepInterval: 1 });
registerAnimalVelocity('firefly', { cruiseVx: 0.85, cruiseVy: 0.72, leapVx: 1.0, leapVy: -0.65, drag: 0.94, stepInterval: 2 });
registerAnimalVelocity('fish', { cruiseVx: 1.4, cruiseVy: 0.85, leapVx: 1.6, leapVy: -1.7, drag: 0.9, stepInterval: 1 });
registerAnimalVelocity('frog', { cruiseVx: 1.2, cruiseVy: 0.9, leapVx: 2.1, leapVy: -2.9, drag: 0.9, stepInterval: 1 });
registerAnimalVelocity('flea', { cruiseVx: 1.4, cruiseVy: 1.0, leapVx: 2.5, leapVy: -3.4, drag: 0.92, stepInterval: 1 });
registerAnimalVelocity('rat', { cruiseVx: 1.65, cruiseVy: 0.85, leapVx: 1.85, leapVy: -1.45, drag: 0.82, stepInterval: 1 });
registerAnimalVelocity('human', { cruiseVx: 1.2, cruiseVy: 0.8, leapVx: 1.5, leapVy: -1.65, drag: 0.84, stepInterval: 1 });
registerAnimalVelocity('spider', { cruiseVx: 1.25, cruiseVy: 1.15, leapVx: 1.35, leapVy: -1.1, drag: 0.85, stepInterval: 1 });
registerAnimalVelocity('ant', { cruiseVx: 1.15, cruiseVy: 0.9, leapVx: 1.2, leapVy: -0.9, drag: 0.82, stepInterval: 1 });
registerAnimalVelocity('termite', { cruiseVx: 1.05, cruiseVy: 0.85, leapVx: 1.1, leapVy: -0.8, drag: 0.82, stepInterval: 1 });
registerAnimalVelocity('worm', { cruiseVx: 0.72, cruiseVy: 0.55, leapVx: 0.72, leapVy: -0.5, drag: 0.78, stepInterval: 2 });
registerAnimalVelocity('stink_bug', { cruiseVx: 0.85, cruiseVy: 0.65, leapVx: 0.9, leapVy: -0.7, drag: 0.8, stepInterval: 2 });
registerAnimalVelocity('slug', { cruiseVx: 0.42, cruiseVy: 0.35, leapVx: 0.42, leapVy: -0.3, drag: 0.72, stepInterval: 3 });
registerAnimalVelocity('snail', { cruiseVx: 0.45, cruiseVy: 0.42, leapVx: 0.45, leapVy: -0.35, drag: 0.74, stepInterval: 3 });
registerAnimalVelocity('cell', { cruiseVx: 0.65, cruiseVy: 0.65, leapVx: 0.7, leapVy: -0.6, drag: 0.88, stepInterval: 1 });

// Cached environmental booster IDs
const ENV_WATER = getElementId('water');
const ENV_GOD_RAY = getElementId('god_ray');
const ENV_LIGHT = getElementId('light');
const ENV_BLESS = getElementId('bless');

const ID_ALGAE = getElementId('algae');

/**
 * Pure helper computing effective plant growth interval (in ticks) for a given species,
 * hydration/light boost state, and mobile adaptive tier.
 */
export function computeGrowthInterval(
  elementId: number,
  hydratedOrLit: boolean,
  qualityTier: 0 | 1 | 2
): number {
  const cfg = PLANT_INTERVAL_TABLE[elementId] ?? DEFAULT_PLANT_INTERVAL;
  const raw = hydratedOrLit ? cfg.baseTicks * cfg.boostFactor : cfg.baseTicks;
  // On Mobile-Lite (tier 0), slightly widen cadence while keeping visual growth lively
  const tierFactor = qualityTier === 0 ? 1.25 : 1.0;
  return Math.max(cfg.minTicks, Math.round(raw * tierFactor));
}

/**
 * Pure helper computing bounded species-accurate creature velocity vector from motion mode,
 * heading direction, and previous velocity.
 */
export function computeCreatureVelocity(
  elementId: number,
  mode: AnimalMotionMode,
  dir: number,
  curVx: number,
  curVy: number
): { vx: number; vy: number } {
  const profile = ANIMAL_VELOCITY_TABLE[elementId] ?? DEFAULT_ANIMAL_VELOCITY;
  const signDir = dir >= 0 ? 1 : -1;

  if (mode === AnimalMotionMode.IDLE) {
    return {
      vx: curVx * profile.drag * 0.65,
      vy: curVy * profile.drag * 0.65,
    };
  }
  if (mode === AnimalMotionMode.LEAP) {
    const targetVx = signDir * profile.leapVx;
    const nextVx = curVx * 0.45 + targetVx * 0.55;
    const nextVy = curVy < -0.2 ? Math.max(profile.leapVy, curVy) : profile.leapVy;
    return {
      vx: Math.max(-4.5, Math.min(4.5, nextVx)),
      vy: Math.max(-4.5, Math.min(4.5, nextVy)),
    };
  }
  if (mode === AnimalMotionMode.FORAGE) {
    const targetVx = signDir * profile.cruiseVx * 0.85;
    return {
      vx: Math.max(-3.5, Math.min(3.5, curVx * 0.35 + targetVx * 0.65)),
      vy: Math.max(-3.0, Math.min(3.0, curVy * profile.drag)),
    };
  }
  // CRUISE
  const targetVx = signDir * profile.cruiseVx;
  return {
    vx: Math.max(-4.0, Math.min(4.0, curVx * 0.3 + targetVx * 0.7)),
    vy: Math.max(-3.5, Math.min(3.5, curVy * profile.drag)),
  };
}

/**
 * BiologicalLifecycleManager
 * Orchestrates biological state transitions for plants (with species-specific growth intervals)
 * and creature-based animals (with species-specific velocity profiles & motion state transitions),
 * integrated directly into SandboxSimulation.step().
 */
export class BiologicalLifecycleManager {
  private readonly ctx: CreatureContext;
  public readonly creatures: CreatureEngine;
  private qualityTier: 0 | 1 | 2 = 1;
  private currentTick = 0;

  // Zero-GC per-tick & cumulative lifecycle telemetry
  public totalPlantTransitions = 0;
  public totalAnimalTransitions = 0;
  public readonly stats: LifecycleTransitionStats = {
    tick: 0,
    plantEvaluations: 0,
    plantGrowthOps: 0,
    plantStateTransitions: 0,
    animalSteps: 0,
    animalStateTransitions: 0,
    velocityUpdates: 0,
    matureFastSkips: 0,
  };

  constructor(ctx: CreatureContext, creatures?: CreatureEngine) {
    this.ctx = ctx;
    this.creatures = creatures ?? new CreatureEngine(ctx);
  }

  public setQualityTier(tier: 0 | 1 | 2): void {
    this.qualityTier = tier;
    this.creatures.setQualityTier(tier);
  }

  public getQualityTier(): 0 | 1 | 2 {
    return this.qualityTier;
  }

  public getPlantGrowthInterval(elementId: number, hydratedOrLit = false): number {
    return computeGrowthInterval(elementId, hydratedOrLit, this.qualityTier);
  }

  public getAnimalVelocityProfile(elementId: number): AnimalVelocityProfile {
    return ANIMAL_VELOCITY_TABLE[elementId] ?? DEFAULT_ANIMAL_VELOCITY;
  }

  public beginTick(tickCount: number): void {
    this.currentTick = tickCount;
    this.creatures.beginTick(tickCount);
    this.stats.tick = tickCount;
    this.stats.plantEvaluations = 0;
    this.stats.plantGrowthOps = 0;
    this.stats.plantStateTransitions = 0;
    this.stats.animalSteps = 0;
    this.stats.animalStateTransitions = 0;
    this.stats.velocityUpdates = 0;
    this.stats.matureFastSkips = 0;
  }

  private hasHydrationOrLight(x: number, y: number, idx: number): boolean {
    const { width: W, height: H, ids } = this.ctx;
    if (x > 0) {
      const n = ids[idx - 1];
      if (n === ENV_WATER || n === ENV_GOD_RAY || n === ENV_LIGHT || n === ENV_BLESS) return true;
    }
    if (x < W - 1) {
      const n = ids[idx + 1];
      if (n === ENV_WATER || n === ENV_GOD_RAY || n === ENV_LIGHT || n === ENV_BLESS) return true;
    }
    if (y > 0) {
      const n = ids[idx - W];
      if (n === ENV_WATER || n === ENV_GOD_RAY || n === ENV_LIGHT || n === ENV_BLESS) return true;
    }
    if (y < H - 1) {
      const n = ids[idx + W];
      if (n === ENV_WATER || n === ENV_GOD_RAY || n === ENV_LIGHT || n === ENV_BLESS) return true;
    }
    return false;
  }

  /** Zero-GC in-place velocity shaping matching computeCreatureVelocity() */
  private applyVelocityInPlace(
    idx: number,
    profile: AnimalVelocityProfile,
    mode: AnimalMotionMode,
    dir: number
  ): void {
    const { vx, vy } = this.ctx;
    const curVx = vx[idx];
    const curVy = vy[idx];
    const signDir = dir >= 0 ? 1 : -1;

    if (mode === AnimalMotionMode.IDLE) {
      vx[idx] = curVx * profile.drag * 0.65;
      vy[idx] = curVy * profile.drag * 0.65;
      return;
    }
    if (mode === AnimalMotionMode.LEAP) {
      const nextVx = curVx * 0.45 + signDir * profile.leapVx * 0.55;
      const nextVy = curVy < -0.2 ? Math.max(profile.leapVy, curVy) : profile.leapVy;
      vx[idx] = nextVx < -4.5 ? -4.5 : nextVx > 4.5 ? 4.5 : nextVx;
      vy[idx] = nextVy < -4.5 ? -4.5 : nextVy > 4.5 ? 4.5 : nextVy;
      return;
    }
    if (mode === AnimalMotionMode.FORAGE) {
      const nextVx = curVx * 0.35 + signDir * profile.cruiseVx * 0.85 * 0.65;
      const nextVy = curVy * profile.drag;
      vx[idx] = nextVx < -3.5 ? -3.5 : nextVx > 3.5 ? 3.5 : nextVx;
      vy[idx] = nextVy < -3.0 ? -3.0 : nextVy > 3.0 ? 3.0 : nextVy;
      return;
    }
    const nextVx = curVx * 0.3 + signDir * profile.cruiseVx * 0.7;
    const nextVy = curVy * profile.drag;
    vx[idx] = nextVx < -4.0 ? -4.0 : nextVx > 4.0 ? 4.0 : nextVx;
    vy[idx] = nextVy < -3.5 ? -3.5 : nextVy > 3.5 ? 3.5 : nextVy;
  }

  /**
   * Advance lifecycle state transitions, growth-interval scheduling, and velocity shaping
   * for a single biological cell during SandboxSimulation.step().
   */
  public stepCell(x: number, y: number, idx: number, id: number): CreatureOutcome {
    const { ids, meta, vx, vy } = this.ctx;

    // 1. Animal species: enforce cadence, monitor motion state transitions & shape species velocity
    const animalProfile = ANIMAL_VELOCITY_TABLE[id];
    if (animalProfile) {
      const prevMode = unpackAnimalMode(meta[idx]);

      // Respect calm species locomotion intervals (e.g. Slug/Snail/Worm/Firefly) while allowing gravity when airborne
      if (
        animalProfile.stepInterval > 1 &&
        (this.currentTick + (idx & 7)) % animalProfile.stepInterval !== 0
      ) {
        vx[idx] *= animalProfile.drag;
        vy[idx] *= animalProfile.drag;
        const grounded = y === this.ctx.height - 1 || ids[idx + this.ctx.width] !== 0;
        if (grounded) {
          return 'handled';
        }
      }

      const outcome = this.creatures.stepCell(x, y, idx, id);
      this.stats.animalSteps = this.creatures.lastTickStats.animalSteps;

      const afterMeta = meta[idx];
      const nextMode = unpackAnimalMode(afterMeta);
      if (ids[idx] === id) {
        if (nextMode !== prevMode) {
          this.stats.animalStateTransitions++;
          this.totalAnimalTransitions++;
        }
        const dir = (afterMeta & 3) === 2 ? -1 : 1;
        this.applyVelocityInPlace(idx, animalProfile, nextMode, dir);
        this.stats.velocityUpdates++;
      } else {
        // Creature translated into a neighboring cell (state/velocity transferred via swapCells)
        this.stats.animalStateTransitions++;
        this.totalAnimalTransitions++;
        this.stats.velocityUpdates++;
      }

      return outcome;
    }

    // 2. Plant species: enforce species-specific growth intervals & track PlantStage transitions
    const plantCfg = PLANT_INTERVAL_TABLE[id];
    if (plantCfg) {
      const prevStage = unpackPlantStage(meta[idx]);
      const isFallingSeed =
        y < this.ctx.height - 1 &&
        ids[idx + this.ctx.width] === 0 &&
        (prevStage === PlantStage.UNINITIALIZED || prevStage === PlantStage.SEED);

      // Mature static plant cells fast-skip 15/16 ticks in O(1)
      if (id !== ID_ALGAE && prevStage === PlantStage.MATURE && ((this.currentTick + idx) & 15) !== 0) {
        this.stats.matureFastSkips++;
        this.creatures.lastTickStats.matureFastSkips++;
        return 'handled';
      }

      let intervalScale = 1;
      if (id !== ID_ALGAE && !isFallingSeed && prevStage !== PlantStage.UNINITIALIZED) {
        const boosted = this.hasHydrationOrLight(x, y, idx);
        const interval = computeGrowthInterval(id, boosted, this.qualityTier);
        // Deterministic spatial-staggered interval check (smooth cadence, zero burst spikes)
        if (((this.currentTick + (idx & 31)) % interval) !== 0) {
          return 'handled';
        }
        // Compensate evaluation probability so species intervals accurately govern net growth speed
        intervalScale = Math.min(interval, 8.0);
      }

      const outcome = this.creatures.stepCell(x, y, idx, id, intervalScale);
      this.stats.plantEvaluations = this.creatures.lastTickStats.plantEvaluations;
      this.stats.plantGrowthOps = this.creatures.lastTickStats.plantGrowthOps;
      this.stats.matureFastSkips = this.creatures.lastTickStats.matureFastSkips;

      const nextStage = unpackPlantStage(meta[idx]);
      if (outcome === 'grew' || nextStage !== prevStage || ids[idx] !== id) {
        this.stats.plantStateTransitions++;
        this.totalPlantTransitions++;
      }
      return outcome;
    }

    // 3. Other flora (Pollen, Petal) handled directly by CreatureEngine
    return this.creatures.stepCell(x, y, idx, id);
  }
}
