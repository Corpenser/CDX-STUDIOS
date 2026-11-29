import { BiologicalLifecycleManager } from './biologicalLifecycleManager';
import { CreatureContext, CreatureEngine } from './creatureEngine';
import { ELEMENTS, ELEMENT_BY_ID, getElementId, hexToRgb } from './elements';
import { evaluateCellReactions, ReactionContext } from './reactions';
import { BrushShape, CellInspection, GravityWell, MatterState, TelemetrySample, ToolId } from './types';

/**
 * Pure zero-GC trail buffer updater for WebGL & Canvas2D trail rendering mode.
 * Decays previous particle positions using integer fixed-point multiplication
 * and stamps active/moving/emissive particles into trailOut (RGBA8).
 */
export function updateTrailBuffer(
  ids: Uint16Array,
  vx: Float32Array,
  vy: Float32Array,
  albedoBytes: Uint8Array,
  stateBytes: Uint8Array,
  trailOut: Uint8Array,
  decay: number
): void {
  const clampedDecay = Math.max(0.5, Math.min(0.97, decay));
  const decayByte = Math.round(clampedDecay * 256);
  const cellCount = ids.length;

  for (let i = 0; i < cellCount; i++) {
    const off = i << 2;

    // 1. Decay existing trail pixel (fast fixed-point bitshift, zero allocations)
    const tr = (trailOut[off] * decayByte) >> 8;
    const tg = (trailOut[off + 1] * decayByte) >> 8;
    const tb = (trailOut[off + 2] * decayByte) >> 8;
    const ta = (trailOut[off + 3] * decayByte) >> 8;

    // Snap faint residue cleanly to 0 so background stays pure obsidian
    if (ta < 6) {
      trailOut[off] = 0;
      trailOut[off + 1] = 0;
      trailOut[off + 2] = 0;
      trailOut[off + 3] = 0;
    } else {
      trailOut[off] = tr;
      trailOut[off + 1] = tg;
      trailOut[off + 2] = tb;
      trailOut[off + 3] = ta;
    }

    // 2. Deposit new chromatic trail for active/moving/luminous particles
    const id = ids[i];
    if (id === 0) continue;

    const speed = Math.abs(vx[i]) + Math.abs(vy[i]);
    const phase = stateBytes[off];
    const heat = stateBytes[off + 1];
    const charge = stateBytes[off + 2];
    const glow = stateBytes[off + 3];

    // Active particles: moving powders/liquids, gases, energy, hot or charged cells
    const isMoving = speed > 0.18;
    const isDynamicPhase = phase >= 165; // liquid, gas, energy
    const isEmissive = heat > 40 || charge > 40 || glow > 110;

    if (isMoving || isEmissive || (isDynamicPhase && speed > 0.04)) {
      const intensity = Math.min(
        255,
        Math.round(
          (isMoving ? Math.min(1, speed * 0.55) * 215 : 0) +
            (isEmissive ? 130 : 0) +
            (isDynamicPhase ? 75 : 0)
        )
      );
      if (intensity > trailOut[off + 3]) {
        trailOut[off] = albedoBytes[off];
        trailOut[off + 1] = albedoBytes[off + 1];
        trailOut[off + 2] = albedoBytes[off + 2];
        trailOut[off + 3] = intensity;
      }
    }
  }
}

interface GridSnapshot {
  ids: Uint16Array;
  temps: Int16Array;
  tint: Uint32Array;
}

const AMBIENT_TEMP = 20;
const MAX_UNDO = 12;

export class SandboxSimulation {
  public width: number;
  public height: number;
  public size: number;

  // Zero-GC TypedArray pools
  public ids: Uint16Array;
  public temps: Float32Array;
  public tempNext: Float32Array;
  public vx: Float32Array;
  public vy: Float32Array;
  public variant: Uint8Array;
  public charge: Uint8Array;
  public tint: Uint32Array; // 0 = no tint, else 0xRRGGBB
  public meta: Uint16Array; // e.g., cloned element id for Cloner
  private stepped: Uint8Array;

  public tickCount = 0;
  public startTimeMs = Date.now();
  public totalReactions = 0;
  private reactionsInWindow = 0;
  private lastWindowMs = Date.now();
  private reactionsPerSec = 0;

  // Global gravity vector (m/s², default Earth down)
  public gravityX = 0;
  public gravityY = 9.81;
  public gravityWells: GravityWell[] = [];

  // Reusable element count histogram for zero-GC telemetry (supports 1000+ elements)
  private readonly countHist = new Uint32Array(1024);
  private undoStack: GridSnapshot[] = [];
  private redoStack: GridSnapshot[] = [];
  private readonly portalOutXs = new Int16Array(64);
  private readonly portalOutYs = new Int16Array(64);
  private portalOutCount = 0;

  // Cached commonly referenced IDs for fast inner loops
  private readonly ID_WATER = getElementId('water');
  private readonly ID_SALTWATER = getElementId('saltwater');
  private readonly ID_SALT = getElementId('salt');
  private readonly ID_ICE = getElementId('ice');
  private readonly ID_SNOW = getElementId('snow');
  private readonly ID_STEAM = getElementId('steam');
  private readonly ID_FIRE = getElementId('fire');
  private readonly ID_COLD_FIRE = getElementId('cold_fire');
  private readonly ID_SMOKE = getElementId('smoke');
  private readonly ID_PLASMA = getElementId('plasma');
  private readonly ID_SPARK = getElementId('spark');
  private readonly ID_EMBER = getElementId('ember');
  private readonly ID_LAVA = getElementId('lava');
  private readonly ID_BASALT = getElementId('basalt');
  private readonly ID_OBSIDIAN = getElementId('obsidian');
  private readonly ID_SAND = getElementId('sand');
  private readonly ID_GLASS = getElementId('glass');
  private readonly ID_GLASS_SHARD = getElementId('glass_shard');
  private readonly ID_DIRT = getElementId('dirt');
  private readonly ID_MUD = getElementId('mud');
  private readonly ID_ASH = getElementId('ash');
  private readonly ID_ROCK = getElementId('rock');
  private readonly ID_GRAVEL = getElementId('gravel');
  private readonly ID_BRICK = getElementId('brick');
  private readonly ID_CLAY = getElementId('clay');
  private readonly ID_ACID = getElementId('acid');
  private readonly ID_NEUTRON = getElementId('neutron');
  private readonly ID_SPOUT = getElementId('spout');
  private readonly ID_HEATER = getElementId('heater');
  private readonly ID_COOLER = getElementId('cooler');
  private readonly ID_VOID = getElementId('void_drain');
  private readonly ID_CLONER = getElementId('cloner');
  private readonly ID_SLOW_CLONER = getElementId('slow_cloner');
  private readonly ID_E_CLONER = getElementId('e_cloner');
  private readonly ID_FLOATING_CLONER = getElementId('floating_cloner');
  private readonly ID_BATTERY = getElementId('battery');
  private readonly ID_FAN = getElementId('fan');
  private readonly ID_BLACK_HOLE = getElementId('black_hole');
  private readonly ID_ANTIMATTER = getElementId('antimatter');
  private readonly ID_LIGHTNING = getElementId('lightning');
  private readonly ID_OIL = getElementId('oil');
  private readonly ID_MERCURY = getElementId('el_hg');
  private readonly ID_SODIUM = getElementId('el_na');
  private readonly ID_POTASSIUM = getElementId('el_k');
  private readonly ID_URANIUM = getElementId('el_u');
  private readonly ID_IRON = getElementId('el_fe');
  private readonly ID_STEEL = getElementId('steel');
  private readonly ID_WAX = getElementId('wax');
  private readonly ID_ROCK_WALL = getElementId('rock_wall');
  private readonly ID_VINEGAR = getElementId('vinegar');
  private readonly ID_BAKING_SODA = getElementId('baking_soda');
  private readonly ID_GOLD = getElementId('el_au');
  private readonly ID_COPPER = getElementId('el_cu');
  private readonly ID_NEON = getElementId('el_ne');
  private readonly ID_DYE = getElementId('dye');
  private readonly ID_LYE = getElementId('lye');
  private readonly ID_MIDAS_TOUCH = getElementId('midas_touch');
  private readonly ID_RAIN_CLOUD = getElementId('rain_cloud');
  private readonly ID_SNOW_CLOUD = getElementId('snow_cloud');
  private readonly ID_HAIL_CLOUD = getElementId('hail_cloud');
  private readonly ID_THUNDER_CLOUD = getElementId('thunder_cloud');
  private readonly ID_ACID_CLOUD = getElementId('acid_cloud');
  private readonly ID_FIRE_CLOUD = getElementId('fire_cloud');
  private readonly ID_BURNER = getElementId('burner');
  private readonly ID_TORCH = getElementId('torch');
  private readonly ID_UDDER = getElementId('udder');
  private readonly ID_MILK = getElementId('milk');
  private readonly ID_SUN = getElementId('sun');
  private readonly ID_LIGHT = getElementId('light');
  private readonly ID_MIXER = getElementId('mixer');
  private readonly ID_GRINDER = getElementId('grinder');
  private readonly ID_PUSHER = getElementId('pusher');
  private readonly ID_PORTAL_IN = getElementId('portal_in');
  private readonly ID_PORTAL_OUT = getElementId('portal_out');
  private readonly ID_LIGHT_BULB = getElementId('light_bulb');
  private readonly ID_LED = getElementId('led');
  private readonly ID_PRESSURE_PLATE = getElementId('pressure_plate');
  private readonly ID_FILLER = getElementId('filler');
  private readonly ID_RANDOM = getElementId('random');
  private readonly ID_FIREWORK = getElementId('firework');
  private readonly ID_ROCKET = getElementId('rocket');
  private readonly ID_SMOKE_GRENADE = getElementId('smoke_grenade');
  private readonly ID_PARTY_POPPER = getElementId('party_popper');
  private readonly ID_LANDMINE = getElementId('landmine');
  private readonly ID_TORNADO = getElementId('tornado');
  private readonly ID_EARTHQUAKE = getElementId('earthquake');
  private readonly ID_TSUNAMI = getElementId('tsunami');
  private readonly ID_COLD_BOMB = getElementId('cold_bomb');
  private readonly ID_NUKE = getElementId('nuke');
  private readonly ID_H_BOMB = getElementId('h_bomb');
  private readonly ID_DIRTY_BOMB = getElementId('dirty_bomb');
  private readonly ID_EMP_BOMB = getElementId('emp_bomb');
  private readonly ID_FLASHBANG = getElementId('flashbang');
  private readonly ID_CONFETTI = getElementId('confetti');
  private readonly ID_GLITTER = getElementId('glitter');
  private readonly ID_RAINBOW = getElementId('rainbow');
  private readonly ID_RADIATION = getElementId('radiation');
  private readonly ID_WHEAT = getElementId('wheat');
  private readonly ID_FLOUR = getElementId('flour');
  private readonly ID_CORN = getElementId('corn');
  private readonly ID_WARP = getElementId('warp');
  private readonly ID_ANTIPOWDER = getElementId('antipowder');
  private readonly ID_ANTIFLUID = getElementId('antifluid');

  private rngState = 0x12345678;
  private reactionCtx: ReactionContext;
  private creatureCtx: CreatureContext;
  public readonly creatures: CreatureEngine;
  public readonly lifecycle: BiologicalLifecycleManager;

  constructor(width = 224, height = 126) {
    this.width = width;
    this.height = height;
    this.size = width * height;
    this.ids = new Uint16Array(this.size);
    this.temps = new Float32Array(this.size);
    this.tempNext = new Float32Array(this.size);
    this.vx = new Float32Array(this.size);
    this.vy = new Float32Array(this.size);
    this.variant = new Uint8Array(this.size);
    this.charge = new Uint8Array(this.size);
    this.tint = new Uint32Array(this.size);
    this.meta = new Uint16Array(this.size);
    this.stepped = new Uint8Array(this.size);
    this.temps.fill(AMBIENT_TEMP);
    this.tempNext.fill(AMBIENT_TEMP);

    this.reactionCtx = {
      width: this.width,
      height: this.height,
      ids: this.ids,
      temps: this.temps,
      vx: this.vx,
      vy: this.vy,
      fastRand: () => this.fastRand(),
      triggerExplosion: (cx, cy, r, h) => this.triggerExplosion(cx, cy, r, h),
      recordReaction: (c) => this.recordReaction(c),
    };

    this.creatureCtx = {
      width: this.width,
      height: this.height,
      ids: this.ids,
      temps: this.temps,
      vx: this.vx,
      vy: this.vy,
      charge: this.charge,
      meta: this.meta,
      stepped: this.stepped,
      fastRand: () => this.fastRand(),
      swapCells: (a, b) => this.swapCells(a, b),
      setCell: (x, y, id, tempOverride) => this.setCell(x, y, id, tempOverride),
      recordReaction: (c) => this.recordReaction(c),
    };

    this.creatures = new CreatureEngine(this.creatureCtx);
    this.lifecycle = new BiologicalLifecycleManager(this.creatureCtx, this.creatures);
  }

  /** Sync mobile-first BiologicalLifecycleManager & CreatureEngine scheduling budgets with AdaptiveGovernor tier */
  public setQualityTier(tier: 0 | 1 | 2): void {
    this.lifecycle.setQualityTier(tier);
  }

  private fastRand(): number {
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return ((x >>> 0) % 10000) / 10000;
  }

  /** Resize grid while preserving existing simulation content via nearest-neighbor scaling */
  public resize(newWidth: number, newHeight: number): void {
    if (newWidth === this.width && newHeight === this.height) return;
    const oldW = this.width;
    const oldH = this.height;
    const oldIds = this.ids;
    const oldTemps = this.temps;
    const oldVx = this.vx;
    const oldVy = this.vy;
    const oldVariant = this.variant;
    const oldCharge = this.charge;
    const oldTint = this.tint;
    const oldMeta = this.meta;

    const newSize = newWidth * newHeight;
    const nextIds = new Uint16Array(newSize);
    const nextTemps = new Float32Array(newSize);
    const nextTempBuf = new Float32Array(newSize);
    const nextVx = new Float32Array(newSize);
    const nextVy = new Float32Array(newSize);
    const nextVariant = new Uint8Array(newSize);
    const nextCharge = new Uint8Array(newSize);
    const nextTint = new Uint32Array(newSize);
    const nextMeta = new Uint16Array(newSize);
    nextTemps.fill(AMBIENT_TEMP);
    nextTempBuf.fill(AMBIENT_TEMP);

    for (let y = 0; y < newHeight; y++) {
      const sy = Math.min(oldH - 1, Math.floor((y * oldH) / newHeight));
      const rowOff = y * newWidth;
      const srcRow = sy * oldW;
      for (let x = 0; x < newWidth; x++) {
        const sx = Math.min(oldW - 1, Math.floor((x * oldW) / newWidth));
        const di = rowOff + x;
        const si = srcRow + sx;
        nextIds[di] = oldIds[si];
        nextTemps[di] = oldTemps[si];
        nextVx[di] = oldVx[si];
        nextVy[di] = oldVy[si];
        nextVariant[di] = oldVariant[si];
        nextCharge[di] = oldCharge[si];
        nextTint[di] = oldTint[si];
        nextMeta[di] = oldMeta[si];
      }
    }

    // Rescale gravity wells proportionally
    const sxRatio = newWidth / oldW;
    const syRatio = newHeight / oldH;
    for (const well of this.gravityWells) {
      well.x *= sxRatio;
      well.y *= syRatio;
      well.radius *= (sxRatio + syRatio) * 0.5;
    }

    this.width = newWidth;
    this.height = newHeight;
    this.size = newSize;
    this.ids = nextIds;
    this.temps = nextTemps;
    this.tempNext = nextTempBuf;
    this.vx = nextVx;
    this.vy = nextVy;
    this.variant = nextVariant;
    this.charge = nextCharge;
    this.tint = nextTint;
    this.meta = nextMeta;
    this.stepped = new Uint8Array(newSize);
    this.undoStack = [];
    this.redoStack = [];
    this.syncReactionContext();
  }

  private syncReactionContext(): void {
    this.reactionCtx.width = this.width;
    this.reactionCtx.height = this.height;
    this.reactionCtx.ids = this.ids;
    this.reactionCtx.temps = this.temps;
    this.reactionCtx.vx = this.vx;
    this.reactionCtx.vy = this.vy;

    this.creatureCtx.width = this.width;
    this.creatureCtx.height = this.height;
    this.creatureCtx.ids = this.ids;
    this.creatureCtx.temps = this.temps;
    this.creatureCtx.vx = this.vx;
    this.creatureCtx.vy = this.vy;
    this.creatureCtx.charge = this.charge;
    this.creatureCtx.meta = this.meta;
    this.creatureCtx.stepped = this.stepped;
  }

  public clear(): void {
    this.pushUndoSnapshot();
    this.ids.fill(0);
    this.temps.fill(AMBIENT_TEMP);
    this.tempNext.fill(AMBIENT_TEMP);
    this.vx.fill(0);
    this.vy.fill(0);
    this.variant.fill(0);
    this.charge.fill(0);
    this.tint.fill(0);
    this.meta.fill(0);
    this.gravityWells = [];
    this.totalReactions = 0;
  }

  public pushUndoSnapshot(): void {
    const tempsQuant = new Int16Array(this.size);
    for (let i = 0; i < this.size; i++) {
      tempsQuant[i] = Math.max(-300, Math.min(30000, Math.round(this.temps[i])));
    }
    this.undoStack.push({
      ids: this.ids.slice(),
      temps: tempsQuant,
      tint: this.tint.slice(),
    });
    if (this.undoStack.length > MAX_UNDO) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
  }

  public undo(): boolean {
    const snap = this.undoStack.pop();
    if (!snap || snap.ids.length !== this.size) return false;
    const currentTemps = new Int16Array(this.size);
    for (let i = 0; i < this.size; i++) currentTemps[i] = Math.round(this.temps[i]);
    this.redoStack.push({ ids: this.ids.slice(), temps: currentTemps, tint: this.tint.slice() });

    this.ids.set(snap.ids);
    for (let i = 0; i < this.size; i++) this.temps[i] = snap.temps[i];
    this.tint.set(snap.tint);
    this.vx.fill(0);
    this.vy.fill(0);
    return true;
  }

  public redo(): boolean {
    const snap = this.redoStack.pop();
    if (!snap || snap.ids.length !== this.size) return false;
    const currentTemps = new Int16Array(this.size);
    for (let i = 0; i < this.size; i++) currentTemps[i] = Math.round(this.temps[i]);
    this.undoStack.push({ ids: this.ids.slice(), temps: currentTemps, tint: this.tint.slice() });

    this.ids.set(snap.ids);
    for (let i = 0; i < this.size; i++) this.temps[i] = snap.temps[i];
    this.tint.set(snap.tint);
    this.vx.fill(0);
    this.vy.fill(0);
    return true;
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public setCell(x: number, y: number, id: number, tempOverride?: number): void {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    let resolvedId = id;
    if (resolvedId === this.ID_RANDOM && ELEMENTS.length > 4) {
      // Resolve Random element immediately into a lively non-static element
      for (let tries = 0; tries < 6; tries++) {
        const pick = ELEMENTS[Math.floor(this.fastRand() * ELEMENTS.length)];
        if (pick && pick.id !== this.ID_RANDOM && !pick.immovable) {
          resolvedId = pick.id;
          break;
        }
      }
    }
    const idx = y * this.width + x;
    this.ids[idx] = resolvedId;
    const el = ELEMENT_BY_ID[resolvedId];
    this.temps[idx] = tempOverride !== undefined ? tempOverride : el ? el.defaultTemp : AMBIENT_TEMP;
    this.vx[idx] = 0;
    this.vy[idx] = 0;
    this.charge[idx] = 0;
    this.tint[idx] = 0;
    this.meta[idx] = 0;
    this.variant[idx] = Math.floor(this.fastRand() * 255);
  }

  /** Compute combined gravitational acceleration vector (gx, gy) at grid coordinates (x, y) */
  public computeGravityAt(x: number, y: number): { gx: number; gy: number } {
    let gx = this.gravityX;
    let gy = this.gravityY;

    for (let i = 0; i < this.gravityWells.length; i++) {
      const w = this.gravityWells[i];
      const dx = w.x - x;
      const dy = w.y - y;
      const distSq = dx * dx + dy * dy;
      const softening = 28;
      const invDist = 1 / Math.sqrt(distSq + softening);
      // Softened inverse-square attraction/repulsion
      const force = (w.strength * 38) / (distSq + softening * 2.5);
      gx += dx * invDist * force;
      gy += dy * invDist * force;
    }

    // Clamp extreme singularities for numerical stability
    const mag = Math.hypot(gx, gy);
    if (mag > 45) {
      const s = 45 / mag;
      gx *= s;
      gy *= s;
    }
    return { gx, gy };
  }

  public addGravityWell(x: number, y: number, strength = 28): GravityWell {
    const well: GravityWell = {
      id: `well_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      x: Math.max(4, Math.min(this.width - 5, x)),
      y: Math.max(4, Math.min(this.height - 5, y)),
      strength,
      radius: Math.max(18, Math.min(this.width, this.height) * 0.24),
      label: strength >= 0 ? 'Attractor' : 'Repulsor',
    };
    this.gravityWells.push(well);
    return well;
  }

  public findGravityWellAt(x: number, y: number, hitRadius = 10): GravityWell | null {
    let best: GravityWell | null = null;
    let bestDist = hitRadius * hitRadius;
    for (const w of this.gravityWells) {
      const d = (w.x - x) ** 2 + (w.y - y) ** 2;
      if (d <= bestDist) {
        bestDist = d;
        best = w;
      }
    }
    return best;
  }

  public removeGravityWell(id: string): void {
    this.gravityWells = this.gravityWells.filter((w) => w.id !== id);
  }

  /** Apply brush / tool interaction along a stroke segment */
  public applyToolStroke(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    tool: ToolId,
    elementId: number,
    brushRadius: number,
    brushShape: BrushShape,
    replaceMode: boolean
  ): { reactions: number; pickedElementId?: number } {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    let reactions = 0;

    if (tool === 'pick') {
      const cx = Math.max(0, Math.min(this.width - 1, Math.round(x1)));
      const cy = Math.max(0, Math.min(this.height - 1, Math.round(y1)));
      const found = this.ids[cy * this.width + cx];
      return { reactions: 0, pickedElementId: found > 0 ? found : undefined };
    }

    const r = Math.max(1, Math.round(brushRadius));
    const rSq = r * r;
    const selectedDef = ELEMENT_BY_ID[elementId];
    const paintRgb = selectedDef ? selectedDef.rgb : [10, 132, 255];
    const paintHex = (paintRgb[0] << 16) | (paintRgb[1] << 8) | paintRgb[2];

    for (let s = 0; s <= steps; s++) {
      const cx = Math.round(x0 + (dx * s) / steps);
      const cy = Math.round(y0 + (dy * s) / steps);

      for (let oy = -r; oy <= r; oy++) {
        const py = cy + oy;
        if (py < 0 || py >= this.height) continue;
        for (let ox = -r; ox <= r; ox++) {
          const px = cx + ox;
          if (px < 0 || px >= this.width) continue;
          if (brushShape === 'circle' && ox * ox + oy * oy > rSq) continue;
          if (brushShape === 'spray') {
            if (ox * ox + oy * oy > rSq) continue;
            if (this.fastRand() > 0.28) continue;
          }

          const idx = py * this.width + px;
          const existing = this.ids[idx];

          switch (tool) {
            case 'draw': {
              if (replaceMode || existing === 0) {
                this.setCell(px, py, elementId);
              }
              break;
            }
            case 'erase': {
              if (existing !== 0) {
                this.ids[idx] = 0;
                this.temps[idx] = AMBIENT_TEMP;
                this.vx[idx] = 0;
                this.vy[idx] = 0;
                this.charge[idx] = 0;
                this.tint[idx] = 0;
              }
              break;
            }
            case 'heat': {
              this.temps[idx] = Math.min(5000, this.temps[idx] + 95);
              if (existing === 0 && this.fastRand() < 0.06) {
                this.setCell(px, py, this.ID_FIRE, 720);
              }
              break;
            }
            case 'cool': {
              this.temps[idx] = Math.max(-272, this.temps[idx] - 75);
              break;
            }
            case 'shock': {
              this.charge[idx] = 255;
              this.temps[idx] = Math.min(3500, this.temps[idx] + 45);
              if (existing === 0 && this.fastRand() < 0.14) {
                this.setCell(px, py, this.ID_LIGHTNING, 2200);
              }
              break;
            }
            case 'paint': {
              if (existing !== 0) {
                this.tint[idx] = paintHex;
              }
              break;
            }
            case 'mix': {
              if (existing !== 0 && !ELEMENT_BY_ID[existing]?.immovable) {
                const tx = px + Math.round((this.fastRand() - 0.5) * 4);
                const ty = py + Math.round((this.fastRand() - 0.5) * 4);
                if (tx >= 0 && tx < this.width && ty >= 0 && ty < this.height) {
                  const ti = ty * this.width + tx;
                  const target = this.ids[ti];
                  if (target === 0 || !ELEMENT_BY_ID[target]?.immovable) {
                    this.swapCells(idx, ti);
                    // Inject tangential swirl velocity
                    this.vx[ti] += -oy * 0.25 + (this.fastRand() - 0.5);
                    this.vy[ti] += ox * 0.25 + (this.fastRand() - 0.5);
                  }
                }
              }
              break;
            }
            case 'drag': {
              if (existing !== 0 && !ELEMENT_BY_ID[existing]?.immovable) {
                this.vx[idx] = Math.max(-6, Math.min(6, this.vx[idx] + dx * 0.45));
                this.vy[idx] = Math.max(-6, Math.min(6, this.vy[idx] + dy * 0.45));
              }
              break;
            }
            case 'smash': {
              if (existing !== 0) {
                const def = ELEMENT_BY_ID[existing];
                const dist = Math.max(1, Math.hypot(ox, oy));
                if (def?.brittle) {
                  // Fracture brittle solids into granular shards
                  const shardId =
                    existing === this.ID_GLASS || existing === this.ID_ROCK_WALL
                      ? existing === this.ID_GLASS
                        ? this.ID_SAND
                        : this.ID_GRAVEL
                      : existing === this.ID_ICE
                        ? this.ID_WATER
                        : this.ID_ROCK;
                  this.ids[idx] = shardId;
                  reactions++;
                }
                if (!ELEMENT_BY_ID[this.ids[idx]]?.immovable) {
                  this.vx[idx] += (ox / dist) * 4.5 + (this.fastRand() - 0.5) * 2;
                  this.vy[idx] += (oy / dist) * 4.5 - 2.0;
                }
              }
              break;
            }
            default:
              break;
          }
        }
      }
    }

    if (reactions > 0) {
      this.recordReaction(reactions);
    }
    return { reactions };
  }

  public inspectCell(x: number, y: number): CellInspection {
    const cx = Math.max(0, Math.min(this.width - 1, Math.round(x)));
    const cy = Math.max(0, Math.min(this.height - 1, Math.round(y)));
    const idx = cy * this.width + cx;
    const id = this.ids[idx];
    const { gx, gy } = this.computeGravityAt(cx, cy);
    return {
      gridX: cx,
      gridY: cy,
      element: id > 0 ? ELEMENT_BY_ID[id] ?? null : null,
      tempC: this.temps[idx],
      vx: this.vx[idx],
      vy: this.vy[idx],
      gx,
      gy,
      charged: this.charge[idx],
    };
  }

  private recordReaction(count = 1): void {
    this.totalReactions += count;
    this.reactionsInWindow += count;
  }

  private swapCells(a: number, b: number): void {
    const tmpId = this.ids[a];
    this.ids[a] = this.ids[b];
    this.ids[b] = tmpId;

    const tmpT = this.temps[a];
    this.temps[a] = this.temps[b];
    this.temps[b] = tmpT;

    const tmpVx = this.vx[a];
    this.vx[a] = this.vx[b];
    this.vx[b] = tmpVx;

    const tmpVy = this.vy[a];
    this.vy[a] = this.vy[b];
    this.vy[b] = tmpVy;

    const tmpVar = this.variant[a];
    this.variant[a] = this.variant[b];
    this.variant[b] = tmpVar;

    const tmpCh = this.charge[a];
    this.charge[a] = this.charge[b];
    this.charge[b] = tmpCh;

    const tmpTint = this.tint[a];
    this.tint[a] = this.tint[b];
    this.tint[b] = tmpTint;

    const tmpMeta = this.meta[a];
    this.meta[a] = this.meta[b];
    this.meta[b] = tmpMeta;

    this.stepped[a] = 1;
    this.stepped[b] = 1;
  }

  private triggerExplosion(cx: number, cy: number, radius: number, heatC: number): void {
    const rSq = radius * radius;
    for (let oy = -radius; oy <= radius; oy++) {
      const py = cy + oy;
      if (py < 0 || py >= this.height) continue;
      for (let ox = -radius; ox <= radius; ox++) {
        const px = cx + ox;
        if (px < 0 || px >= this.width) continue;
        const dSq = ox * ox + oy * oy;
        if (dSq > rSq) continue;
        const idx = py * this.width + px;
        const id = this.ids[idx];
        const def = ELEMENT_BY_ID[id];
        this.temps[idx] = Math.min(4500, this.temps[idx] + heatC * (1 - dSq / (rSq + 1)));

        if (id === this.ID_STEEL || id === this.ID_BLACK_HOLE) continue;
        if (dSq < rSq * 0.45) {
          this.setCell(px, py, this.fastRand() < 0.65 ? this.ID_FIRE : this.ID_PLASMA, heatC);
          const dist = Math.max(1, Math.sqrt(dSq));
          this.vx[idx] = (ox / dist) * 5;
          this.vy[idx] = (oy / dist) * 5;
        } else if (def && def.brittle && this.fastRand() < 0.6) {
          this.ids[idx] = this.ID_GRAVEL;
          const dist = Math.max(1, Math.sqrt(dSq));
          this.vx[idx] = (ox / dist) * 4;
          this.vy[idx] = (oy / dist) * 4;
        } else if (id === 0 && this.fastRand() < 0.35) {
          this.setCell(px, py, this.ID_SMOKE, 320);
        }
      }
    }
    this.recordReaction(Math.max(1, Math.floor(radius)));
  }

  /** Advance one physics + thermodynamics + chemistry + BiologicalLifecycleManager tick */
  public step(): { explosiveEvent: boolean; reactionEvent: boolean } {
    this.tickCount++;
    this.stepped.fill(0);
    this.lifecycle.beginTick(this.tickCount);

    const W = this.width;
    const H = this.height;
    let explosiveEvent = false;
    let reactionEvent = false;

    const flipX = (this.tickCount & 1) === 1;
    const globalDown = this.gravityY >= -0.2;

    // 1. Thermal conduction pass + lightweight PortalOut scan (every 2 ticks)
    this.portalOutCount = 0;
    if ((this.tickCount & 1) === 0) {
      for (let y = 0; y < H; y++) {
        const row = y * W;
        for (let x = 0; x < W; x++) {
          const idx = row + x;
          const id = this.ids[idx];
          const t0 = this.temps[idx];

          if (id === this.ID_PORTAL_OUT && this.portalOutCount < 64) {
            this.portalOutXs[this.portalOutCount] = x;
            this.portalOutYs[this.portalOutCount] = y;
            this.portalOutCount++;
          }

          if (id === this.ID_HEATER) {
            this.tempNext[idx] = 550;
            continue;
          }
          if (id === this.ID_SUN) {
            this.tempNext[idx] = 4800;
            continue;
          }
          if (id === this.ID_COOLER) {
            this.tempNext[idx] = -180;
            continue;
          }

          const def = ELEMENT_BY_ID[id];
          const cond = def ? def.conductivity * 0.22 : 0.04;
          let sum = 0;
          let count = 0;
          if (x > 0) { sum += this.temps[idx - 1]; count++; }
          if (x < W - 1) { sum += this.temps[idx + 1]; count++; }
          if (y > 0) { sum += this.temps[idx - W]; count++; }
          if (y < H - 1) { sum += this.temps[idx + W]; count++; }

          let nextT = t0 + ((sum / count) - t0) * cond;
          // Gentle ambient equilibration in empty air
          if (id === 0) {
            nextT += (AMBIENT_TEMP - nextT) * 0.03;
          }
          this.tempNext[idx] = nextT;
        }
      }
      const swapT = this.temps;
      this.temps = this.tempNext;
      this.tempNext = swapT;
      this.reactionCtx.temps = this.temps;
      this.creatureCtx.temps = this.temps;
    } else {
      for (let i = 0; i < this.size; i++) {
        if (this.ids[i] === this.ID_PORTAL_OUT && this.portalOutCount < 64) {
          this.portalOutXs[this.portalOutCount] = i % W;
          this.portalOutYs[this.portalOutCount] = (i / W) | 0;
          this.portalOutCount++;
        }
      }
    }

    // 2. Main cellular & momentum solver pass
    const yStart = globalDown ? H - 1 : 0;
    const yEnd = globalDown ? -1 : H;
    const yStep = globalDown ? -1 : 1;

    for (let y = yStart; y !== yEnd; y += yStep) {
      const row = y * W;
      const xStart = flipX ? W - 1 : 0;
      const xEnd = flipX ? -1 : W;
      const xStep = flipX ? -1 : 1;

      for (let x = xStart; x !== xEnd; x += xStep) {
        const idx = row + x;
        const id = this.ids[idx];
        if (id === 0 || this.stepped[idx]) continue;

        const def = ELEMENT_BY_ID[id];
        if (!def) continue;

        const temp = this.temps[idx];

        // --- Special Machine / Source / Weather / Weapon Behaviors ---
        if (id === this.ID_SPOUT) {
          if (y + 1 < H && this.ids[idx + W] === 0 && this.fastRand() < 0.45) {
            this.setCell(x, y + 1, this.ID_WATER);
          }
          continue;
        }
        if (id === this.ID_UDDER) {
          if (y + 1 < H && this.ids[idx + W] === 0 && this.fastRand() < 0.32) {
            this.setCell(x, y + 1, this.ID_MILK);
          }
          continue;
        }
        if (id === this.ID_BURNER || id === this.ID_TORCH) {
          if (y > 0 && this.ids[idx - W] === 0 && this.fastRand() < (id === this.ID_BURNER ? 0.55 : 0.35)) {
            this.setCell(x, y - 1, this.fastRand() < 0.8 ? this.ID_FIRE : this.ID_SPARK, 760);
          }
          continue;
        }
        if (id === this.ID_SUN) {
          this.temps[idx] = 4800;
          if (this.fastRand() < 0.08) {
            const ox = this.fastRand() < 0.5 ? -1 : 1;
            const oy = this.fastRand() < 0.5 ? -1 : 1;
            const nx = x + ox;
            const ny = y + oy;
            if (nx >= 0 && nx < W && ny >= 0 && ny < H && this.ids[ny * W + nx] === 0) {
              this.setCell(nx, ny, this.fastRand() < 0.7 ? this.ID_LIGHT : this.ID_PLASMA, 2400);
              this.vx[ny * W + nx] = ox * 3.5;
              this.vy[ny * W + nx] = oy * 3.5;
            }
          }
          continue;
        }
        if (id === this.ID_VOID) {
          this.clearNeighbors(x, y);
          continue;
        }
        if (id === this.ID_BLACK_HOLE) {
          this.pullIntoBlackHole(x, y);
          continue;
        }
        if (id === this.ID_BATTERY) {
          this.charge[idx] = 255;
          this.spreadCharge(x, y, 220);
          continue;
        }
        if (id === this.ID_PRESSURE_PLATE) {
          if (y > 0 && this.ids[idx - W] > 0) {
            this.charge[idx] = 255;
            this.spreadCharge(x, y, 230);
          }
          continue;
        }
        if (id === this.ID_LIGHT_BULB || id === this.ID_LED) {
          if (this.charge[idx] > 40 && this.fastRand() < 0.06) {
            const dirs = [idx - W, idx + W, idx - 1, idx + 1];
            for (const di of dirs) {
              if (di >= 0 && di < this.size && this.ids[di] === 0) {
                this.setCell(di % W, (di / W) | 0, this.ID_LIGHT, 25);
                break;
              }
            }
          }
        }
        if (id === this.ID_FAN) {
          for (let h = 1; h <= 14; h++) {
            const ty = y - h;
            if (ty < 0) break;
            const ti = ty * W + x;
            const tid = this.ids[ti];
            if (tid === 0) continue;
            if (ELEMENT_BY_ID[tid]?.immovable) break;
            this.vy[ti] = Math.max(-5, this.vy[ti] - 1.1);
            this.vx[ti] += (this.fastRand() - 0.5) * 0.4;
          }
          continue;
        }
        if (id === this.ID_PUSHER) {
          for (let d = 1; d <= 6; d++) {
            const tx = x + d;
            if (tx >= W) break;
            const ti = y * W + tx;
            const tid = this.ids[ti];
            if (tid === 0) continue;
            if (ELEMENT_BY_ID[tid]?.immovable) break;
            this.vx[ti] = Math.min(5, this.vx[ti] + 1.4);
          }
          continue;
        }
        if (id === this.ID_MIXER) {
          const dirs = [idx - 1, idx + 1, idx - W, idx + W];
          for (const di of dirs) {
            if (di >= 0 && di < this.size && this.ids[di] > 0 && !ELEMENT_BY_ID[this.ids[di]]?.immovable) {
              this.vx[di] += (this.fastRand() - 0.5) * 3.5;
              this.vy[di] += (this.fastRand() - 0.5) * 3.5;
            }
          }
          continue;
        }
        if (id === this.ID_GRINDER) {
          const dirs = [idx - 1, idx + 1, idx - W, idx + W];
          for (const di of dirs) {
            if (di < 0 || di >= this.size) continue;
            const tid = this.ids[di];
            if (tid === this.ID_ROCK || tid === this.ID_ROCK_WALL || tid === this.ID_GRAVEL) {
              this.ids[di] = this.ID_SAND;
              reactionEvent = true;
            } else if (tid === this.ID_GLASS) {
              this.ids[di] = this.ID_GLASS_SHARD;
              reactionEvent = true;
            } else if (tid === this.ID_WHEAT) {
              this.ids[di] = this.ID_FLOUR;
              reactionEvent = true;
            }
          }
          continue;
        }
        if (id === this.ID_PORTAL_IN && this.portalOutCount > 0) {
          const nIdx = this.findNeighborNonStatic(x, y);
          if (nIdx >= 0) {
            const pIdx = Math.floor(this.fastRand() * this.portalOutCount);
            const ox = this.portalOutXs[pIdx];
            const oy = this.portalOutYs[pIdx];
            const exitY = oy + 1 < H ? oy + 1 : oy - 1;
            if (exitY >= 0 && exitY < H && this.ids[exitY * W + ox] === 0) {
              this.swapCells(nIdx, exitY * W + ox);
              this.vy[exitY * W + ox] = 1.5;
            }
          }
          continue;
        }
        if (id === this.ID_WARP) {
          const nIdx = this.findNeighborNonStatic(x, y);
          if (nIdx >= 0 && this.fastRand() < 0.35) {
            const rx = Math.floor(this.fastRand() * W);
            const ry = Math.floor(this.fastRand() * H);
            if (this.ids[ry * W + rx] === 0) {
              this.swapCells(nIdx, ry * W + rx);
            }
          }
          continue;
        }
        if (id === this.ID_FILLER && this.fastRand() < 0.04) {
          const dirs = [idx - 1, idx + 1, idx - W, idx + W];
          const pick = dirs[Math.floor(this.fastRand() * 4)];
          if (pick >= 0 && pick < this.size && this.ids[pick] === 0) {
            this.ids[pick] = this.ID_FILLER;
          }
          continue;
        }
        if (
          id === this.ID_CLONER ||
          id === this.ID_SLOW_CLONER ||
          id === this.ID_E_CLONER ||
          id === this.ID_FLOATING_CLONER
        ) {
          const canClone = id !== this.ID_E_CLONER || this.charge[idx] > 40;
          let clonedId = this.meta[idx];
          if (clonedId === 0) {
            const nIdx = this.findNeighborNonStatic(x, y);
            if (nIdx >= 0) {
              clonedId = this.ids[nIdx];
              this.meta[idx] = clonedId;
            }
          }
          const rate = id === this.ID_SLOW_CLONER ? 0.08 : 0.35;
          if (canClone && clonedId > 0 && this.fastRand() < rate) {
            const dirs = [idx + W, idx - W, idx + 1, idx - 1];
            for (const di of dirs) {
              if (di >= 0 && di < this.size && this.ids[di] === 0) {
                this.setCell(di % W, (di / W) | 0, clonedId);
                break;
              }
            }
          }
          continue;
        }

        // --- Weather Clouds ---
        if (
          id === this.ID_RAIN_CLOUD ||
          id === this.ID_SNOW_CLOUD ||
          id === this.ID_HAIL_CLOUD ||
          id === this.ID_THUNDER_CLOUD ||
          id === this.ID_ACID_CLOUD ||
          id === this.ID_FIRE_CLOUD
        ) {
          if (y + 1 < H && this.ids[idx + W] === 0 && this.fastRand() < 0.018) {
            const drop =
              id === this.ID_RAIN_CLOUD
                ? this.ID_WATER
                : id === this.ID_SNOW_CLOUD
                  ? this.ID_SNOW
                  : id === this.ID_HAIL_CLOUD
                    ? this.ID_ICE
                    : id === this.ID_THUNDER_CLOUD
                      ? this.ID_LIGHTNING
                      : id === this.ID_ACID_CLOUD
                        ? this.ID_ACID
                        : this.ID_EMBER;
            this.setCell(x, y + 1, drop);
          }
        }

        // --- Special Dynamic Weapons (Firework, Rocket, SmokeGrenade, PartyPopper, Landmine, Tornado, Earthquake, Tsunami, ColdBomb) ---
        if (id === this.ID_FIREWORK || id === this.ID_ROCKET) {
          this.vy[idx] = -3.8;
          this.vx[idx] += (this.fastRand() - 0.5) * 0.4;
          if (y + 1 < H && this.ids[idx + W] === 0 && this.fastRand() < 0.6) {
            this.setCell(x, y + 1, id === this.ID_FIREWORK ? this.ID_SPARK : this.ID_FIRE, 820);
          }
          if (y < H * 0.25 || (y > 1 && this.ids[idx - W] > 0) || this.fastRand() < 0.025) {
            if (id === this.ID_FIREWORK) {
              for (let k = 0; k < 18; k++) {
                const ang = (k / 18) * Math.PI * 2;
                const bx = Math.max(0, Math.min(W - 1, Math.round(x + Math.cos(ang) * 2)));
                const by = Math.max(0, Math.min(H - 1, Math.round(y + Math.sin(ang) * 2)));
                const bi = by * W + bx;
                if (this.ids[bi] === 0) {
                  this.setCell(bx, by, k % 3 === 0 ? this.ID_RAINBOW : k % 3 === 1 ? this.ID_SPARK : this.ID_CONFETTI, 700);
                  this.vx[bi] = Math.cos(ang) * 4.2;
                  this.vy[bi] = Math.sin(ang) * 4.2;
                }
              }
              this.ids[idx] = this.ID_SPARK;
              explosiveEvent = true;
              this.recordReaction(6);
              continue;
            } else {
              this.triggerExplosion(x, y, 7, 2000);
              explosiveEvent = true;
              continue;
            }
          }
        }
        if (id === this.ID_SMOKE_GRENADE && y > 0 && this.ids[idx - W] === 0 && this.fastRand() < 0.35) {
          this.setCell(x, y - 1, this.ID_SMOKE, 80);
        }
        if (id === this.ID_PARTY_POPPER && (temp > 60 || this.fastRand() < 0.03)) {
          for (let k = 0; k < 12; k++) {
            const bx = Math.max(0, Math.min(W - 1, x + Math.round((this.fastRand() - 0.5) * 4)));
            const by = Math.max(0, Math.min(H - 1, y - Math.floor(this.fastRand() * 3)));
            if (this.ids[by * W + bx] === 0) {
              this.setCell(bx, by, k % 2 === 0 ? this.ID_CONFETTI : this.ID_GLITTER);
              this.vx[by * W + bx] = (this.fastRand() - 0.5) * 5;
              this.vy[by * W + bx] = -2 - this.fastRand() * 3;
            }
          }
          this.ids[idx] = 0;
          reactionEvent = true;
          continue;
        }
        if (id === this.ID_LANDMINE && y > 0 && this.ids[idx - W] > 0 && this.ids[idx - W] !== this.ID_LANDMINE) {
          this.triggerExplosion(x, y, 8, 2200);
          explosiveEvent = true;
          continue;
        }
        if (id === this.ID_COLD_BOMB && y + 1 < H && this.ids[idx + W] > 0 && this.ids[idx + W] !== this.ID_COLD_BOMB) {
          for (let oy = -8; oy <= 8; oy++) {
            for (let ox = -8; ox <= 8; ox++) {
              if (ox * ox + oy * oy > 64) continue;
              const px = x + ox;
              const py = y + oy;
              if (px < 0 || px >= W || py < 0 || py >= H) continue;
              const pi = py * W + px;
              this.temps[pi] = -220;
              if (this.ids[pi] === this.ID_WATER || this.ids[pi] === this.ID_SALTWATER) {
                this.ids[pi] = this.ID_ICE;
              }
            }
          }
          this.ids[idx] = this.ID_ICE;
          reactionEvent = true;
          this.recordReaction(8);
          continue;
        }
        if (id === this.ID_TORNADO) {
          for (let oy = -10; oy <= 10; oy++) {
            for (let ox = -10; ox <= 10; ox++) {
              const px = x + ox;
              const py = y + oy;
              if (px < 0 || px >= W || py < 0 || py >= H) continue;
              const pi = py * W + px;
              const pid = this.ids[pi];
              if (pid > 0 && pid !== this.ID_TORNADO && !ELEMENT_BY_ID[pid]?.immovable) {
                this.vx[pi] += -oy * 0.14 - ox * 0.08;
                this.vy[pi] -= 0.85;
              }
            }
          }
          if (this.fastRand() < 0.015) {
            this.ids[idx] = 0;
            continue;
          }
        }
        if (id === this.ID_EARTHQUAKE) {
          for (let oy = -7; oy <= 7; oy++) {
            for (let ox = -7; ox <= 7; ox++) {
              const px = x + ox;
              const py = y + oy;
              if (px < 0 || px >= W || py < 0 || py >= H) continue;
              const pi = py * W + px;
              const pid = this.ids[pi];
              if (pid > 0 && pid !== this.ID_EARTHQUAKE) {
                const pDef = ELEMENT_BY_ID[pid];
                if (pDef?.brittle && this.fastRand() < 0.08) {
                  this.ids[pi] = this.ID_GRAVEL;
                } else if (!pDef?.immovable) {
                  this.vx[pi] += (this.fastRand() - 0.5) * 4;
                  this.vy[pi] -= this.fastRand() * 2.5;
                }
              }
            }
          }
          if (this.fastRand() < 0.05) {
            this.ids[idx] = 0;
            continue;
          }
        }
        if (id === this.ID_TSUNAMI) {
          this.vx[idx] = 3.8;
        }
        if (id === this.ID_CORN && temp > 175 && this.fastRand() < 0.35) {
          this.vy[idx] = -4.5;
          this.vx[idx] = (this.fastRand() - 0.5) * 4;
          this.ids[idx] = this.ID_SALT;
          reactionEvent = true;
        }

        // --- Electrical conduction & decay ---
        if (this.charge[idx] > 0) {
          const ch = this.charge[idx];
          if (ch > 24 && (def.electricConductivity ?? 0) > 0.25) {
            this.spreadCharge(x, y, Math.floor(ch * 0.88));
          }
          if (def.reactivity === 'explosive' && ch > 80) {
            this.triggerExplosion(x, y, 8, 2200);
            explosiveEvent = true;
            continue;
          }
          if (def.reactivity === 'noble' && ch > 30) {
            // Noble gases fluoresce brilliantly when electrically excited
            this.charge[idx] = Math.max(0, ch - 8);
          } else {
            this.charge[idx] = Math.max(0, ch - 22);
          }
        }

        // --- Radioactive emission ---
        if (def.radioactive && def.radioactive > 0.3) {
          this.temps[idx] = Math.min(2500, temp + def.radioactive * 1.4);
          if (this.fastRand() < def.radioactive * 0.008) {
            const nx = x + (this.fastRand() < 0.5 ? -1 : 1);
            const ny = y + (this.fastRand() < 0.5 ? -1 : 1);
            if (nx >= 0 && nx < W && ny >= 0 && ny < H && this.ids[ny * W + nx] === 0) {
              this.setCell(nx, ny, this.ID_NEUTRON, 450);
              this.vx[ny * W + nx] = (this.fastRand() - 0.5) * 6;
              this.vy[ny * W + nx] = (this.fastRand() - 0.5) * 6;
            }
          }
        }

        // --- Phase Transitions & Flammability ---
        if (id === this.ID_ICE && temp > 0.5) {
          this.ids[idx] = this.ID_WATER;
          this.stepped[idx] = 1;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if ((id === this.ID_WATER || id === this.ID_SALTWATER) && temp < -2) {
          this.ids[idx] = this.ID_ICE;
          this.stepped[idx] = 1;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if ((id === this.ID_WATER || id === this.ID_SALTWATER) && temp > (def.boilC ?? 100)) {
          this.ids[idx] = this.ID_STEAM;
          this.vy[idx] = -1.2;
          this.stepped[idx] = 1;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if (id === this.ID_STEAM && temp < 88) {
          this.ids[idx] = this.ID_WATER;
          this.stepped[idx] = 1;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if (id === this.ID_LAVA && temp < 720) {
          this.ids[idx] = this.fastRand() < 0.35 ? this.ID_OBSIDIAN : this.ID_BASALT;
          this.stepped[idx] = 1;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if (id === this.ID_SAND && temp > 1650) {
          this.ids[idx] = this.ID_GLASS;
          this.stepped[idx] = 1;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if (id === this.ID_CLAY && temp > 900) {
          this.ids[idx] = this.ID_BRICK;
          this.stepped[idx] = 1;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if (id === this.ID_MUD && temp > 98) {
          this.ids[idx] = this.ID_DIRT;
          reactionEvent = true;
          this.recordReaction(1);
          continue;
        }
        if (def.flammableTemp !== undefined && temp > def.flammableTemp) {
          if (def.reactivity === 'explosive') {
            const blastRad =
              id === this.ID_NUKE || id === this.ID_H_BOMB
                ? 15
                : id === this.ID_ANTIMATTER
                  ? 12
                  : 7;
            this.triggerExplosion(x, y, blastRad, id === this.ID_H_BOMB ? 4200 : 2100);
            if (id === this.ID_DIRTY_BOMB || id === this.ID_NUKE) {
              for (let k = 0; k < 8; k++) {
                const rx = Math.max(0, Math.min(W - 1, x + Math.round((this.fastRand() - 0.5) * 10)));
                const ry = Math.max(0, Math.min(H - 1, y + Math.round((this.fastRand() - 0.5) * 10)));
                if (this.ids[ry * W + rx] === 0) {
                  this.setCell(rx, ry, k % 2 === 0 ? this.ID_RADIATION : this.ID_URANIUM, 900);
                }
              }
            }
            if (id === this.ID_EMP_BOMB) {
              this.spreadCharge(x, y, 255);
            }
            if (id === this.ID_FLASHBANG) {
              for (let k = 0; k < 10; k++) {
                const rx = Math.max(0, Math.min(W - 1, x + Math.round((this.fastRand() - 0.5) * 8)));
                const ry = Math.max(0, Math.min(H - 1, y + Math.round((this.fastRand() - 0.5) * 8)));
                if (this.ids[ry * W + rx] === 0) this.setCell(rx, ry, this.ID_LIGHT, 40);
              }
            }
            explosiveEvent = true;
            continue;
          }
          if (this.fastRand() < 0.16) {
            this.ids[idx] = def.state === 'solid' ? this.ID_EMBER : this.ID_FIRE;
            this.temps[idx] = Math.max(temp, 740);
            reactionEvent = true;
            this.recordReaction(1);
            continue;
          }
        }

        // --- Short-lived Energy Lifecycles ---
        if (
          id === this.ID_FIRE ||
          id === this.ID_COLD_FIRE ||
          id === this.ID_PLASMA ||
          id === this.ID_SPARK ||
          id === this.ID_LIGHTNING ||
          id === this.ID_LIGHT
        ) {
          if (id === this.ID_COLD_FIRE) {
            this.temps[idx] += 10;
            if (this.fastRand() < 0.085 || this.temps[idx] > -10) {
              this.ids[idx] = 0;
              continue;
            }
          } else if (id === this.ID_LIGHT) {
            if (this.fastRand() < 0.12) {
              this.ids[idx] = 0;
              continue;
            }
          } else {
            this.temps[idx] -= id === this.ID_PLASMA ? 35 : 18;
            if (this.fastRand() < (id === this.ID_LIGHTNING ? 0.32 : 0.085) || this.temps[idx] < 160) {
              this.ids[idx] = id === this.ID_FIRE && this.fastRand() < 0.35 ? this.ID_SMOKE : 0;
              continue;
            }
          }
        }
        if (id === this.ID_SMOKE && this.fastRand() < 0.014) {
          this.ids[idx] = 0;
          continue;
        }
        if (id === this.ID_EMBER && this.fastRand() < 0.015) {
          this.ids[idx] = this.ID_ASH;
          continue;
        }
        if (id === this.ID_NEUTRON) {
          if (this.stepNeutron(x, y, idx)) {
            explosiveEvent = true;
          }
          continue;
        }

        // --- Dedicated Multi-Element Reactions Engine (reactions.ts) ---
        const rx = evaluateCellReactions(this.reactionCtx, x, y, idx, id, def);
        if (rx === 'explosive') {
          explosiveEvent = true;
          continue;
        } else if (rx === 'reacted' || rx === 'cryo') {
          reactionEvent = true;
          continue;
        }

        // --- BiologicalLifecycleManager: Species Growth Intervals, State Transitions & Creature Velocities ---
        if (def.category === 'life') {
          const lifeRes = this.lifecycle.stepCell(x, y, idx, id);
          if (lifeRes === 'grew') {
            reactionEvent = true;
            continue;
          }
          if (lifeRes === 'handled') {
            continue;
          }
        }

        // --- Determine Effective Physical State (Supports Melting & Boiling of All 118 Periodic Elements!) ---
        let effState: MatterState = def.state;
        if (def.meltC !== undefined && effState === 'solid' && temp > def.meltC) {
          effState = 'liquid';
        } else if (def.meltC !== undefined && effState === 'liquid' && temp < def.meltC && id !== this.ID_LAVA) {
          effState = 'solid';
        }
        if (def.boilC !== undefined && (effState === 'liquid' || effState === 'powder') && temp > def.boilC && id !== this.ID_LAVA) {
          effState = 'gas';
        } else if (def.boilC !== undefined && effState === 'gas' && temp < def.boilC && id !== this.ID_STEAM) {
          effState = 'liquid';
        }

        // Anchored solids don't translate unless melted
        if (def.immovable && effState === 'solid') {
          continue;
        }

        // --- Vector Gravity + Momentum Integration ---
        const { gx, gy } = this.computeGravityAt(x, y);
        const isAntiGravity = id === this.ID_ANTIPOWDER || id === this.ID_ANTIFLUID;
        const isBuoyantGas = !isAntiGravity && (effState === 'gas' || effState === 'energy');
        const gScale = isAntiGravity ? -0.055 : isBuoyantGas ? -0.028 : 0.055;

        let nvx = this.vx[idx] * 0.92 + gx * gScale;
        let nvy = this.vy[idx] * 0.92 + gy * gScale;

        // Gases naturally diffuse with subtle brownian thermal jitter
        if (isBuoyantGas) {
          nvx += (this.fastRand() - 0.5) * 0.8;
          nvy += (this.fastRand() - 0.5) * 0.5;
        }

        // Clamp velocity
        nvx = Math.max(-5, Math.min(5, nvx));
        nvy = Math.max(-5, Math.min(5, nvy));
        this.vx[idx] = nvx;
        this.vy[idx] = nvy;

        // Compute primary movement direction from gravity/velocity vector
        const stepX = Math.abs(nvx) > 0.28 ? Math.sign(nvx) : 0;
        const stepY = Math.abs(nvy) > 0.22 ? Math.sign(nvy) : (isBuoyantGas || isAntiGravity ? -1 : 1);

        if (id === this.ID_ANTIPOWDER) {
          this.moveGranular(x, y, idx, 2.0, stepX, stepY);
        } else if (id === this.ID_ANTIFLUID) {
          this.moveLiquid(x, y, idx, 1.2, stepX, stepY, 4);
        } else if (effState === 'powder' || (effState === 'solid' && !def.immovable)) {
          this.moveGranular(x, y, idx, def.density, stepX, stepY);
        } else if (effState === 'liquid') {
          const spread = Math.max(1, Math.round((1 - (def.viscosity ?? 0.12)) * 5));
          this.moveLiquid(x, y, idx, def.density, stepX, stepY, spread);
        } else if (isBuoyantGas) {
          this.moveGas(x, y, idx, def.density, stepX, stepY);
        }
      }
    }

    // Update rolling reactions/sec metric
    const now = Date.now();
    const dtMs = now - this.lastWindowMs;
    if (dtMs >= 500) {
      this.reactionsPerSec = (this.reactionsInWindow * 1000) / dtMs;
      this.reactionsInWindow = 0;
      this.lastWindowMs = now;
    }

    return { explosiveEvent, reactionEvent };
  }

  private canDisplace(moverDensity: number, moverState: MatterState, targetId: number): boolean {
    if (targetId === 0) return true;
    const tDef = ELEMENT_BY_ID[targetId];
    if (!tDef || tDef.immovable) return false;
    if (moverState === 'powder' || moverState === 'solid') {
      return (tDef.state === 'liquid' || tDef.state === 'gas' || tDef.state === 'energy') && moverDensity > tDef.density;
    }
    if (moverState === 'liquid') {
      return (tDef.state === 'liquid' || tDef.state === 'gas' || tDef.state === 'energy') && moverDensity > tDef.density * 1.015;
    }
    if (moverState === 'gas' || moverState === 'energy') {
      return (tDef.state === 'gas' || tDef.state === 'energy') && moverDensity < tDef.density;
    }
    return false;
  }

  private moveGranular(x: number, y: number, idx: number, density: number, sx: number, sy: number): void {
    const W = this.width;
    const H = this.height;

    // 1. Primary vector step
    const nx = x + sx;
    const ny = y + sy;
    if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
      const ni = ny * W + nx;
      if (this.canDisplace(density, 'powder', this.ids[ni])) {
        this.swapCells(idx, ni);
        return;
      }
    }

    // 2. Straight along primary gravity axis
    if (sy !== 0) {
      const py = y + sy;
      if (py >= 0 && py < H) {
        const pi = py * W + x;
        if (this.canDisplace(density, 'powder', this.ids[pi])) {
          this.swapCells(idx, pi);
          return;
        }
        // 3. Diagonal slide (angle of repose)
        const dir = this.fastRand() < 0.5 ? 1 : -1;
        const dx1 = x + dir;
        if (dx1 >= 0 && dx1 < W && this.canDisplace(density, 'powder', this.ids[py * W + dx1])) {
          this.swapCells(idx, py * W + dx1);
          return;
        }
        const dx2 = x - dir;
        if (dx2 >= 0 && dx2 < W && this.canDisplace(density, 'powder', this.ids[py * W + dx2])) {
          this.swapCells(idx, py * W + dx2);
          return;
        }
      }
    }

    // 4. Horizontal momentum slide when pulled sideways by gravity well
    if (sx !== 0) {
      const px = x + sx;
      if (px >= 0 && px < W && this.canDisplace(density, 'powder', this.ids[y * W + px])) {
        this.swapCells(idx, y * W + px);
        return;
      }
    }

    // Damped collision rest
    this.vx[idx] *= 0.45;
    this.vy[idx] *= 0.45;
  }

  private moveLiquid(
    x: number,
    y: number,
    idx: number,
    density: number,
    sx: number,
    sy: number,
    spread: number
  ): void {
    const W = this.width;
    const H = this.height;

    // 1. Primary gravity/velocity move
    const nx = x + sx;
    const ny = y + sy;
    if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
      const ni = ny * W + nx;
      if (this.canDisplace(density, 'liquid', this.ids[ni])) {
        this.swapCells(idx, ni);
        return;
      }
    }

    // 2. Vertical fall / buoyancy stratification
    if (sy !== 0 && y + sy >= 0 && y + sy < H) {
      const downIdx = (y + sy) * W + x;
      if (this.canDisplace(density, 'liquid', this.ids[downIdx])) {
        this.swapCells(idx, downIdx);
        return;
      }
      const dir = this.fastRand() < 0.5 ? 1 : -1;
      const d1 = x + dir;
      if (d1 >= 0 && d1 < W && this.canDisplace(density, 'liquid', this.ids[(y + sy) * W + d1])) {
        this.swapCells(idx, (y + sy) * W + d1);
        return;
      }
      const d2 = x - dir;
      if (d2 >= 0 && d2 < W && this.canDisplace(density, 'liquid', this.ids[(y + sy) * W + d2])) {
        this.swapCells(idx, (y + sy) * W + d2);
        return;
      }
    }

    // 3. Lateral fluid pressure dispersion (viscosity-scaled)
    const dir = sx !== 0 ? sx : this.fastRand() < 0.5 ? 1 : -1;
    for (let step = 1; step <= spread; step++) {
      const tx = x + dir * step;
      if (tx < 0 || tx >= W) break;
      const ti = y * W + tx;
      const tid = this.ids[ti];
      if (tid === 0 || this.canDisplace(density, 'liquid', tid)) {
        this.swapCells(idx, ti);
        return;
      }
      // Stop ray if hitting a solid wall
      if (ELEMENT_BY_ID[tid]?.state === 'solid') break;
    }

    // Try opposite direction
    for (let step = 1; step <= spread; step++) {
      const tx = x - dir * step;
      if (tx < 0 || tx >= W) break;
      const ti = y * W + tx;
      const tid = this.ids[ti];
      if (tid === 0 || this.canDisplace(density, 'liquid', tid)) {
        this.swapCells(idx, ti);
        this.vy[ti] *= 0.55;
        return;
      }
      if (ELEMENT_BY_ID[tid]?.state === 'solid') break;
    }

    // Settled liquid dissipates vertical/horizontal momentum into rest equilibrium
    this.vx[idx] *= 0.35;
    this.vy[idx] *= 0.35;
  }

  private moveGas(x: number, y: number, idx: number, density: number, sx: number, sy: number): void {
    const W = this.width;
    const H = this.height;
    const tx = Math.max(0, Math.min(W - 1, x + sx + (this.fastRand() < 0.35 ? (this.fastRand() < 0.5 ? -1 : 1) : 0)));
    const ty = Math.max(0, Math.min(H - 1, y + sy));
    const ti = ty * W + tx;
    if (ti !== idx && this.canDisplace(density, 'gas', this.ids[ti])) {
      this.swapCells(idx, ti);
    }
  }

  private stepNeutron(x: number, y: number, idx: number): boolean {
    const W = this.width;
    const H = this.height;
    let nvx = this.vx[idx];
    let nvy = this.vy[idx];
    if (Math.abs(nvx) < 0.2 && Math.abs(nvy) < 0.2) {
      nvx = (this.fastRand() - 0.5) * 4;
      nvy = (this.fastRand() - 0.5) * 4;
      this.vx[idx] = nvx;
      this.vy[idx] = nvy;
    }
    const nx = x + Math.round(Math.sign(nvx));
    const ny = y + Math.round(Math.sign(nvy));
    if (nx < 0 || nx >= W || ny < 0 || ny >= H) {
      this.ids[idx] = 0;
      return false;
    }
    const ni = ny * W + nx;
    const tid = this.ids[ni];
    if (tid === 0) {
      this.swapCells(idx, ni);
      return false;
    }
    const tDef = ELEMENT_BY_ID[tid];
    if (tDef?.radioactive && tDef.radioactive >= 0.7 && this.fastRand() < 0.45) {
      // Nuclear fission cascade!
      this.triggerExplosion(nx, ny, 5, 2600);
      for (let k = 0; k < 2; k++) {
        const rx = Math.max(0, Math.min(W - 1, nx + Math.round((this.fastRand() - 0.5) * 6)));
        const ry = Math.max(0, Math.min(H - 1, ny + Math.round((this.fastRand() - 0.5) * 6)));
        if (this.ids[ry * W + rx] === 0) {
          this.setCell(rx, ry, this.ID_NEUTRON, 800);
          this.vx[ry * W + rx] = (this.fastRand() - 0.5) * 6;
          this.vy[ry * W + rx] = (this.fastRand() - 0.5) * 6;
        }
      }
      return true;
    }
    // Bounce or absorb
    if (this.fastRand() < 0.25) {
      this.ids[idx] = 0;
    } else {
      this.vx[idx] = -nvx;
      this.vy[idx] = -nvy;
    }
    return false;
  }

  // Chemical reactions are evaluated in src/engine/reactions.ts via evaluateCellReactions()

  private clearNeighbors(x: number, y: number): void {
    const W = this.width;
    const H = this.height;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (ox === 0 && oy === 0) continue;
        const nx = x + ox;
        const ny = y + oy;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        const ni = ny * W + nx;
        if (this.ids[ni] !== this.ID_VOID && this.ids[ni] !== 0) {
          this.ids[ni] = 0;
          this.temps[ni] = AMBIENT_TEMP;
        }
      }
    }
  }

  private pullIntoBlackHole(x: number, y: number): void {
    const W = this.width;
    const H = this.height;
    const radius = 14;
    for (let oy = -radius; oy <= radius; oy++) {
      const py = y + oy;
      if (py < 0 || py >= H) continue;
      for (let ox = -radius; ox <= radius; ox++) {
        const px = x + ox;
        if (px < 0 || px >= W) continue;
        const dSq = ox * ox + oy * oy;
        if (dSq === 0 || dSq > radius * radius) continue;
        const ni = py * W + px;
        const nid = this.ids[ni];
        if (nid === 0 || nid === this.ID_BLACK_HOLE) continue;
        if (dSq <= 4) {
          this.ids[ni] = 0;
          continue;
        }
        if (!ELEMENT_BY_ID[nid]?.immovable) {
          const inv = 1 / Math.sqrt(dSq);
          this.vx[ni] -= ox * inv * 0.9;
          this.vy[ni] -= oy * inv * 0.9;
        }
      }
    }
  }

  private spreadCharge(x: number, y: number, level: number): void {
    const W = this.width;
    const H = this.height;
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
    ];
    for (let i = 0; i < 4; i++) {
      const nx = x + dirs[i][0];
      const ny = y + dirs[i][1];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      const ni = ny * W + nx;
      const nid = this.ids[ni];
      if (nid === 0) continue;
      const def = ELEMENT_BY_ID[nid];
      if (def && ((def.electricConductivity ?? 0) > 0.25 || def.reactivity === 'noble')) {
        if (this.charge[ni] < level) {
          this.charge[ni] = level;
        }
      }
    }
  }

  private findNeighborNonStatic(x: number, y: number): number {
    const W = this.width;
    const H = this.height;
    const coords = [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]];
    for (const [nx, ny] of coords) {
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      const ni = ny * W + nx;
      const nid = this.ids[ni];
      if (nid > 0 && nid !== this.ID_CLONER && !ELEMENT_BY_ID[nid]?.immovable) {
        return ni;
      }
    }
    return -1;
  }

  /**
   * Zero-GC packing into pre-allocated RGBA8 Uint8Arrays for WebGL texSubImage2D upload.
   * albedoOut: [R, G, B, Occupancy/Opacity]
   * stateOut:  [R = PhaseCode, G = ThermalEmission, B = Electric/Excitation, A = IntrinsicGlow]
   */
  public packTextures(albedoOut: Uint8Array, stateOut: Uint8Array): void {
    const len = this.size;
    const ids = this.ids;
    const temps = this.temps;
    const variant = this.variant;
    const charge = this.charge;
    const tint = this.tint;

    for (let i = 0; i < len; i++) {
      const off = i << 2;
      const id = ids[i];
      if (id === 0) {
        albedoOut[off] = 8;
        albedoOut[off + 1] = 9;
        albedoOut[off + 2] = 12;
        albedoOut[off + 3] = 0;
        stateOut[off] = 0;
        stateOut[off + 1] = 0;
        stateOut[off + 2] = 0;
        stateOut[off + 3] = 0;
        continue;
      }

      const def = ELEMENT_BY_ID[id];
      const v = variant[i];
      const delta = ((v & 31) - 16) * (def.colorVariance * 0.09);

      let r = def.rgb[0] + delta;
      let g = def.rgb[1] + delta;
      let b = def.rgb[2] + delta;

      // Apply Paint tint if present
      const tc = tint[i];
      if (tc !== 0) {
        const tr = (tc >> 16) & 255;
        const tg = (tc >> 8) & 255;
        const tb = tc & 255;
        r = r * 0.35 + tr * 0.65;
        g = g * 0.35 + tg * 0.65;
        b = b * 0.35 + tb * 0.65;
      }

      // Determine effective phase code for shader (crisp solid vs smooth fluid vs gas/energy)
      const temp = temps[i];
      let phaseCode = 64; // solid
      if (def.state === 'powder') phaseCode = 110;
      else if (def.state === 'liquid') phaseCode = 170;
      else if (def.state === 'gas') phaseCode = 215;
      else if (def.state === 'energy') phaseCode = 255;

      if (def.meltC !== undefined && def.state === 'solid' && temp > def.meltC) {
        phaseCode = 170; // molten liquid renders smoothly!
      }

      // Thermal blackbody normalized intensity (0 at <= 320°C -> 255 at >= 2000°C)
      const heatNorm = temp > 320 ? Math.min(255, Math.floor(((temp - 320) / 1680) * 255)) : 0;
      const ch = charge[i];
      const glow = Math.min(255, Math.floor((def.glow ?? 0) * 255));

      albedoOut[off] = r < 0 ? 0 : r > 255 ? 255 : r;
      albedoOut[off + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      albedoOut[off + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      albedoOut[off + 3] = def.state === 'gas' ? 175 : 255;

      stateOut[off] = phaseCode;
      stateOut[off + 1] = heatNorm;
      stateOut[off + 2] = ch;
      stateOut[off + 3] = glow;
    }
  }

  /** Compute live experiment analytics sample without per-cell heap allocations */
  public sampleTelemetry(tps: number): TelemetrySample {
    this.countHist.fill(0);
    let totalParticles = 0;
    let tempSum = 0;
    let minTemp = Infinity;
    let maxTemp = -Infinity;
    let kineticEnergy = 0;
    let speedSum = 0;
    let solidCount = 0;
    let powderCount = 0;
    let liquidCount = 0;
    let gasCount = 0;
    let energyCount = 0;

    const len = this.size;
    for (let i = 0; i < len; i++) {
      const id = this.ids[i];
      if (id === 0) continue;
      totalParticles++;
      if (id < this.countHist.length) this.countHist[id]++;

      const def = ELEMENT_BY_ID[id];
      const t = this.temps[i];
      tempSum += t;
      if (t < minTemp) minTemp = t;
      if (t > maxTemp) maxTemp = t;

      const speedSq = this.vx[i] * this.vx[i] + this.vy[i] * this.vy[i];
      const speed = Math.sqrt(speedSq);
      speedSum += speed;
      kineticEnergy += 0.5 * Math.min(25, def?.density ?? 1) * speedSq;

      if (def) {
        if (def.state === 'solid') solidCount++;
        else if (def.state === 'powder') powderCount++;
        else if (def.state === 'liquid') liquidCount++;
        else if (def.state === 'gas') gasCount++;
        else energyCount++;
      }
    }

    const topElements: TelemetrySample['topElements'] = [];
    for (let id = 1; id < ELEMENT_BY_ID.length; id++) {
      const c = this.countHist[id];
      if (c > 0) {
        const def = ELEMENT_BY_ID[id];
        topElements.push({
          id,
          name: def.name,
          symbol: def.symbol,
          color: def.color,
          count: c,
          state: def.state,
        });
      }
    }
    topElements.sort((a, b) => b.count - a.count);

    const now = Date.now();
    return {
      tick: this.tickCount,
      timestampMs: now,
      elapsedSec: (now - this.startTimeMs) / 1000,
      totalParticles,
      tps,
      avgTempC: totalParticles > 0 ? tempSum / totalParticles : AMBIENT_TEMP,
      minTempC: totalParticles > 0 ? minTemp : AMBIENT_TEMP,
      maxTempC: totalParticles > 0 ? maxTemp : AMBIENT_TEMP,
      kineticEnergyJ: kineticEnergy,
      meanSpeed: totalParticles > 0 ? speedSum / totalParticles : 0,
      reactionsPerSec: this.reactionsPerSec,
      totalReactions: this.totalReactions,
      gravityX: this.gravityX,
      gravityY: this.gravityY,
      gravityWellsCount: this.gravityWells.length,
      solidCount,
      powderCount,
      liquidCount,
      gasCount,
      energyCount,
      topElements: topElements.slice(0, 8),
    };
  }

  /** Load curated interactive presets or live Title Screen showcase */
  public loadPreset(presetId: string): void {
    this.ids.fill(0);
    this.temps.fill(AMBIENT_TEMP);
    this.vx.fill(0);
    this.vy.fill(0);
    this.charge.fill(0);
    this.tint.fill(0);
    this.meta.fill(0);
    this.gravityWells = [];
    this.gravityX = 0;
    this.gravityY = 9.81;
    this.totalReactions = 0;

    const W = this.width;
    const H = this.height;

    const fillRect = (x0: number, y0: number, x1: number, y1: number, id: number) => {
      const sx = Math.max(0, Math.floor(x0));
      const sy = Math.max(0, Math.floor(y0));
      const ex = Math.min(W - 1, Math.floor(x1));
      const ey = Math.min(H - 1, Math.floor(y1));
      for (let y = sy; y <= ey; y++) {
        for (let x = sx; x <= ex; x++) {
          this.setCell(x, y, id);
        }
      }
    };

    if (presetId === 'title_showcase') {
      // Visually captivating live physics demo anchored in center-right so left 35% stays calm negative space
      const floorY = Math.floor(H * 0.84);
      for (let x = Math.floor(W * 0.34); x < Math.floor(W * 0.92); x++) {
        const norm = (x - W * 0.63) / (W * 0.29);
        const bowlY = floorY - Math.floor(norm * norm * H * 0.16);
        for (let y = bowlY; y < Math.min(H, bowlY + 4); y++) {
          this.setCell(x, y, this.ID_BASALT);
        }
      }
      // Golden sand dune on right
      for (let x = Math.floor(W * 0.66); x < Math.floor(W * 0.86); x++) {
        const peak = Math.sin(((x - W * 0.66) / (W * 0.2)) * Math.PI) * H * 0.2;
        for (let y = floorY - 6 - Math.floor(peak); y < floorY - 4; y++) {
          this.setCell(x, y, this.ID_SAND);
        }
      }
      // Layered Water, Cyan Dye, Oil & glowing Lava
      fillRect(W * 0.42, H * 0.50, W * 0.62, H * 0.74, this.ID_WATER);
      fillRect(W * 0.56, H * 0.40, W * 0.66, H * 0.56, this.ID_DYE);
      fillRect(W * 0.44, H * 0.28, W * 0.54, H * 0.38, this.ID_OIL);
      fillRect(W * 0.78, H * 0.30, W * 0.85, H * 0.38, this.ID_LAVA);
      // Water spout centered over basin
      fillRect(W * 0.50, H * 0.14, W * 0.54, H * 0.16, this.ID_SPOUT);
      // Orbital gravity well in upper-right showcase region
      this.addGravityWell(W * 0.78, H * 0.42, 24);
      return;
    }

    if (presetId === 'fluid_stratification') {
      // Glass laboratory beaker containing Oil, Water, Saltwater, Honey, and Mercury
      const bx0 = Math.floor(W * 0.28);
      const bx1 = Math.floor(W * 0.72);
      const by0 = Math.floor(H * 0.2);
      const by1 = Math.floor(H * 0.88);
      fillRect(bx0, by0, bx0 + 2, by1, this.ID_GLASS);
      fillRect(bx1 - 2, by0, bx1, by1, this.ID_GLASS);
      fillRect(bx0, by1 - 2, bx1, by1, this.ID_GLASS);

      // Pour mixed layers intentionally out of order so density buoyancy stratifies them live!
      fillRect(bx0 + 4, by0 + 8, bx1 - 4, by0 + Math.floor((by1 - by0) * 0.24), this.ID_MERCURY);
      fillRect(bx0 + 4, by0 + Math.floor((by1 - by0) * 0.26), bx1 - 4, by0 + Math.floor((by1 - by0) * 0.46), this.ID_WATER);
      fillRect(bx0 + 4, by0 + Math.floor((by1 - by0) * 0.48), bx1 - 4, by0 + Math.floor((by1 - by0) * 0.68), this.ID_OIL);
      fillRect(bx0 + 4, by0 + Math.floor((by1 - by0) * 0.7), bx1 - 4, by1 - 4, this.ID_DYE);
      return;
    }

    if (presetId === 'alkali_reaction') {
      // Steel crucible with water pool and suspended Sodium & Potassium pellets
      const bx0 = Math.floor(W * 0.2);
      const bx1 = Math.floor(W * 0.8);
      const by1 = Math.floor(H * 0.86);
      fillRect(bx0, Math.floor(H * 0.42), bx0 + 2, by1, this.ID_STEEL);
      fillRect(bx1 - 2, Math.floor(H * 0.42), bx1, by1, this.ID_STEEL);
      fillRect(bx0, by1 - 2, bx1, by1, this.ID_STEEL);
      fillRect(bx0 + 3, Math.floor(H * 0.56), bx1 - 3, by1 - 3, this.ID_WATER);
      fillRect(W * 0.36, H * 0.22, W * 0.42, H * 0.3, this.ID_SODIUM);
      fillRect(W * 0.58, H * 0.16, W * 0.64, H * 0.24, this.ID_POTASSIUM);
      return;
    }

    if (presetId === 'orbital_gravity') {
      this.gravityX = 0;
      this.gravityY = 0; // Zero-G orbital chamber!
      this.addGravityWell(W * 0.36, H * 0.5, 34);
      this.addGravityWell(W * 0.68, H * 0.5, -24);
      // Ring of glowing fluids & gold dust with initial orbital tangential velocity
      for (let i = 0; i < 650; i++) {
        const angle = (i / 650) * Math.PI * 2;
        const rad = Math.min(W, H) * (0.22 + (i % 7) * 0.015);
        const px = Math.round(W * 0.36 + Math.cos(angle) * rad);
        const py = Math.round(H * 0.5 + Math.sin(angle) * rad);
        const elId = i % 3 === 0 ? this.ID_WATER : i % 3 === 1 ? this.ID_DYE : this.ID_SAND;
        this.setCell(px, py, elId);
        const idx = py * W + px;
        if (idx >= 0 && idx < this.size) {
          this.vx[idx] = -Math.sin(angle) * 2.4;
          this.vy[idx] = Math.cos(angle) * 2.4;
        }
      }
      return;
    }

    if (presetId === 'thermal_crucible') {
      // Upper lava vat sealed by wax plug above ice & steel chamber
      fillRect(W * 0.32, H * 0.14, W * 0.34, H * 0.44, this.ID_STEEL);
      fillRect(W * 0.66, H * 0.14, W * 0.68, H * 0.44, this.ID_STEEL);
      fillRect(W * 0.34, H * 0.42, W * 0.46, H * 0.44, this.ID_STEEL);
      fillRect(W * 0.54, H * 0.42, W * 0.66, H * 0.44, this.ID_STEEL);
      fillRect(W * 0.46, H * 0.42, W * 0.54, H * 0.45, this.ID_WAX);
      fillRect(W * 0.35, H * 0.22, W * 0.65, H * 0.4, this.ID_LAVA);

      // Lower ice & gold bed
      fillRect(W * 0.22, H * 0.84, W * 0.78, H * 0.87, this.ID_BASALT);
      fillRect(W * 0.32, H * 0.66, W * 0.68, H * 0.83, this.ID_ICE);
      fillRect(W * 0.42, H * 0.58, W * 0.58, H * 0.64, this.ID_GOLD);
      return;
    }

    if (presetId === 'nuclear_fission') {
      // Containment chamber with Uranium core & Neutron injector
      fillRect(W * 0.26, H * 0.18, W * 0.74, H * 0.2, this.ID_STEEL);
      fillRect(W * 0.26, H * 0.82, W * 0.74, H * 0.84, this.ID_STEEL);
      fillRect(W * 0.26, H * 0.18, W * 0.28, H * 0.84, this.ID_STEEL);
      fillRect(W * 0.72, H * 0.18, W * 0.74, H * 0.84, this.ID_STEEL);
      fillRect(W * 0.42, H * 0.44, W * 0.58, H * 0.66, this.ID_URANIUM);
      // Neon gas coolant halo + copper coils
      fillRect(W * 0.31, H * 0.28, W * 0.38, H * 0.38, this.ID_NEON);
      fillRect(W * 0.62, H * 0.28, W * 0.69, H * 0.38, this.ID_COPPER);
      // Fire 6 initial neutrons
      for (let i = 0; i < 6; i++) {
        const nx = Math.floor(W * 0.36 + i * 3);
        const ny = Math.floor(H * 0.35);
        this.setCell(nx, ny, this.ID_NEUTRON, 500);
        this.vx[ny * W + nx] = 1.2;
        this.vy[ny * W + nx] = 2.0;
      }
      return;
    }

    if (presetId === 'acid_base_lab') {
      // Three-chamber glass lab: (1) Acid + Lye neutralization, (2) Iron + SaltWater oxidation, (3) MidasTouch transmutation
      const yTop = Math.floor(H * 0.28);
      const yBot = Math.floor(H * 0.86);
      const c1 = Math.floor(W * 0.14);
      const c2 = Math.floor(W * 0.37);
      const c3 = Math.floor(W * 0.62);
      const c4 = Math.floor(W * 0.86);

      // Outer glass beakers
      fillRect(c1, yTop, c1 + 2, yBot, this.ID_GLASS);
      fillRect(c2, yTop, c2 + 2, yBot, this.ID_GLASS);
      fillRect(c3, yTop, c3 + 2, yBot, this.ID_GLASS);
      fillRect(c4 - 2, yTop, c4, yBot, this.ID_GLASS);
      fillRect(c1, yBot - 2, c4, yBot, this.ID_GLASS);

      // Beaker 1: Acid pouring over Lye & BakingSoda
      fillRect(c1 + 4, Math.floor(H * 0.66), c2 - 2, yBot - 4, this.ID_LYE);
      fillRect(c1 + 4, Math.floor(H * 0.56), c2 - 2, Math.floor(H * 0.65), this.ID_BAKING_SODA);
      fillRect(c1 + 5, Math.floor(H * 0.32), c2 - 3, Math.floor(H * 0.48), this.ID_ACID);

      // Beaker 2: Iron lattice submerged in SaltWater -> active Rusting
      fillRect(c2 + 4, Math.floor(H * 0.52), c3 - 2, yBot - 4, this.ID_SALTWATER);
      fillRect(c2 + 10, Math.floor(H * 0.6), c3 - 8, Math.floor(H * 0.72), this.ID_IRON);

      // Beaker 3: Basalt & Rock column touched by MidasTouch crystal!
      fillRect(c3 + 4, Math.floor(H * 0.6), c4 - 4, yBot - 4, this.ID_ROCK);
      fillRect(c3 + Math.floor((c4 - c3) * 0.42), Math.floor(H * 0.38), c3 + Math.floor((c4 - c3) * 0.58), Math.floor(H * 0.46), this.ID_MIDAS_TOUCH);
      return;
    }

    if (presetId === 'living_terrarium') {
      // Multi-biome Living Ecosystem: meadow & trees (left), desert & bamboo oasis (center), coral & fish pond (right)
      const floorY = Math.floor(H * 0.86);
      const pondStart = Math.floor(W * 0.66);
      const pondEnd = Math.floor(W * 0.94);

      // Solid stone bedrock floor & pond walls
      fillRect(Math.floor(W * 0.04), floorY, Math.floor(W * 0.96), floorY + 3, this.ID_ROCK_WALL);
      fillRect(pondStart - 2, Math.floor(H * 0.58), pondStart, floorY, this.ID_GLASS);
      fillRect(pondEnd, Math.floor(H * 0.58), pondEnd + 2, floorY, this.ID_GLASS);

      // Left meadow soil bed & rock overhang with hanging vines
      fillRect(Math.floor(W * 0.06), floorY - 7, Math.floor(W * 0.44), floorY - 1, this.ID_DIRT);
      fillRect(Math.floor(W * 0.06), floorY - 12, Math.floor(W * 0.15), floorY - 8, this.ID_DIRT);
      fillRect(Math.floor(W * 0.06), Math.floor(H * 0.24), Math.floor(W * 0.22), Math.floor(H * 0.27), this.ID_ROCK_WALL);

      // Center desert sand dune
      fillRect(Math.floor(W * 0.45), floorY - 6, pondStart - 3, floorY - 1, this.ID_SAND);

      // Right marine & freshwater pond
      fillRect(pondStart + 1, Math.floor(H * 0.62), pondEnd - 1, floorY - 3, this.ID_SALTWATER);
      fillRect(pondStart + 1, floorY - 2, pondEnd - 1, floorY - 1, this.ID_SAND);

      // Botanical life: grass, saplings, flower seeds, seeds, bamboo, cactus, vines, kelp, coral, algae
      const idGrass = getElementId('grass');
      const idSapling = getElementId('sapling');
      const idFlower = getElementId('flower_seed');
      const idSeed = getElementId('seed');
      const idBamboo = getElementId('bamboo_plant');
      const idCactus = getElementId('cactus');
      const idVine = getElementId('vine');
      const idKelp = getElementId('kelp');
      const idCoral = getElementId('coral');
      const idAlgae = getElementId('algae');

      // Meadow grass, trees & blooming flowers
      for (let x = Math.floor(W * 0.16); x < Math.floor(W * 0.43); x += 3) {
        this.setCell(x, floorY - 8, idGrass);
      }
      this.setCell(Math.floor(W * 0.21), floorY - 8, idSapling);
      this.setCell(Math.floor(W * 0.34), floorY - 8, idSapling);
      this.setCell(Math.floor(W * 0.27), floorY - 8, idFlower);
      this.setCell(Math.floor(W * 0.30), floorY - 8, idFlower);
      this.setCell(Math.floor(W * 0.39), floorY - 8, idSeed);

      // Hanging vines from upper rock ledge
      this.setCell(Math.floor(W * 0.09), Math.floor(H * 0.28), idVine);
      this.setCell(Math.floor(W * 0.14), Math.floor(H * 0.28), idVine);
      this.setCell(Math.floor(W * 0.19), Math.floor(H * 0.28), idVine);

      // Desert cactus & oasis bamboo
      this.setCell(Math.floor(W * 0.50), floorY - 7, idCactus);
      this.setCell(Math.floor(W * 0.56), floorY - 7, idCactus);
      this.setCell(Math.floor(W * 0.61), floorY - 7, idBamboo);
      this.setCell(Math.floor(W * 0.63), floorY - 7, idBamboo);

      // Underwater kelp, coral & surface algae
      this.setCell(Math.floor(W * 0.72), floorY - 3, idKelp);
      this.setCell(Math.floor(W * 0.80), floorY - 3, idKelp);
      this.setCell(Math.floor(W * 0.88), floorY - 3, idKelp);
      this.setCell(Math.floor(W * 0.76), floorY - 3, idCoral);
      this.setCell(Math.floor(W * 0.84), floorY - 3, idCoral);
      this.setCell(Math.floor(W * 0.74), Math.floor(H * 0.62), idAlgae);
      this.setCell(Math.floor(W * 0.85), Math.floor(H * 0.62), idAlgae);

      // Living Animals: flying birds, bees, fireflies, flies; swimming fish; hopping frogs & fleas; walking humans, rats, spiders, ants, worms
      const idBird = getElementId('bird');
      const idBee = getElementId('bee');
      const idFirefly = getElementId('firefly');
      const idFly = getElementId('fly');
      const idFish = getElementId('fish');
      const idFrog = getElementId('frog');
      const idHuman = getElementId('human');
      const idRat = getElementId('rat');
      const idWorm = getElementId('worm');
      const idAnt = getElementId('ant');
      const idSpider = getElementId('spider');

      for (let i = 0; i < 6; i++) {
        this.setCell(Math.floor(W * (0.28 + i * 0.1)), Math.floor(H * (0.18 + (i % 3) * 0.06)), idBird);
        this.setCell(Math.floor(W * (0.22 + i * 0.07)), Math.floor(H * (0.36 + (i % 2) * 0.07)), idFirefly);
      }
      for (let i = 0; i < 5; i++) {
        this.setCell(Math.floor(W * (0.24 + i * 0.06)), Math.floor(H * 0.48), idBee);
        this.setCell(Math.floor(W * (0.46 + i * 0.04)), Math.floor(H * 0.42), idFly);
      }
      for (let i = 0; i < 6; i++) {
        this.setCell(Math.floor(W * (0.70 + i * 0.04)), Math.floor(H * (0.70 + (i % 2) * 0.06)), idFish);
      }
      this.setCell(Math.floor(W * 0.24), floorY - 9, idHuman);
      this.setCell(Math.floor(W * 0.36), floorY - 9, idHuman);
      this.setCell(Math.floor(W * 0.42), floorY - 9, idFrog);
      this.setCell(Math.floor(W * 0.64), floorY - 8, idFrog);
      this.setCell(Math.floor(W * 0.48), floorY - 8, idRat);
      this.setCell(Math.floor(W * 0.54), floorY - 8, idRat);
      this.setCell(Math.floor(W * 0.25), floorY - 4, idWorm);
      this.setCell(Math.floor(W * 0.33), floorY - 3, idWorm);
      this.setCell(Math.floor(W * 0.18), floorY - 9, idAnt);
      this.setCell(Math.floor(W * 0.52), floorY - 8, idAnt);
      this.setCell(Math.floor(W * 0.12), Math.floor(H * 0.28), idSpider);
      return;
    }

    // Default starter scene: sand & water with baking soda / vinegar fun
    fillRect(W * 0.2, H * 0.78, W * 0.8, H * 0.82, this.ID_ROCK_WALL);
    fillRect(W * 0.24, H * 0.52, W * 0.42, H * 0.76, this.ID_WATER);
    fillRect(W * 0.56, H * 0.54, W * 0.74, H * 0.76, this.ID_SAND);
    fillRect(W * 0.44, H * 0.36, W * 0.54, H * 0.48, this.ID_BAKING_SODA);
    fillRect(W * 0.44, H * 0.2, W * 0.54, H * 0.3, this.ID_VINEGAR);
  }
}

export { hexToRgb };
