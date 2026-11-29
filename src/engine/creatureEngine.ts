import { ELEMENT_BY_ID, getElementId } from './elements';

export type CreatureOutcome = 'none' | 'handled' | 'grew';

/** Explicit botanical growth state-machine stages (bit-packed in meta bits 0..2) */
export enum PlantStage {
  UNINITIALIZED = 0,
  SEED = 1,
  SPROUT = 2,
  GROWING = 3,
  BLOOMING = 4,
  MATURE = 5,
}

/** Explicit autonomous animal motion modes (bit-packed in meta bits 2..3) */
export enum AnimalMotionMode {
  IDLE = 0,
  CRUISE = 1,
  FORAGE = 2,
  LEAP = 3,
}

/** O(1) species dispatch roles stored in a flat Uint8Array(1024) lookup table */
enum SpeciesRole {
  NONE = 0,
  // Animals
  FLYER = 1,
  SWIMMER = 2,
  HOPPER = 3,
  BURROWER = 4,
  CLIMBER = 5,
  FORAGER = 6,
  WALKER = 7,
  MICROBE = 8,
  // Plants & Flora
  PLANT = 9,
  GRASS = 10,
  SAPLING = 11,
  PINECONE = 12,
  SEED = 13,
  FLOWER_SEED = 14,
  CACTUS = 15,
  BAMBOO_PLANT = 16,
  VINE = 17,
  ALGAE = 18,
  KELP = 19,
  CORAL = 20,
  MUSHROOM_SPORE = 21,
  LICHEN = 22,
  POLLEN = 23,
  PETAL = 24,
}

export interface CreatureContext {
  width: number;
  height: number;
  ids: Uint16Array;
  temps: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  charge: Uint8Array;
  meta: Uint16Array;
  stepped: Uint8Array;
  fastRand: () => number;
  swapCells: (a: number, b: number) => void;
  setCell: (x: number, y: number, id: number, tempOverride?: number) => void;
  recordReaction: (count?: number) => void;
}

export interface CreatureTickStats {
  animalSteps: number;
  plantEvaluations: number;
  plantGrowthOps: number;
  matureFastSkips: number;
}

// Pure bit-packing helpers for Plant Growth State Machine (zero GC)
// bits 0..2: PlantStage (0..5)
// bits 3..7: energyBudget (0..31)
// bits 8..11: branchPhase (0..15)
export function packPlantState(stage: PlantStage, budget: number, phase = 0): number {
  return (stage & 7) | ((Math.max(0, Math.min(31, budget)) & 31) << 3) | ((phase & 15) << 8);
}

export function unpackPlantStage(metaVal: number): PlantStage {
  return (metaVal & 7) as PlantStage;
}

export function unpackPlantBudget(metaVal: number): number {
  return (metaVal >> 3) & 31;
}

// Pure bit-packing helpers for Animal Autonomous Motion State Machine (zero GC)
// bits 0..1: heading (1 = right +1, 2 = left -1)
// bits 2..3: AnimalMotionMode (0..3)
// bits 4..7: stateTimer (0..15)
// bits 8..11: stride/wing phase (0..15)
export function packAnimalState(
  dir: number,
  mode: AnimalMotionMode,
  timer: number,
  phase: number
): number {
  return (
    (dir >= 0 ? 1 : 2) |
    ((mode & 3) << 2) |
    ((timer & 15) << 4) |
    ((phase & 15) << 8)
  );
}

export function unpackAnimalHeading(metaVal: number, fallbackRand: () => number): number {
  const h = metaVal & 3;
  if (h === 1) return 1;
  if (h === 2) return -1;
  return fallbackRand() < 0.5 ? 1 : -1;
}

export function unpackAnimalMode(metaVal: number): AnimalMotionMode {
  return ((metaVal >> 2) & 3) as AnimalMotionMode;
}

function unpackAnimalTimer(metaVal: number): number {
  return (metaVal >> 4) & 15;
}

function unpackAnimalPhase(metaVal: number): number {
  return (metaVal >> 8) & 15;
}

// Pre-allocated static neighbor offset tables (zero per-cell array allocations!)
const DIR4_X = new Int8Array([-1, 1, 0, 0]);
const DIR4_Y = new Int8Array([0, 0, -1, 1]);
const BLOOM_X = new Int8Array([0, -1, 1, -1, 1]);
const BLOOM_Y = new Int8Array([-1, 0, 0, -1, -1]);

// Pre-resolved element IDs for zero-GC biological simulation
const L = {
  // Animals — Flyers
  fly: getElementId('fly'),
  firefly: getElementId('firefly'),
  bee: getElementId('bee'),
  bird: getElementId('bird'),

  // Animals — Swimmers & Amphibians
  fish: getElementId('fish'),
  frog: getElementId('frog'),

  // Animals — Crawlers, Hoppers, Climbers & Burrowers
  worm: getElementId('worm'),
  flea: getElementId('flea'),
  termite: getElementId('termite'),
  ant: getElementId('ant'),
  spider: getElementId('spider'),
  stinkBug: getElementId('stink_bug'),
  human: getElementId('human'),
  rat: getElementId('rat'),
  slug: getElementId('slug'),
  snail: getElementId('snail'),
  cell: getElementId('cell'),

  // Plants & Flora
  plant: getElementId('plant'),
  grass: getElementId('grass'),
  algae: getElementId('algae'),
  sapling: getElementId('sapling'),
  pinecone: getElementId('pinecone'),
  cactus: getElementId('cactus'),
  kelp: getElementId('kelp'),
  coral: getElementId('coral'),
  seed: getElementId('seed'),
  pollen: getElementId('pollen'),
  flowerSeed: getElementId('flower_seed'),
  petal: getElementId('petal'),
  vine: getElementId('vine'),
  bambooPlant: getElementId('bamboo_plant'),
  bamboo: getElementId('bamboo'),
  mushroomSpore: getElementId('mushroom_spore'),
  mycelium: getElementId('mycelium'),
  lichen: getElementId('lichen'),

  // Environment / Products
  water: getElementId('water'),
  saltwater: getElementId('saltwater'),
  primordialSoup: getElementId('primordial_soup'),
  dirt: getElementId('dirt'),
  mud: getElementId('mud'),
  claySoil: getElementId('clay_soil'),
  mulch: getElementId('mulch'),
  sand: getElementId('sand'),
  sandstone: getElementId('sandstone'),
  rock: getElementId('rock'),
  rockWall: getElementId('rock_wall'),
  basalt: getElementId('basalt'),
  tuff: getElementId('tuff'),
  brick: getElementId('brick'),
  wood: getElementId('wood'),
  straw: getElementId('straw'),
  sawdust: getElementId('sawdust'),
  honey: getElementId('honey'),
  stench: getElementId('stench'),
  godRay: getElementId('god_ray'),
  light: getElementId('light'),
  bless: getElementId('bless'),
};

// Build static O(1) species dispatch lookup table once at module load
const ROLE_TABLE = new Uint8Array(1024);
function registerRole(id: number, role: SpeciesRole): void {
  if (id > 0 && id < ROLE_TABLE.length) {
    ROLE_TABLE[id] = role;
  }
}

registerRole(L.fly, SpeciesRole.FLYER);
registerRole(L.firefly, SpeciesRole.FLYER);
registerRole(L.bee, SpeciesRole.FLYER);
registerRole(L.bird, SpeciesRole.FLYER);
registerRole(L.fish, SpeciesRole.SWIMMER);
registerRole(L.frog, SpeciesRole.HOPPER);
registerRole(L.flea, SpeciesRole.HOPPER);
registerRole(L.worm, SpeciesRole.BURROWER);
registerRole(L.spider, SpeciesRole.CLIMBER);
registerRole(L.ant, SpeciesRole.FORAGER);
registerRole(L.termite, SpeciesRole.FORAGER);
registerRole(L.human, SpeciesRole.WALKER);
registerRole(L.rat, SpeciesRole.WALKER);
registerRole(L.stinkBug, SpeciesRole.WALKER);
registerRole(L.slug, SpeciesRole.WALKER);
registerRole(L.snail, SpeciesRole.WALKER);
registerRole(L.cell, SpeciesRole.MICROBE);

registerRole(L.plant, SpeciesRole.PLANT);
registerRole(L.grass, SpeciesRole.GRASS);
registerRole(L.sapling, SpeciesRole.SAPLING);
registerRole(L.pinecone, SpeciesRole.PINECONE);
registerRole(L.seed, SpeciesRole.SEED);
registerRole(L.flowerSeed, SpeciesRole.FLOWER_SEED);
registerRole(L.cactus, SpeciesRole.CACTUS);
registerRole(L.bambooPlant, SpeciesRole.BAMBOO_PLANT);
registerRole(L.vine, SpeciesRole.VINE);
registerRole(L.algae, SpeciesRole.ALGAE);
registerRole(L.kelp, SpeciesRole.KELP);
registerRole(L.coral, SpeciesRole.CORAL);
registerRole(L.mushroomSpore, SpeciesRole.MUSHROOM_SPORE);
registerRole(L.lichen, SpeciesRole.LICHEN);
registerRole(L.pollen, SpeciesRole.POLLEN);
registerRole(L.petal, SpeciesRole.PETAL);

function isWater(id: number): boolean {
  return id === L.water || id === L.saltwater;
}

function isSoil(id: number): boolean {
  return (
    id === L.dirt ||
    id === L.mud ||
    id === L.claySoil ||
    id === L.mulch ||
    id === L.grass
  );
}

function isBurrowable(id: number): boolean {
  return (
    id === L.dirt ||
    id === L.mud ||
    id === L.claySoil ||
    id === L.mulch ||
    id === L.sand
  );
}

function isStone(id: number): boolean {
  return (
    id === L.rock ||
    id === L.rockWall ||
    id === L.basalt ||
    id === L.sandstone ||
    id === L.tuff ||
    id === L.brick
  );
}

function isSolidSupport(id: number): boolean {
  if (id === 0) return false;
  const def = ELEMENT_BY_ID[id];
  return !!def && (def.state === 'solid' || def.state === 'powder');
}

/**
 * CreatureEngine — Zero-GC autonomous biological locomotion & plant growth state-machine engine.
 * Extends SandboxSimulation.step() with:
 * 1. O(1) Uint8Array species dispatch table
 * 2. Autonomous AnimalMotionMode state machine (IDLE / CRUISE / FORAGE / LEAP)
 * 3. Botanical PlantStage state machine (SEED -> SPROUT -> GROWING -> BLOOMING -> MATURE)
 * 4. Mobile-first time-slicing, mature fast-path skipping, and per-tick growth op budgets
 */
export class CreatureEngine {
  private ctx: CreatureContext;
  private qualityTier: 0 | 1 | 2 = 1;
  private tickCount = 0;

  // Mobile-first per-tick budget controls
  private plantSliceMask = 1; // 0 (Ultra: 100%), 1 (Balanced: 50%), 3 (Mobile-Lite: 25%)
  private plantProbScale = 2; // Compensates time-slicing so growth rate stays identical across devices
  private maxGrowthOpsPerTick = 64;

  // Zero-GC per-tick instrumentation counters
  public readonly lastTickStats: CreatureTickStats = {
    animalSteps: 0,
    plantEvaluations: 0,
    plantGrowthOps: 0,
    matureFastSkips: 0,
  };

  constructor(ctx: CreatureContext) {
    this.ctx = ctx;
    this.setQualityTier(1);
  }

  /** Adapt mobile-first scheduling budgets dynamically to live AdaptiveGovernor shader/CPU tier */
  public setQualityTier(tier: 0 | 1 | 2): void {
    this.qualityTier = tier;
    if (tier === 0) {
      // Mobile-Lite / Software GL: evaluate 25% of plant cells per tick (4x prob) + cap growth spikes
      this.plantSliceMask = 3;
      this.plantProbScale = 4;
      this.maxGrowthOpsPerTick = 28;
    } else if (tier === 1) {
      // Balanced: evaluate 50% of plant cells per tick (2x prob)
      this.plantSliceMask = 1;
      this.plantProbScale = 2;
      this.maxGrowthOpsPerTick = 64;
    } else {
      // Ultra 4K Desktop: evaluate 100% of plant cells every tick
      this.plantSliceMask = 0;
      this.plantProbScale = 1;
      this.maxGrowthOpsPerTick = 128;
    }
  }

  public getQualityTier(): 0 | 1 | 2 {
    return this.qualityTier;
  }

  /** Reset per-tick mobile budgets at the start of SandboxSimulation.step() */
  public beginTick(tickCount: number): void {
    this.tickCount = tickCount;
    this.lastTickStats.animalSteps = 0;
    this.lastTickStats.plantEvaluations = 0;
    this.lastTickStats.plantGrowthOps = 0;
    this.lastTickStats.matureFastSkips = 0;
  }

  /** Fast O(1) entry point called inside SandboxSimulation.step() or BiologicalLifecycleManager.stepCell() */
  public stepCell(
    x: number,
    y: number,
    idx: number,
    id: number,
    externalIntervalScale = 1
  ): CreatureOutcome {
    const role = id < ROLE_TABLE.length ? (ROLE_TABLE[id] as SpeciesRole) : SpeciesRole.NONE;
    if (role === SpeciesRole.NONE) return 'none';

    // --- ANIMALS (roles 1..8) ---
    if (role <= SpeciesRole.MICROBE) {
      this.lastTickStats.animalSteps++;
      switch (role) {
        case SpeciesRole.FLYER:
          return this.stepFlyingAnimal(x, y, idx, id);
        case SpeciesRole.SWIMMER:
          return this.stepFish(x, y, idx);
        case SpeciesRole.HOPPER:
          return this.stepHopper(x, y, idx, id);
        case SpeciesRole.BURROWER:
          return this.stepWorm(x, y, idx);
        case SpeciesRole.CLIMBER:
          return this.stepSpider(x, y, idx);
        case SpeciesRole.FORAGER:
          return this.stepForagerInsect(x, y, idx, id);
        case SpeciesRole.WALKER:
          return this.stepWalker(x, y, idx, id);
        case SpeciesRole.MICROBE:
          return this.stepCellMicrobe(x, y, idx);
      }
    }

    // --- PLANTS & FLORA (roles 9..24) ---
    // Mobile-first fast-path: skip MATURE static plant cells 15 out of 16 ticks in O(1)!
    const stage = unpackPlantStage(this.ctx.meta[idx]);
    if (
      stage === PlantStage.MATURE &&
      role !== SpeciesRole.ALGAE &&
      role !== SpeciesRole.POLLEN &&
      role !== SpeciesRole.PETAL
    ) {
      if (((idx + this.tickCount) & 15) !== 0) {
        this.lastTickStats.matureFastSkips++;
        return 'handled';
      }
    }

    // Mobile-first time-slicing for grounded/static plants (skip when external lifecycle scheduler already gated this cell)
    const isMotileFlora =
      role === SpeciesRole.ALGAE ||
      role === SpeciesRole.POLLEN ||
      role === SpeciesRole.PETAL;
    const isFallingSeed =
      (role === SpeciesRole.SAPLING ||
        role === SpeciesRole.PINECONE ||
        role === SpeciesRole.SEED ||
        role === SpeciesRole.FLOWER_SEED ||
        role === SpeciesRole.MUSHROOM_SPORE) &&
      y < this.ctx.height - 1 &&
      this.ctx.ids[idx + this.ctx.width] === 0;

    if (externalIntervalScale <= 1 && !isMotileFlora && !isFallingSeed && this.plantSliceMask > 0) {
      if (((idx + this.tickCount) & this.plantSliceMask) !== 0) {
        return 'handled';
      }
    }

    // Enforce per-tick botanical growth budget on mobile devices to guarantee smooth frame times
    if (
      !isMotileFlora &&
      !isFallingSeed &&
      this.lastTickStats.plantGrowthOps >= this.maxGrowthOpsPerTick
    ) {
      return 'handled';
    }

    this.lastTickStats.plantEvaluations++;
    const probMul =
      isMotileFlora || isFallingSeed
        ? 1
        : externalIntervalScale > 1
          ? externalIntervalScale
          : this.plantProbScale;

    let outcome: CreatureOutcome = 'handled';
    switch (role) {
      case SpeciesRole.PLANT:
        outcome = this.stepPlant(x, y, idx, probMul);
        break;
      case SpeciesRole.GRASS:
        outcome = this.stepGrass(x, y, idx, probMul);
        break;
      case SpeciesRole.SAPLING:
        outcome = this.stepSapling(x, y, idx, probMul);
        break;
      case SpeciesRole.PINECONE:
        outcome = this.stepPinecone(x, y, idx, probMul);
        break;
      case SpeciesRole.SEED:
        outcome = this.stepSeed(x, y, idx, probMul);
        break;
      case SpeciesRole.FLOWER_SEED:
        outcome = this.stepFlowerSeed(x, y, idx, probMul);
        break;
      case SpeciesRole.CACTUS:
        outcome = this.stepCactus(x, y, idx, probMul);
        break;
      case SpeciesRole.BAMBOO_PLANT:
        outcome = this.stepBambooPlant(x, y, idx, probMul);
        break;
      case SpeciesRole.VINE:
        outcome = this.stepVine(x, y, idx, probMul);
        break;
      case SpeciesRole.ALGAE:
        outcome = this.stepAlgae(x, y, idx);
        break;
      case SpeciesRole.KELP:
        outcome = this.stepKelp(x, y, idx, probMul);
        break;
      case SpeciesRole.CORAL:
        outcome = this.stepCoral(x, y, idx, probMul);
        break;
      case SpeciesRole.MUSHROOM_SPORE:
        outcome = this.stepMushroomSpore(x, y, idx, probMul);
        break;
      case SpeciesRole.LICHEN:
        outcome = this.stepLichen(x, y, idx, probMul);
        break;
      case SpeciesRole.POLLEN:
        outcome = this.stepPollen(x, y, idx);
        break;
      case SpeciesRole.PETAL:
        outcome = this.stepPetal(x, y, idx);
        break;
      default:
        outcome = 'none';
    }

    if (outcome === 'grew') {
      this.lastTickStats.plantGrowthOps++;
    }
    return outcome;
  }

  // -------------------------------------------------------------------------
  // SHARED ZERO-GC SPATIAL QUERIES
  // -------------------------------------------------------------------------

  private hasAdjacentBoost(x: number, y: number): boolean {
    const { width: W, height: H, ids } = this.ctx;
    const idx = y * W + x;
    if (x > 0) {
      const n = ids[idx - 1];
      if (n === L.water || n === L.godRay || n === L.light || n === L.bless) return true;
    }
    if (x < W - 1) {
      const n = ids[idx + 1];
      if (n === L.water || n === L.godRay || n === L.light || n === L.bless) return true;
    }
    if (y > 0) {
      const n = ids[idx - W];
      if (n === L.water || n === L.godRay || n === L.light || n === L.bless) return true;
    }
    if (y < H - 1) {
      const n = ids[idx + W];
      if (n === L.water || n === L.godRay || n === L.light || n === L.bless) return true;
    }
    return false;
  }

  private countSameNeighbors(x: number, y: number, targetId: number): number {
    const { width: W, height: H, ids } = this.ctx;
    let c = 0;
    for (let oy = -1; oy <= 1; oy++) {
      const ny = y + oy;
      if (ny < 0 || ny >= H) continue;
      const row = ny * W;
      for (let ox = -1; ox <= 1; ox++) {
        if (ox === 0 && oy === 0) continue;
        const nx = x + ox;
        if (nx < 0 || nx >= W) continue;
        if (ids[row + nx] === targetId) c++;
      }
    }
    return c;
  }

  private hasAnySolidNeighbor(x: number, y: number): boolean {
    const { width: W, height: H, ids } = this.ctx;
    for (let oy = -1; oy <= 1; oy++) {
      const ny = y + oy;
      if (ny < 0 || ny >= H) continue;
      const row = ny * W;
      for (let ox = -1; ox <= 1; ox++) {
        if (ox === 0 && oy === 0) continue;
        const nx = x + ox;
        if (nx < 0 || nx >= W) continue;
        const nid = ids[row + nx];
        if (
          nid > 0 &&
          isSolidSupport(nid) &&
          nid !== L.spider &&
          nid !== L.snail &&
          nid !== L.ant &&
          nid !== L.termite
        ) {
          return true;
        }
      }
    }
    return false;
  }

  // -------------------------------------------------------------------------
  // AUTONOMOUS ANIMAL MOTION STATE MACHINES
  // -------------------------------------------------------------------------

  private stepFlyingAnimal(x: number, y: number, idx: number, id: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, charge, meta, fastRand } = this.ctx;
    const rawMeta = meta[idx];
    let dir = unpackAnimalHeading(rawMeta, fastRand);
    let mode = unpackAnimalMode(rawMeta);
    let timer = unpackAnimalTimer(rawMeta);
    const phase = (unpackAnimalPhase(rawMeta) + 1) & 15;

    if (rawMeta === 0) {
      mode = AnimalMotionMode.CRUISE;
      timer = 6 + Math.floor(fastRand() * 8);
    }

    // Firefly pulsing bioluminescence (syncs with WebGL bloom & motion trails)
    if (id === L.firefly) {
      charge[idx] = (phase & 7) < 4 ? 205 : 65;
    }

    let dx = dir;
    let dy = 0;

    if (id === L.bird) {
      // Autonomous soaring: alternates gliding CRUISE and swooping LEAP arcs
      if (timer === 0) {
        if (fastRand() < 0.18) dir = -dir;
        mode = fastRand() < 0.78 ? AnimalMotionMode.CRUISE : AnimalMotionMode.LEAP;
        timer = 5 + Math.floor(fastRand() * 8);
      } else {
        timer--;
      }
      dx = dir;
      if (y < 6) dy = 1;
      else if (y > H - 15) dy = -1;
      else if (mode === AnimalMotionMode.LEAP) {
        dy = phase % 4 < 2 ? -1 : 1;
      } else {
        const beat = phase % 6;
        dy = beat < 2 ? -1 : beat === 4 ? 1 : 0;
      }
    } else if (id === L.bee) {
      // Autonomous pollinator: FORAGE mode seeks flowers/petals and secretes Honey
      let foundFlower = false;
      const scanR = this.qualityTier === 0 ? 2 : 3;
      for (let oy = -scanR; oy <= scanR && !foundFlower; oy++) {
        const ny = y + oy;
        if (ny < 0 || ny >= H) continue;
        const row = ny * W;
        for (let ox = -scanR; ox <= scanR; ox++) {
          const nx = x + ox;
          if (nx < 0 || nx >= W) continue;
          const nid = ids[row + nx];
          if (nid === L.petal || nid === L.flowerSeed || nid === L.plant) {
            mode = AnimalMotionMode.FORAGE;
            if (Math.abs(ox) <= 1 && Math.abs(oy) <= 1 && fastRand() < 0.045) {
              if (y + 1 < H && ids[idx + W] === 0) {
                this.ctx.setCell(x, y + 1, L.honey);
                this.ctx.recordReaction(1);
              }
            } else {
              dx = ox === 0 ? (fastRand() < 0.5 ? -1 : 1) : Math.sign(ox);
              dy = oy === 0 ? (fastRand() < 0.5 ? -1 : 1) : Math.sign(oy);
              if (dx !== 0) dir = dx;
            }
            foundFlower = true;
            break;
          }
        }
      }
      if (!foundFlower) {
        mode = AnimalMotionMode.CRUISE;
        if (fastRand() < 0.12) dir = -dir;
        dx = fastRand() < 0.8 ? dir : 0;
        dy = y < 5 ? 1 : y > H - 10 ? -1 : fastRand() < 0.34 ? -1 : fastRand() < 0.5 ? 1 : 0;
      }
    } else if (id === L.fly) {
      // Rapid erratic darting between CRUISE and LEAP micro-bursts
      mode = fastRand() < 0.3 ? AnimalMotionMode.LEAP : AnimalMotionMode.CRUISE;
      if (fastRand() < 0.28) dir = -dir;
      dx = fastRand() < 0.72 ? dir : fastRand() < 0.5 ? -dir : 0;
      dy = y < 4 ? 1 : y > H - 8 ? -1 : fastRand() < 0.36 ? -1 : fastRand() < 0.55 ? 1 : 0;
    } else {
      // Firefly: serene hover/drift alternating IDLE and CRUISE
      if (fastRand() > 0.68) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.IDLE, timer, phase);
        vx[idx] = dir * 0.45;
        vy[idx] = -0.15;
        return 'handled';
      }
      mode = AnimalMotionMode.CRUISE;
      if (fastRand() < 0.08) dir = -dir;
      dx = fastRand() < 0.72 ? dir : 0;
      dy = y < 5 ? 1 : y > H - 10 ? -1 : fastRand() < 0.3 ? -1 : fastRand() < 0.45 ? 1 : 0;
    }

    const stepDist = id === L.bird && fastRand() < 0.45 ? 2 : 1;
    let tx = x + dx * stepDist;
    let ty = y + dy;

    if (tx < 1 || tx >= W - 1) {
      dir = -dir;
      tx = Math.max(0, Math.min(W - 1, x + dir));
    }
    if (ty < 1 || ty >= H - 1) {
      dy = -dy;
      ty = Math.max(0, Math.min(H - 1, y + dy));
    }

    let destIdx = ty * W + tx;
    let canFly = ids[destIdx] === 0;
    if (canFly && stepDist === 2) {
      const midX = x + dx;
      if (ids[y * W + midX] !== 0) {
        tx = midX;
        destIdx = ty * W + tx;
        canFly = ids[destIdx] === 0;
      }
    }

    if (canFly) {
      meta[idx] = packAnimalState(dir, mode, timer, phase);
      vx[idx] = (tx - x) * 1.45;
      vy[idx] = (ty - y) * 1.35;
      this.ctx.swapCells(idx, destIdx);
      return 'handled';
    }

    // Zero-GC obstacle avoidance fallback (5 fixed probes)
    const altDir = -dir;
    for (let k = 0; k < 5; k++) {
      let cx = x;
      let cy = y;
      if (k === 0) { cy = y - 1; }
      else if (k === 1) { cx = x + dir; cy = y - 1; }
      else if (k === 2) { cx = x + altDir; }
      else if (k === 3) { cx = x + altDir; cy = y - 1; }
      else { cy = y + 1; }

      if (cx >= 0 && cx < W && cy >= 0 && cy < H) {
        const ci = cy * W + cx;
        if (ids[ci] === 0) {
          const nextDir = cx !== x ? Math.sign(cx - x) : altDir;
          meta[idx] = packAnimalState(nextDir, mode, timer, phase);
          vx[idx] = (cx - x) * 1.25;
          vy[idx] = (cy - y) * 1.25;
          this.ctx.swapCells(idx, ci);
          return 'handled';
        }
      }
    }

    meta[idx] = packAnimalState(altDir, AnimalMotionMode.IDLE, 2, phase);
    vx[idx] = 0;
    vy[idx] = 0;
    return 'handled';
  }

  private stepFish(x: number, y: number, idx: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, meta, fastRand } = this.ctx;
    const rawMeta = meta[idx];
    let dir = unpackAnimalHeading(rawMeta, fastRand);
    const phase = (unpackAnimalPhase(rawMeta) + 1) & 15;

    const inWater =
      (x > 0 && isWater(ids[idx - 1])) ||
      (x < W - 1 && isWater(ids[idx + 1])) ||
      (y > 0 && isWater(ids[idx - W])) ||
      (y < H - 1 && isWater(ids[idx + W]));

    if (inWater) {
      if (fastRand() < 0.04) dir = -dir;
      let dy = 0;
      if (y > 0 && ids[idx - W] === 0) {
        dy = 1;
      } else if (fastRand() < 0.24) {
        dy = fastRand() < 0.5 ? -1 : 1;
      }

      const tx = x + dir;
      const ty = Math.max(0, Math.min(H - 1, y + dy));
      if (tx >= 0 && tx < W && isWater(ids[ty * W + tx])) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
        vx[idx] = dir * 1.3;
        vy[idx] = (ty - y) * 0.9;
        this.ctx.swapCells(idx, ty * W + tx);
        return 'handled';
      }
      if (tx >= 0 && tx < W && isWater(ids[y * W + tx])) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
        vx[idx] = dir * 1.3;
        vy[idx] = 0;
        this.ctx.swapCells(idx, y * W + tx);
        return 'handled';
      }
      const opp = -dir;
      const ox = x + opp;
      if (ox >= 0 && ox < W && isWater(ids[y * W + ox])) {
        meta[idx] = packAnimalState(opp, AnimalMotionMode.CRUISE, 0, phase);
        vx[idx] = opp * 1.2;
        vy[idx] = 0;
        this.ctx.swapCells(idx, y * W + ox);
        return 'handled';
      }
      if (y + 1 < H && isWater(ids[idx + W])) {
        meta[idx] = packAnimalState(opp, AnimalMotionMode.CRUISE, 0, phase);
        this.ctx.swapCells(idx, idx + W);
        return 'handled';
      }
      if (y > 0 && isWater(ids[idx - W])) {
        meta[idx] = packAnimalState(opp, AnimalMotionMode.CRUISE, 0, phase);
        this.ctx.swapCells(idx, idx - W);
        return 'handled';
      }
      meta[idx] = packAnimalState(opp, AnimalMotionMode.IDLE, 0, phase);
      return 'handled';
    }

    // Stranded on land: periodic desperate flop toward water
    const grounded = y === H - 1 || isSolidSupport(ids[idx + W]);
    if (grounded && fastRand() < 0.12) {
      const hopX = x + dir;
      const hopY = y - 1;
      if (hopY >= 0 && hopX >= 0 && hopX < W && ids[hopY * W + hopX] === 0) {
        meta[idx] = packAnimalState(fastRand() < 0.5 ? dir : -dir, AnimalMotionMode.LEAP, 0, phase);
        vx[idx] = dir * 1.5;
        vy[idx] = -1.8;
        this.ctx.swapCells(idx, hopY * W + hopX);
        return 'handled';
      }
    }
    meta[idx] = packAnimalState(dir, AnimalMotionMode.IDLE, 0, phase);
    return 'none';
  }

  private stepHopper(x: number, y: number, idx: number, id: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, meta, fastRand } = this.ctx;
    const rawMeta = meta[idx];
    let dir = unpackAnimalHeading(rawMeta, fastRand);
    const timer = unpackAnimalTimer(rawMeta);
    const phase = (unpackAnimalPhase(rawMeta) + 1) & 15;

    // Frogs swim smoothly in water
    if (id === L.frog) {
      const inWater =
        (x > 0 && isWater(ids[idx - 1])) ||
        (x < W - 1 && isWater(ids[idx + 1])) ||
        (y > 0 && isWater(ids[idx - W])) ||
        (y < H - 1 && isWater(ids[idx + W]));
      if (inWater) {
        const tx = x + dir;
        const ty = y > 0 && isWater(ids[idx - W]) && fastRand() < 0.45 ? y - 1 : y;
        if (tx >= 0 && tx < W && isWater(ids[ty * W + tx])) {
          meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
          vx[idx] = dir * 1.4;
          vy[idx] = (ty - y) * 1.0;
          this.ctx.swapCells(idx, ty * W + tx);
          return 'handled';
        }
        meta[idx] = packAnimalState(-dir, AnimalMotionMode.CRUISE, 0, phase);
        return 'handled';
      }
    }

    // Active ballistic LEAP phase
    if (vy[idx] < -0.35) {
      const sx = Math.abs(vx[idx]) > 0.25 ? Math.sign(vx[idx]) : dir;
      const ny = Math.max(0, y - 1);
      const nx = Math.max(0, Math.min(W - 1, x + sx));
      vy[idx] += 0.42;
      vx[idx] *= 0.94;
      if (ids[ny * W + nx] === 0) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.LEAP, timer, phase);
        this.ctx.swapCells(idx, ny * W + nx);
        return 'handled';
      }
      if (ids[ny * W + x] === 0) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.LEAP, timer, phase);
        this.ctx.swapCells(idx, ny * W + x);
        return 'handled';
      }
      vy[idx] = 0.2;
      vx[idx] = -vx[idx] * 0.5;
      meta[idx] = packAnimalState(-dir, AnimalMotionMode.IDLE, timer, phase);
      return 'none';
    }

    const grounded = y === H - 1 || isSolidSupport(ids[idx + W]);
    if (!grounded) return 'none';

    if (timer > 0) {
      meta[idx] = packAnimalState(dir, AnimalMotionMode.IDLE, timer - 1, phase);
      if (id === L.frog && fastRand() < 0.08) {
        const sx = x + dir;
        if (sx >= 0 && sx < W && ids[y * W + sx] === 0) {
          this.ctx.swapCells(idx, y * W + sx);
        }
      }
      return 'handled';
    }

    if (fastRand() < 0.22 || x <= 2 || x >= W - 3) {
      dir = x <= 2 ? 1 : x >= W - 3 ? -1 : -dir;
    }
    const jumpVy = id === L.flea ? -(2.6 + fastRand() * 1.4) : -(2.1 + fastRand() * 1.1);
    const jumpVx = dir * (id === L.flea ? 1.8 + fastRand() * 0.8 : 1.5 + fastRand() * 0.7);
    const nextCooldown =
      id === L.flea ? 2 + Math.floor(fastRand() * 4) : 6 + Math.floor(fastRand() * 8);

    const launchY = y - 1;
    const launchX = Math.max(0, Math.min(W - 1, x + dir));
    meta[idx] = packAnimalState(dir, AnimalMotionMode.LEAP, nextCooldown, phase);
    vx[idx] = jumpVx;
    vy[idx] = jumpVy;

    if (launchY >= 0 && ids[launchY * W + launchX] === 0) {
      this.ctx.swapCells(idx, launchY * W + launchX);
      return 'handled';
    }
    if (launchY >= 0 && ids[launchY * W + x] === 0) {
      this.ctx.swapCells(idx, launchY * W + x);
      return 'handled';
    }
    meta[idx] = packAnimalState(-dir, AnimalMotionMode.IDLE, 2, phase);
    return 'handled';
  }

  private stepWorm(x: number, y: number, idx: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, meta, fastRand } = this.ctx;
    const rawMeta = meta[idx];
    let dir = unpackAnimalHeading(rawMeta, fastRand);
    const phase = (unpackAnimalPhase(rawMeta) + 1) & 15;
    meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);

    if ((phase & 1) === 1 && fastRand() < 0.55) {
      return 'handled';
    }

    const inSoil =
      (y + 1 < H && isBurrowable(ids[idx + W])) ||
      (y > 0 && isBurrowable(ids[idx - W])) ||
      (x > 0 && isBurrowable(ids[idx - 1])) ||
      (x < W - 1 && isBurrowable(ids[idx + 1]));

    if (inSoil) {
      if (fastRand() < 0.14) dir = -dir;
      const dy = fastRand() < 0.25 ? -1 : fastRand() < 0.45 ? 1 : 0;
      const tx = x + dir;
      const ty = Math.max(0, Math.min(H - 1, y + dy));
      if (tx >= 0 && tx < W) {
        const ti = ty * W + tx;
        const tid = ids[ti];
        if (isBurrowable(tid) || tid === 0) {
          meta[idx] = packAnimalState(dir, AnimalMotionMode.FORAGE, 0, phase);
          vx[idx] = dir * 0.7;
          vy[idx] = (ty - y) * 0.5;
          this.ctx.swapCells(idx, ti);
          return 'handled';
        }
      }
      meta[idx] = packAnimalState(-dir, AnimalMotionMode.FORAGE, 0, phase);
      return 'handled';
    }

    const grounded = y === H - 1 || isSolidSupport(ids[idx + W]);
    if (!grounded) return 'none';

    const tx = x + dir;
    if (tx >= 0 && tx < W) {
      if (ids[y * W + tx] === 0) {
        vx[idx] = dir * 0.65;
        this.ctx.swapCells(idx, y * W + tx);
        return 'handled';
      }
      if (y > 0 && ids[(y - 1) * W + tx] === 0) {
        vx[idx] = dir * 0.65;
        vy[idx] = -0.5;
        this.ctx.swapCells(idx, (y - 1) * W + tx);
        return 'handled';
      }
    }
    meta[idx] = packAnimalState(-dir, AnimalMotionMode.IDLE, 0, phase);
    return 'handled';
  }

  private stepSpider(x: number, y: number, idx: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, meta, fastRand } = this.ctx;
    const rawMeta = meta[idx];
    let dir = unpackAnimalHeading(rawMeta, fastRand);
    const phase = (unpackAnimalPhase(rawMeta) + 1) & 15;

    const clinging =
      y === H - 1 ||
      y === 0 ||
      x === 0 ||
      x === W - 1 ||
      this.hasAnySolidNeighbor(x, y);

    if (!clinging) {
      if (y + 1 < H && ids[idx + W] === 0 && fastRand() < 0.75) {
        vy[idx] = 0.8;
        this.ctx.swapCells(idx, idx + W);
        return 'handled';
      }
      return 'none';
    }

    if (fastRand() < 0.08) dir = -dir;
    const climbUp = fastRand() < 0.45;

    // Zero-GC 5-direction surface traversal probe
    for (let k = 0; k < 5; k++) {
      let nx = x;
      let ny = y;
      if (climbUp) {
        if (k === 0) nx = x + dir;
        else if (k === 1) ny = y - 1;
        else if (k === 2) { nx = x + dir; ny = y - 1; }
        else if (k === 3) ny = y + 1;
        else nx = x - dir;
      } else {
        if (k === 0) nx = x + dir;
        else if (k === 1) { nx = x + dir; ny = y - 1; }
        else if (k === 2) { nx = x + dir; ny = y + 1; }
        else if (k === 3) ny = y - 1;
        else nx = x - dir;
      }

      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      const ni = ny * W + nx;
      if (ids[ni] === 0) {
        const nearSurface =
          ny === H - 1 ||
          ny === 0 ||
          nx === 0 ||
          nx === W - 1 ||
          this.hasAnySolidNeighbor(nx, ny);
        if (nearSurface || fastRand() < 0.06) {
          const nextDir = nx !== x ? Math.sign(nx - x) : dir;
          meta[idx] = packAnimalState(nextDir, AnimalMotionMode.CRUISE, 0, phase);
          vx[idx] = (nx - x) * 1.1;
          vy[idx] = (ny - y) * 1.1;
          this.ctx.swapCells(idx, ni);
          return 'handled';
        }
      }
    }

    meta[idx] = packAnimalState(-dir, AnimalMotionMode.IDLE, 0, phase);
    return 'handled';
  }

  private stepForagerInsect(x: number, y: number, idx: number, id: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, meta, fastRand } = this.ctx;
    const rawMeta = meta[idx];
    let dir = unpackAnimalHeading(rawMeta, fastRand);
    const phase = (unpackAnimalPhase(rawMeta) + 1) & 15;

    // Termites forage & chew wood/bamboo/straw into sawdust
    if (id === L.termite) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DIR4_X[k];
        const ny = y + DIR4_Y[k];
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        const ni = ny * W + nx;
        const nid = ids[ni];
        if ((nid === L.wood || nid === L.bamboo || nid === L.straw) && fastRand() < 0.25) {
          ids[ni] = L.sawdust;
          meta[idx] = packAnimalState(dir, AnimalMotionMode.FORAGE, 0, phase);
          this.ctx.recordReaction(1);
          this.ctx.swapCells(idx, ni);
          return 'handled';
        }
      }
    }

    // Ants tunnel through sand/dirt/mud
    if (id === L.ant && fastRand() < 0.28) {
      const tx = x + dir;
      const ty = fastRand() < 0.35 ? y + 1 : fastRand() < 0.55 ? y - 1 : y;
      if (tx >= 0 && tx < W && ty >= 0 && ty < H && isBurrowable(ids[ty * W + tx])) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.FORAGE, 0, phase);
        vx[idx] = dir * 1.0;
        vy[idx] = (ty - y) * 0.8;
        this.ctx.swapCells(idx, ty * W + tx);
        return 'handled';
      }
    }

    const grounded =
      y === H - 1 || isSolidSupport(ids[idx + W]) || this.hasAnySolidNeighbor(x, y);
    if (!grounded) return 'none';

    if (fastRand() < 0.08) dir = -dir;
    const tx = x + dir;

    if (tx >= 0 && tx < W && ids[y * W + tx] === 0) {
      meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
      vx[idx] = dir * 1.1;
      this.ctx.swapCells(idx, y * W + tx);
      return 'handled';
    }
    if (tx >= 0 && tx < W && y > 0 && ids[(y - 1) * W + tx] === 0) {
      meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
      vx[idx] = dir * 1.0;
      vy[idx] = -0.8;
      this.ctx.swapCells(idx, (y - 1) * W + tx);
      return 'handled';
    }
    if (y > 0 && ids[(y - 1) * W + x] === 0 && fastRand() < 0.45) {
      meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
      vy[idx] = -0.9;
      this.ctx.swapCells(idx, (y - 1) * W + x);
      return 'handled';
    }

    meta[idx] = packAnimalState(-dir, AnimalMotionMode.IDLE, 0, phase);
    return 'handled';
  }

  private stepWalker(x: number, y: number, idx: number, id: number): CreatureOutcome {
    const { width: W, height: H, ids, temps, vx, vy, meta, fastRand } = this.ctx;
    const rawMeta = meta[idx];
    let dir = unpackAnimalHeading(rawMeta, fastRand);
    const phase = (unpackAnimalPhase(rawMeta) + 1) & 15;
    meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);

    if (id === L.stinkBug && temps[idx] > 42 && y > 0 && ids[idx - W] === 0 && fastRand() < 0.25) {
      this.ctx.setCell(x, y - 1, L.stench);
      this.ctx.recordReaction(1);
    }

    // Humans swim/tread water gracefully
    if (id === L.human) {
      const inWater =
        (y > 0 && isWater(ids[idx - W])) ||
        (x > 0 && isWater(ids[idx - 1])) ||
        (x < W - 1 && isWater(ids[idx + 1]));
      if (inWater) {
        if (y > 0 && isWater(ids[idx - W])) {
          this.ctx.swapCells(idx, idx - W);
          return 'handled';
        }
        const tx = x + dir;
        if (tx >= 0 && tx < W && (ids[y * W + tx] === 0 || isWater(ids[y * W + tx]))) {
          vx[idx] = dir * 0.9;
          this.ctx.swapCells(idx, y * W + tx);
          return 'handled';
        }
        meta[idx] = packAnimalState(-dir, AnimalMotionMode.CRUISE, 0, phase);
        return 'handled';
      }
    }

    const moveProb =
      id === L.rat ? 0.9 : id === L.human ? 0.65 : id === L.stinkBug ? 0.48 : 0.22;

    const grounded =
      y === H - 1 ||
      isSolidSupport(ids[idx + W]) ||
      (id === L.snail && this.hasAnySolidNeighbor(x, y));

    if (!grounded) return 'none';
    if (fastRand() > moveProb) {
      meta[idx] = packAnimalState(dir, AnimalMotionMode.IDLE, 0, phase);
      return 'handled';
    }

    const turnProb = id === L.rat ? 0.06 : id === L.human ? 0.035 : 0.05;
    if (fastRand() < turnProb) dir = -dir;

    const tx = x + dir;
    if (tx >= 0 && tx < W) {
      if (ids[y * W + tx] === 0) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
        vx[idx] = dir * (id === L.rat ? 1.5 : id === L.human ? 1.15 : 0.7);
        this.ctx.swapCells(idx, y * W + tx);
        return 'handled';
      }
      if (y > 0 && ids[(y - 1) * W + tx] === 0) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
        vx[idx] = dir * 1.1;
        vy[idx] = -0.8;
        this.ctx.swapCells(idx, (y - 1) * W + tx);
        return 'handled';
      }
      if (
        (id === L.human || id === L.rat) &&
        y > 1 &&
        ids[(y - 2) * W + tx] === 0 &&
        ids[(y - 1) * W + x] === 0
      ) {
        meta[idx] = packAnimalState(dir, AnimalMotionMode.LEAP, 0, phase);
        vx[idx] = dir * 1.2;
        vy[idx] = -1.4;
        this.ctx.swapCells(idx, (y - 2) * W + tx);
        return 'handled';
      }
    }

    if (
      id === L.snail &&
      y > 0 &&
      ids[(y - 1) * W + x] === 0 &&
      this.hasAnySolidNeighbor(x, y - 1)
    ) {
      meta[idx] = packAnimalState(dir, AnimalMotionMode.CRUISE, 0, phase);
      vy[idx] = -0.5;
      this.ctx.swapCells(idx, (y - 1) * W + x);
      return 'handled';
    }

    meta[idx] = packAnimalState(-dir, AnimalMotionMode.IDLE, 0, phase);
    vx[idx] = 0;
    return 'handled';
  }

  private stepCellMicrobe(x: number, y: number, idx: number): CreatureOutcome {
    const { width: W, height: H, ids, temps, vx, vy, fastRand } = this.ctx;
    const inLiquid =
      (x > 0 && (isWater(ids[idx - 1]) || ids[idx - 1] === L.primordialSoup)) ||
      (x < W - 1 && (isWater(ids[idx + 1]) || ids[idx + 1] === L.primordialSoup)) ||
      (y > 0 && (isWater(ids[idx - W]) || ids[idx - W] === L.primordialSoup)) ||
      (y < H - 1 && (isWater(ids[idx + W]) || ids[idx + W] === L.primordialSoup));

    if (!inLiquid) return 'none';

    const ox = fastRand() < 0.34 ? -1 : fastRand() < 0.5 ? 1 : 0;
    const oy = fastRand() < 0.34 ? -1 : fastRand() < 0.5 ? 1 : 0;
    const nx = x + ox;
    const ny = y + oy;
    if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
      const ni = ny * W + nx;
      const nid = ids[ni];
      if (isWater(nid) || nid === L.primordialSoup) {
        if (
          temps[idx] > 8 &&
          temps[idx] < 45 &&
          fastRand() < 0.012 &&
          this.countSameNeighbors(x, y, L.cell) < 3
        ) {
          this.ctx.setCell(nx, ny, L.cell);
          this.ctx.recordReaction(1);
          return 'grew';
        }
        vx[idx] = ox * 0.6;
        vy[idx] = oy * 0.6;
        this.ctx.swapCells(idx, ni);
        return 'handled';
      }
    }
    return 'handled';
  }

  // -------------------------------------------------------------------------
  // BOTANICAL PLANT GROWTH STATE MACHINES
  // Lifecycle: SEED -> SPROUT -> GROWING -> BLOOMING -> MATURE
  // -------------------------------------------------------------------------

  private stepPlant(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);

    if (stage === PlantStage.UNINITIALIZED) {
      budget = 6 + Math.floor(fastRand() * 6); // 6..11
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }

    const boosted = this.hasAdjacentBoost(x, y);
    if (stage === PlantStage.MATURE) {
      if (boosted && fastRand() < 0.04 * probMul && this.countSameNeighbors(x, y, L.plant) < 3) {
        stage = PlantStage.GROWING;
        budget = 3;
        meta[idx] = packPlantState(stage, budget);
      } else {
        return 'handled';
      }
    }

    if (budget <= 0) {
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      return 'handled';
    }

    const growChance = Math.min(0.85, (boosted ? 0.075 : 0.028) * probMul);
    if (fastRand() > growChance) return 'handled';

    if (this.countSameNeighbors(x, y, L.plant) >= 4) {
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      return 'handled';
    }

    const ox = fastRand() < 0.52 ? 0 : fastRand() < 0.5 ? -1 : 1;
    const nx = x + ox;
    const ny = y - 1;
    if (nx >= 0 && nx < W && ny >= 0) {
      const ni = ny * W + nx;
      if (ids[ni] === 0 || ids[ni] === L.water) {
        const nextBudget = budget - 1;
        const nextStage = nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE;
        this.ctx.setCell(nx, ny, L.plant);
        meta[ni] = packPlantState(nextStage, nextBudget);

        if (budget > 3 && fastRand() < 0.25) {
          const bx = x + (ox === 0 ? (fastRand() < 0.5 ? -1 : 1) : -ox);
          if (bx >= 0 && bx < W && ids[y * W + bx] === 0) {
            this.ctx.setCell(bx, y, L.plant);
            meta[y * W + bx] = packPlantState(PlantStage.GROWING, Math.max(0, budget - 3));
          }
        }
        meta[idx] = packPlantState(PlantStage.MATURE, 0);
        this.ctx.recordReaction(1);
        return 'grew';
      }
    }
    return 'handled';
  }

  private stepGrass(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);

    if (stage === PlantStage.UNINITIALIZED) {
      budget = 2 + Math.floor(fastRand() * 3); // 2..4 blade height
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }

    const boosted = this.hasAdjacentBoost(x, y);
    const growProb = Math.min(0.85, (boosted ? 0.07 : 0.026) * probMul);
    if (fastRand() > growProb) return 'handled';

    // 1. Lateral turf spreading across exposed soil
    const sideDir = fastRand() < 0.5 ? -1 : 1;
    const sx = x + sideDir;
    if (sx >= 0 && sx < W) {
      for (let dy = -1; dy <= 1; dy++) {
        const sy = y + dy;
        if (sy <= 0 || sy >= H) continue;
        const groundId = ids[sy * W + sx];
        const aboveIdx = (sy - 1) * W + sx;
        if (
          (groundId === L.dirt || groundId === L.mud || groundId === L.claySoil || groundId === L.mulch) &&
          ids[aboveIdx] === 0
        ) {
          this.ctx.setCell(sx, sy - 1, L.grass);
          meta[aboveIdx] = packPlantState(PlantStage.GROWING, 1 + Math.floor(fastRand() * 3));
          this.ctx.recordReaction(1);
          return 'grew';
        }
      }
    }

    // 2. Vertical blade extension
    if (stage !== PlantStage.MATURE && budget > 0 && y > 0 && (ids[idx - W] === 0 || ids[idx - W] === L.water)) {
      if (this.countSameNeighbors(x, y - 1, L.grass) <= 2) {
        const nextBudget = budget - 1;
        this.ctx.setCell(x, y - 1, L.grass);
        meta[idx - W] = packPlantState(
          nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
          nextBudget
        );
        meta[idx] = packPlantState(PlantStage.MATURE, 0);
        this.ctx.recordReaction(1);
        return 'grew';
      }
    }
    return 'handled';
  }

  private stepSapling(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    const grounded =
      y === H - 1 ||
      ids[idx + W] === L.wood ||
      isSoil(ids[idx + W]) ||
      isSolidSupport(ids[idx + W]);

    if (!grounded) return 'none';

    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 10 + Math.floor(fastRand() * 7); // 10..16 trunk height
      stage = PlantStage.SPROUT;
      meta[idx] = packPlantState(stage, budget);
    }

    const boosted = this.hasAdjacentBoost(x, y);
    if (fastRand() > Math.min(0.9, (boosted ? 0.14 : 0.055) * probMul)) return 'handled';

    // BLOOMING stage: crown opens into lush foliage canopy & transitions to MATURE
    if (stage === PlantStage.BLOOMING || budget <= 1 || y <= 3) {
      const canopyR = 3 + Math.floor(fastRand() * 2);
      for (let oy = -canopyR; oy <= 1; oy++) {
        for (let ox = -canopyR; ox <= canopyR; ox++) {
          if (ox * ox + oy * oy > canopyR * canopyR + 1) continue;
          const cx = x + ox;
          const cy = y + oy;
          if (cx < 0 || cx >= W || cy < 0 || cy >= H) continue;
          const ci = cy * W + cx;
          if (ids[ci] === 0 && fastRand() < 0.78) {
            this.ctx.setCell(cx, cy, fastRand() < 0.08 ? L.petal : L.plant);
            meta[ci] = packPlantState(PlantStage.MATURE, 0);
          }
        }
      }
      ids[idx] = L.plant;
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.recordReaction(2);
      return 'grew';
    }

    // SPROUT -> GROWING -> BLOOMING trunk progression
    const sway = fastRand() < 0.72 ? 0 : fastRand() < 0.5 ? -1 : 1;
    const nx = Math.max(0, Math.min(W - 1, x + sway));
    const ny = y - 1;
    const ni = ny * W + nx;

    if (ids[ni] === 0 || ids[ni] === L.water || ids[ni] === L.plant) {
      const nextBudget = budget - 1;
      const nextStage =
        nextBudget <= 2 ? PlantStage.BLOOMING : PlantStage.GROWING;
      ids[idx] = L.wood;
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.setCell(nx, ny, L.sapling);
      meta[ni] = packPlantState(nextStage, nextBudget);

      if (budget >= 4 && budget <= 8 && fastRand() < 0.25) {
        const bx = x + (fastRand() < 0.5 ? -1 : 1);
        if (bx >= 0 && bx < W && ids[y * W + bx] === 0) {
          this.ctx.setCell(bx, y, L.wood);
          meta[y * W + bx] = packPlantState(PlantStage.MATURE, 0);
          if (y > 0 && ids[(y - 1) * W + bx] === 0) {
            this.ctx.setCell(bx, y - 1, L.plant);
            meta[(y - 1) * W + bx] = packPlantState(PlantStage.GROWING, 3);
          }
        }
      }
      this.ctx.recordReaction(1);
      return 'grew';
    }

    return 'handled';
  }

  private stepPinecone(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    const grounded = y === H - 1 || isSoil(ids[idx + W]) || isSolidSupport(ids[idx + W]);
    if (!grounded) return 'none';

    if (unpackPlantStage(meta[idx]) === PlantStage.UNINITIALIZED) {
      meta[idx] = packPlantState(PlantStage.SEED, 12);
    }

    const onFertile = y < H - 1 && (isSoil(ids[idx + W]) || ids[idx + W] === L.sand);
    const chance = Math.min(
      0.8,
      (this.hasAdjacentBoost(x, y) ? 0.08 : onFertile ? 0.022 : 0.008) * probMul
    );
    if (fastRand() < chance) {
      this.ctx.setCell(x, y, L.sapling);
      meta[idx] = packPlantState(PlantStage.SPROUT, 12 + Math.floor(fastRand() * 6));
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepSeed(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    const grounded = y === H - 1 || isSoil(ids[idx + W]) || isSolidSupport(ids[idx + W]);
    const wet = this.hasAdjacentBoost(x, y);
    if (!grounded && !wet) return 'none';

    if (unpackPlantStage(meta[idx]) === PlantStage.UNINITIALIZED) {
      meta[idx] = packPlantState(PlantStage.SEED, 8);
    }

    const onFertile = y < H - 1 && (isSoil(ids[idx + W]) || ids[idx + W] === L.sand);
    const sproutProb = Math.min(0.85, (wet ? 0.14 : onFertile ? 0.045 : 0.015) * probMul);
    if (fastRand() < sproutProb) {
      this.ctx.setCell(x, y, L.plant);
      meta[idx] = packPlantState(PlantStage.SPROUT, 7 + Math.floor(fastRand() * 5));
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepFlowerSeed(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    const grounded =
      y === H - 1 ||
      ids[idx + W] === L.plant ||
      isSoil(ids[idx + W]) ||
      isSolidSupport(ids[idx + W]);

    if (!grounded) return 'none';

    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 4 + Math.floor(fastRand() * 4); // 4..7 stem height
      stage = PlantStage.SEED;
      meta[idx] = packPlantState(stage, budget);
    }

    const boosted = this.hasAdjacentBoost(x, y);
    if (fastRand() > Math.min(0.9, (boosted ? 0.14 : 0.055) * probMul)) return 'handled';

    // BLOOMING stage -> crown bursts into colorful petals + pollen
    if (stage === PlantStage.BLOOMING || budget <= 1 || y <= 2) {
      for (let i = 0; i < 5; i++) {
        const px = x + BLOOM_X[i];
        const py = y + BLOOM_Y[i];
        if (px >= 0 && px < W && py >= 0 && py < H && ids[py * W + px] === 0) {
          this.ctx.setCell(px, py, L.petal);
          meta[py * W + px] = packPlantState(PlantStage.MATURE, 0);
        }
      }
      if (y >= 2 && ids[(y - 2) * W + x] === 0 && fastRand() < 0.6) {
        this.ctx.setCell(x, y - 2, L.pollen);
      }
      ids[idx] = L.petal;
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.recordReaction(2);
      return 'grew';
    }

    const sway = fastRand() < 0.7 ? 0 : fastRand() < 0.5 ? -1 : 1;
    const nx = Math.max(0, Math.min(W - 1, x + sway));
    const ny = y - 1;
    const ni = ny * W + nx;
    if (ids[ni] === 0 || ids[ni] === L.water) {
      const nextBudget = budget - 1;
      const nextStage =
        nextBudget <= 1
          ? PlantStage.BLOOMING
          : stage === PlantStage.SEED
            ? PlantStage.SPROUT
            : PlantStage.GROWING;
      ids[idx] = L.plant;
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.setCell(nx, ny, L.flowerSeed);
      meta[ni] = packPlantState(nextStage, nextBudget);
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepCactus(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 8 + Math.floor(fastRand() * 6);
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }
    if (stage === PlantStage.MATURE || budget <= 0) return 'handled';

    const boosted = this.hasAdjacentBoost(x, y);
    if (fastRand() > Math.min(0.85, (boosted ? 0.065 : 0.032) * probMul)) return 'handled';

    if (y > 0 && ids[idx - W] === 0) {
      const nextBudget = budget - 1;
      this.ctx.setCell(x, y - 1, L.cactus);
      meta[idx - W] = packPlantState(
        nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
        nextBudget
      );
      if (budget >= 4 && budget <= 7 && fastRand() < 0.22) {
        const side = fastRand() < 0.5 ? -1 : 1;
        const ax = x + side;
        const ax2 = x + side * 2;
        if (ax >= 0 && ax < W && ids[y * W + ax] === 0) {
          this.ctx.setCell(ax, y, L.cactus);
          meta[y * W + ax] = packPlantState(PlantStage.MATURE, 0);
          if (ax2 >= 0 && ax2 < W && y > 0 && ids[(y - 1) * W + ax2] === 0) {
            this.ctx.setCell(ax2, y - 1, L.cactus);
            meta[(y - 1) * W + ax2] = packPlantState(PlantStage.GROWING, 3);
          }
        }
      }
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepBambooPlant(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 14 + Math.floor(fastRand() * 10);
      stage = PlantStage.SPROUT;
      meta[idx] = packPlantState(stage, budget);
    }
    if (stage === PlantStage.MATURE || budget <= 0) return 'handled';

    const boosted = this.hasAdjacentBoost(x, y);
    if (fastRand() > Math.min(0.92, (boosted ? 0.16 : 0.085) * probMul)) return 'handled';

    if (y > 0 && (ids[idx - W] === 0 || ids[idx - W] === L.water)) {
      const nextBudget = budget - 1;
      ids[idx] = L.bamboo;
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.setCell(x, y - 1, L.bambooPlant);
      meta[idx - W] = packPlantState(
        nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
        nextBudget
      );

      if (budget % 4 === 0 && fastRand() < 0.5) {
        const side = fastRand() < 0.5 ? -1 : 1;
        const lx = x + side;
        if (lx >= 0 && lx < W && ids[y * W + lx] === 0) {
          this.ctx.setCell(lx, y, L.plant);
          meta[y * W + lx] = packPlantState(PlantStage.GROWING, 2);
        }
      }
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepVine(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 10 + Math.floor(fastRand() * 10);
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }
    if (stage === PlantStage.MATURE || budget <= 0) return 'handled';

    const boosted = this.hasAdjacentBoost(x, y);
    if (fastRand() > Math.min(0.85, (boosted ? 0.08 : 0.036) * probMul)) return 'handled';

    if (this.countSameNeighbors(x, y, L.vine) >= 3) {
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      return 'handled';
    }

    const preferDown = fastRand() < 0.72;
    const dx = preferDown
      ? fastRand() < 0.75
        ? 0
        : fastRand() < 0.5
          ? -1
          : 1
      : fastRand() < 0.5
        ? -1
        : 1;
    const dy = preferDown ? 1 : 0;
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && nx < W && ny >= 0 && ny < H && ids[ny * W + nx] === 0) {
      const nextBudget = budget - 1;
      this.ctx.setCell(nx, ny, L.vine);
      meta[ny * W + nx] = packPlantState(
        nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
        nextBudget
      );
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepAlgae(x: number, y: number, idx: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 6 + Math.floor(fastRand() * 6);
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }

    if (y > 0 && isWater(ids[idx - W])) {
      this.ctx.swapCells(idx, idx - W);
      return 'handled';
    }

    const atSurface =
      y > 0 &&
      ids[idx - W] === 0 &&
      ((y + 1 < H && isWater(ids[idx + W])) ||
        (x > 0 && isWater(ids[idx - 1])) ||
        (x < W - 1 && isWater(ids[idx + 1])));

    if (atSurface && stage !== PlantStage.MATURE && budget > 0 && fastRand() < 0.03) {
      const dir = fastRand() < 0.5 ? -1 : 1;
      const sx = x + dir;
      if (sx >= 0 && sx < W && isWater(ids[y * W + sx]) && ids[(y - 1) * W + sx] === 0) {
        const nextBudget = budget - 1;
        this.ctx.setCell(sx, y, L.algae);
        meta[y * W + sx] = packPlantState(
          nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
          nextBudget
        );
        meta[idx] = packPlantState(PlantStage.MATURE, 0);
        this.ctx.recordReaction(1);
        return 'grew';
      }
    }
    return atSurface ? 'handled' : 'none';
  }

  private stepKelp(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 10 + Math.floor(fastRand() * 12);
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }
    if (stage === PlantStage.MATURE || budget <= 0 || y <= 1) return 'handled';

    if (fastRand() > Math.min(0.85, 0.045 * probMul)) return 'handled';

    const sway = fastRand() < 0.65 ? 0 : fastRand() < 0.5 ? -1 : 1;
    const nx = Math.max(0, Math.min(W - 1, x + sway));
    const ny = y - 1;
    const ni = ny * W + nx;
    if (isWater(ids[ni]) && ny > 0 && isWater(ids[ni - W])) {
      const nextBudget = budget - 1;
      this.ctx.setCell(nx, ny, L.kelp);
      meta[ni] = packPlantState(
        nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
        nextBudget
      );
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepCoral(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 5 + Math.floor(fastRand() * 5);
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }
    if (stage === PlantStage.MATURE || budget <= 0) return 'handled';

    if (fastRand() > Math.min(0.8, 0.025 * probMul)) return 'handled';
    if (this.countSameNeighbors(x, y, L.coral) >= 3) {
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      return 'handled';
    }

    const ox = fastRand() < 0.4 ? 0 : fastRand() < 0.5 ? -1 : 1;
    const nx = x + ox;
    const ny = y - 1;
    if (nx >= 0 && nx < W && ny >= 0 && isWater(ids[ny * W + nx])) {
      const nextBudget = budget - 1;
      this.ctx.setCell(nx, ny, L.coral);
      meta[ny * W + nx] = packPlantState(
        nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
        nextBudget
      );
      if (budget > 3 && fastRand() < 0.35) {
        const bx = x - ox;
        if (bx >= 0 && bx < W && isWater(ids[ny * W + bx])) {
          this.ctx.setCell(bx, ny, L.coral);
          meta[ny * W + bx] = packPlantState(PlantStage.GROWING, Math.max(0, budget - 2));
        }
      }
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepMushroomSpore(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    const grounded =
      y === H - 1 ||
      isSoil(ids[idx + W]) ||
      ids[idx + W] === L.wood ||
      isSolidSupport(ids[idx + W]);
    if (!grounded) return 'none';

    const prob = Math.min(0.85, (this.hasAdjacentBoost(x, y) ? 0.09 : 0.032) * probMul);
    if (fastRand() < prob) {
      ids[idx] = L.mycelium;
      meta[idx] = packPlantState(PlantStage.MATURE, 0);
      if (y >= 2 && ids[idx - W] === 0 && ids[idx - 2 * W] === 0) {
        this.ctx.setCell(x, y - 1, L.mycelium);
        this.ctx.setCell(x, y - 2, L.mycelium);
        if (x > 0 && ids[(y - 2) * W + x - 1] === 0) this.ctx.setCell(x - 1, y - 2, L.mycelium);
        if (x < W - 1 && ids[(y - 2) * W + x + 1] === 0) this.ctx.setCell(x + 1, y - 2, L.mycelium);
      }
      this.ctx.recordReaction(1);
      return 'grew';
    }
    return 'handled';
  }

  private stepLichen(x: number, y: number, idx: number, probMul: number): CreatureOutcome {
    const { width: W, height: H, ids, meta, fastRand } = this.ctx;
    let stage = unpackPlantStage(meta[idx]);
    let budget = unpackPlantBudget(meta[idx]);
    if (stage === PlantStage.UNINITIALIZED) {
      budget = 5 + Math.floor(fastRand() * 5);
      stage = PlantStage.GROWING;
      meta[idx] = packPlantState(stage, budget);
    }
    if (stage === PlantStage.MATURE || budget <= 0) return 'handled';
    if (fastRand() > Math.min(0.75, 0.018 * probMul)) return 'handled';

    const pick = Math.floor(fastRand() * 4);
    const nx = x + DIR4_X[pick];
    const ny = y + DIR4_Y[pick];
    if (nx >= 0 && nx < W && ny >= 0 && ny < H && ids[ny * W + nx] === 0) {
      let nearStone = false;
      for (let i = 0; i < 4; i++) {
        const sx = nx + DIR4_X[i];
        const sy = ny + DIR4_Y[i];
        if (sx >= 0 && sx < W && sy >= 0 && sy < H && isStone(ids[sy * W + sx])) {
          nearStone = true;
          break;
        }
      }
      if (nearStone) {
        const nextBudget = budget - 1;
        this.ctx.setCell(nx, ny, L.lichen);
        meta[ny * W + nx] = packPlantState(
          nextBudget > 0 ? PlantStage.GROWING : PlantStage.MATURE,
          nextBudget
        );
        meta[idx] = packPlantState(PlantStage.MATURE, 0);
        this.ctx.recordReaction(1);
        return 'grew';
      }
    }
    return 'handled';
  }

  private stepPollen(x: number, y: number, idx: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, meta, fastRand } = this.ctx;
    if (y + 1 < H && isSoil(ids[idx + W])) {
      if (fastRand() < (this.hasAdjacentBoost(x, y) ? 0.05 : 0.01)) {
        this.ctx.setCell(x, y, L.flowerSeed);
        meta[idx] = packPlantState(PlantStage.SEED, 5);
        this.ctx.recordReaction(1);
        return 'grew';
      }
      return 'handled';
    }

    if (fastRand() < 0.55) {
      const dx = fastRand() < 0.4 ? -1 : fastRand() < 0.8 ? 1 : 0;
      const dy = fastRand() < 0.65 ? 1 : 0;
      const nx = Math.max(0, Math.min(W - 1, x + dx));
      const ny = Math.max(0, Math.min(H - 1, y + dy));
      if (ids[ny * W + nx] === 0) {
        vx[idx] = dx * 0.4;
        vy[idx] = dy * 0.35;
        this.ctx.swapCells(idx, ny * W + nx);
      }
    }
    return 'handled';
  }

  private stepPetal(x: number, y: number, idx: number): CreatureOutcome {
    const { width: W, height: H, ids, vx, vy, fastRand } = this.ctx;
    const supported =
      (y + 1 < H &&
        (ids[idx + W] === L.plant || ids[idx + W] === L.petal || ids[idx + W] === L.flowerSeed)) ||
      (x > 0 && (ids[idx - 1] === L.plant || ids[idx - 1] === L.petal)) ||
      (x < W - 1 && (ids[idx + 1] === L.plant || ids[idx + 1] === L.petal));

    if (supported) return 'handled';

    if (y + 1 < H && fastRand() < 0.45) {
      const dx = fastRand() < 0.35 ? -1 : fastRand() < 0.7 ? 1 : 0;
      const nx = Math.max(0, Math.min(W - 1, x + dx));
      const ny = y + 1;
      if (ids[ny * W + nx] === 0) {
        vx[idx] = dx * 0.4;
        vy[idx] = 0.35;
        this.ctx.swapCells(idx, ny * W + nx);
      }
    }
    return 'handled';
  }
}
