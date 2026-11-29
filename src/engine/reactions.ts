import { ELEMENT_BY_ID, getElementId } from './elements';
import { ElementDef } from './types';

export type ReactionOutcome = 'none' | 'reacted' | 'explosive' | 'cryo';

export interface ReactionContext {
  width: number;
  height: number;
  ids: Uint16Array;
  temps: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  fastRand: () => number;
  triggerExplosion: (cx: number, cy: number, radius: number, heatC: number) => void;
  recordReaction: (count?: number) => void;
}

// Pre-resolved element IDs for zero-allocation O(1) reaction checks
const IDS = {
  water: getElementId('water'),
  saltwater: getElementId('saltwater'),
  salt: getElementId('salt'),
  ice: getElementId('ice'),
  snow: getElementId('snow'),
  steam: getElementId('steam'),
  fire: getElementId('fire'),
  coldFire: getElementId('cold_fire'),
  ember: getElementId('ember'),
  plasma: getElementId('plasma'),
  lava: getElementId('lava'),
  basalt: getElementId('basalt'),
  obsidian: getElementId('obsidian'),
  dirt: getElementId('dirt'),
  mud: getElementId('mud'),
  concretePowder: getElementId('concrete_powder'),
  wetCement: getElementId('wet_cement'),
  concrete: getElementId('concrete'),
  acid: getElementId('acid'),
  acidGas: getElementId('acid_gas'),
  vinegar: getElementId('vinegar'),
  lye: getElementId('lye'),
  bakingSoda: getElementId('baking_soda'),
  bleach: getElementId('bleach'),
  ammonia: getElementId('ammonia'),
  soap: getElementId('soap'),
  foam: getElementId('soap_bubble'),
  oil: getElementId('oil'),
  co2: getElementId('co2'),
  hydrogen: getElementId('el_h'),
  oxygen: getElementId('el_o'),
  chlorine: getElementId('el_cl'),
  iron: getElementId('el_fe'),
  steel: getElementId('steel'),
  metalScrap: getElementId('metal_scrap'),
  rust: getElementId('rust'),
  gold: getElementId('el_au'),
  midasTouch: getElementId('midas_touch'),
  iceNine: getElementId('ice_nine'),
  grayGoo: getElementId('gray_goo'),
  wall: getElementId('wall'),
  border: getElementId('border'),
  blackHole: getElementId('black_hole'),
  voidDrain: getElementId('void_drain'),
  antimatter: getElementId('antimatter'),
  antimatterBomb: getElementId('antimatter_bomb'),
  plague: getElementId('plague'),
  virus: getElementId('virus'),
  poison: getElementId('poison'),
  vaccine: getElementId('vaccine'),
  antidote: getElementId('antidote'),
  bless: getElementId('bless'),
  plant: getElementId('plant'),
  grass: getElementId('grass'),
  seed: getElementId('seed'),
  sapling: getElementId('sapling'),
  flowerSeed: getElementId('flower_seed'),
  petal: getElementId('petal'),
  wood: getElementId('wood'),
  sawdust: getElementId('sawdust'),
  termite: getElementId('termite'),
  sponge: getElementId('sponge'),
  glue: getElementId('glue'),
  borax: getElementId('borax'),
  slime: getElementId('slime'),
  flour: getElementId('flour'),
  dough: getElementId('dough'),
  bread: getElementId('bread'),
  toast: getElementId('toast'),
  sugar: getElementId('sugar'),
  caramel: getElementId('caramel'),
  yeast: getElementId('yeast'),
  ethanol: getElementId('ethanol'),
  yolk: getElementId('yolk'),
  mayo: getElementId('mayo'),
  milk: getElementId('milk'),
  cheese: getElementId('cheese'),
  primordialSoup: getElementId('primordial_soup'),
  cell: getElementId('cell'),
  lightning: getElementId('lightning'),
  electric: getElementId('electric'),
  liquidH2: getElementId('liquid_h2'),
  liquidN2: getElementId('liquid_n2'),
  dryIce: getElementId('dry_ice'),
  stench: getElementId('stench'),
  fragrance: getElementId('fragrance'),
  smoke: getElementId('smoke'),
  slug: getElementId('slug'),
  cook: getElementId('cook'),
  roomTemp: getElementId('room_temp'),
  freezeRay: getElementId('freeze_ray'),
  heatRay: getElementId('heat_ray'),
  strangeMatter: getElementId('strange_matter'),
  mercury: getElementId('el_hg'),
  cinnabar: getElementId('cinnabar'),
};

/**
 * Multi-element chemical & physical interaction engine evaluated during sim.step().
 * Checks the current cell (idx, id, def) against its 4 cardinal neighbors symmetrically
 * to compute acid-base neutralization, oxidation, alkali blasts, organic cures,
 * culinary reactions, and exotic transmutations.
 */
export function evaluateCellReactions(
  ctx: ReactionContext,
  x: number,
  y: number,
  idx: number,
  id: number,
  def: ElementDef
): ReactionOutcome {
  const { width: W, height: H, ids, temps, fastRand } = ctx;

  // Single-cell spontaneous phase / thermal chemistry
  if (id === IDS.dryIce && temps[idx] > -78 && fastRand() < 0.08) {
    ids[idx] = IDS.co2;
    temps[idx] = -60;
    ctx.recordReaction(1);
    return 'cryo';
  }
  if (id === IDS.cinnabar && temps[idx] > 580 && fastRand() < 0.25) {
    ids[idx] = IDS.mercury;
    ctx.recordReaction(1);
    return 'reacted';
  }
  if (id === IDS.dough && temps[idx] > 140 && fastRand() < 0.2) {
    ids[idx] = IDS.bread;
    ctx.recordReaction(1);
    return 'reacted';
  }
  if (id === IDS.bread && temps[idx] > 185 && fastRand() < 0.12) {
    ids[idx] = IDS.toast;
    ctx.recordReaction(1);
    return 'reacted';
  }
  if (id === IDS.sugar && temps[idx] > 165 && fastRand() < 0.25) {
    ids[idx] = IDS.caramel;
    ctx.recordReaction(1);
    return 'reacted';
  }
  if (id === IDS.wetCement && fastRand() < 0.008) {
    ids[idx] = IDS.concrete;
    ctx.recordReaction(1);
    return 'reacted';
  }

  // Gather 4 cardinal neighbors without allocating an array of objects
  let n0 = x > 0 ? idx - 1 : -1;
  let n1 = x < W - 1 ? idx + 1 : -1;
  let n2 = y > 0 ? idx - W : -1;
  let n3 = y < H - 1 ? idx + W : -1;

  for (let side = 0; side < 4; side++) {
    const ni = side === 0 ? n0 : side === 1 ? n1 : side === 2 ? n2 : n3;
    if (ni < 0) continue;
    const nid = ids[ni];
    if (nid === 0 || nid === id) continue;
    const nDef = ELEMENT_BY_ID[nid];
    if (!nDef) continue;

    // 1. Antimatter annihilation (symmetric)
    if (id === IDS.antimatter || nid === IDS.antimatter) {
      ctx.triggerExplosion(x, y, 10, 3500);
      return 'explosive';
    }

    // 2. RoomTemp / ColdFire / FreezeRay / HeatRay / Cook direct thermal fields
    if (id === IDS.coldFire || id === IDS.freezeRay) {
      temps[ni] = Math.max(-265, temps[ni] - 110);
      if (nDef.reactivity === 'water' && nid !== IDS.ice) {
        ids[ni] = IDS.ice;
        ctx.recordReaction(1);
        return 'cryo';
      }
      continue;
    }
    if (id === IDS.heatRay) {
      temps[ni] = Math.min(3600, temps[ni] + 220);
      continue;
    }
    if (id === IDS.cook) {
      temps[ni] += (210 - temps[ni]) * 0.4;
      continue;
    }
    if (id === IDS.roomTemp) {
      temps[ni] += (20 - temps[ni]) * 0.5;
      continue;
    }

    // 3. Alkali Metals (Li, Na, K, Rb, Cs, Fr) + Water -> exothermic Fire + H2 + blast (symmetric)
    if (
      (def.reactivity === 'alkali' && nDef.reactivity === 'water') ||
      (def.reactivity === 'water' && nDef.reactivity === 'alkali')
    ) {
      ids[idx] = IDS.fire;
      ids[ni] = IDS.hydrogen;
      temps[idx] = 1450;
      temps[ni] = 920;
      if (fastRand() < 0.42) {
        ctx.triggerExplosion(x, y, 5, 1650);
        return 'explosive';
      }
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 4. Acid-Base Neutralization (Acid / Vinegar / AcidGas + Lye / BakingSoda / Limestone / Ash / Bleach / Soap)
    if (
      (def.reactivity === 'acid' && nDef.reactivity === 'base') ||
      (def.reactivity === 'base' && nDef.reactivity === 'acid')
    ) {
      const acidIdx = def.reactivity === 'acid' ? idx : ni;
      const baseIdx = def.reactivity === 'acid' ? ni : idx;
      const baseId = ids[baseIdx];
      const acidId = ids[acidIdx];

      // Strong acid + strong lye or vinegar + baking soda neutralizes rapidly with exothermic heat
      const prob =
        baseId === IDS.lye || baseId === IDS.bakingSoda || acidId === IDS.acid ? 0.55 : 0.25;
      if (fastRand() < prob) {
        if (baseId === IDS.bleach) {
          ids[acidIdx] = IDS.chlorine;
          ids[baseIdx] = IDS.saltwater;
        } else if (baseId === IDS.bakingSoda || baseId === IDS.soap) {
          ids[acidIdx] = fastRand() < 0.65 ? IDS.co2 : IDS.foam;
          ids[baseIdx] = IDS.saltwater;
        } else {
          ids[acidIdx] = IDS.saltwater;
          ids[baseIdx] = fastRand() < 0.45 ? IDS.steam : IDS.saltwater;
        }
        // Neutralization enthalpy release
        temps[acidIdx] = Math.min(220, temps[acidIdx] + 38);
        temps[baseIdx] = Math.min(220, temps[baseIdx] + 38);
        ctx.recordReaction(1);
        return 'reacted';
      }
    }

    // 5. Metal Oxidation (Rusting): Iron / Steel / MetalScrap + Water / SaltWater / Oxygen / Acid -> Rust or H2
    const isFerrousA = id === IDS.iron || id === IDS.steel || id === IDS.metalScrap;
    const isFerrousB = nid === IDS.iron || nid === IDS.steel || nid === IDS.metalScrap;
    const isOxidizerA =
      id === IDS.water || id === IDS.saltwater || id === IDS.oxygen || def.reactivity === 'oxidizer';
    const isOxidizerB =
      nid === IDS.water || nid === IDS.saltwater || nid === IDS.oxygen || nDef.reactivity === 'oxidizer';

    if ((isFerrousA && isOxidizerB) || (isFerrousB && isOxidizerA)) {
      const metalIdx = isFerrousA ? idx : ni;
      const oxIdx = isFerrousA ? ni : idx;
      const oxId = ids[oxIdx];
      // Saltwater and pure Oxygen oxidize iron notably faster than fresh water
      const rate = oxId === IDS.saltwater || oxId === IDS.oxygen ? 0.04 : 0.008;
      if (fastRand() < rate) {
        ids[metalIdx] = IDS.rust;
        temps[metalIdx] += 12; // Mild exothermic oxidation
        ctx.recordReaction(1);
        return 'reacted';
      }
    }

    // 6. Acid Corrosion of Metals (Acid / AcidGas + Metal -> Hydrogen gas + dissolved heat)
    if (
      ((id === IDS.acid || id === IDS.acidGas) && nDef.reactivity === 'metal') ||
      (def.reactivity === 'metal' && (nid === IDS.acid || nid === IDS.acidGas))
    ) {
      const acidIdx = id === IDS.acid || id === IDS.acidGas ? idx : ni;
      const metalIdx = acidIdx === idx ? ni : idx;
      // Gold & Platinum resist HCl alone!
      if (ids[metalIdx] !== IDS.gold && fastRand() < 0.12) {
        ids[acidIdx] = IDS.hydrogen;
        ids[metalIdx] = 0;
        temps[acidIdx] += 48;
        ctx.recordReaction(1);
        return 'reacted';
      }
    }

    // 7. Saponification: Lye + Oil -> Soap!
    if (
      ((id === IDS.lye && nid === IDS.oil) || (id === IDS.oil && nid === IDS.lye)) &&
      fastRand() < 0.35
    ) {
      ids[idx] = IDS.soap;
      ids[ni] = IDS.soap;
      temps[idx] += 18;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 8. Cross-linking: Borax + Glue -> Slime!
    if (
      ((id === IDS.borax && nid === IDS.glue) || (id === IDS.glue && nid === IDS.borax)) &&
      fastRand() < 0.45
    ) {
      ids[idx] = IDS.slime;
      ids[ni] = IDS.slime;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 9. Salt + Water -> SaltWater (Liquid Mixing, symmetric)
    if (
      (id === IDS.salt && nid === IDS.water) ||
      (id === IDS.water && nid === IDS.salt)
    ) {
      ids[idx] = IDS.saltwater;
      ids[ni] = IDS.saltwater;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 10. Soap + Water -> Foam
    if (
      ((id === IDS.soap && nid === IDS.water) || (id === IDS.water && nid === IDS.soap)) &&
      fastRand() < 0.06
    ) {
      ids[idx] = IDS.foam;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 11. Dirt + Water -> Mud; ConcretePowder + Water -> Concrete
    if (
      ((id === IDS.dirt && nid === IDS.water) || (id === IDS.water && nid === IDS.dirt)) &&
      fastRand() < 0.25
    ) {
      ids[idx] = IDS.mud;
      ids[ni] = 0;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (
      ((id === IDS.concretePowder && nid === IDS.water) ||
        (id === IDS.water && nid === IDS.concretePowder)) &&
      fastRand() < 0.3
    ) {
      ids[idx] = IDS.concrete;
      ids[ni] = 0;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 12. Magma/Lava + Water -> Obsidian / Basalt + Steam
    if (
      (id === IDS.lava && nDef.reactivity === 'water') ||
      (def.reactivity === 'water' && nid === IDS.lava)
    ) {
      const lavaIdx = id === IDS.lava ? idx : ni;
      const waterIdx = lavaIdx === idx ? ni : idx;
      ids[lavaIdx] = fastRand() < 0.55 ? IDS.obsidian : IDS.basalt;
      ids[waterIdx] = IDS.steam;
      temps[waterIdx] = 200;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 13. Bleach + Ammonia -> Chlorine gas
    if (
      ((id === IDS.bleach && nid === IDS.ammonia) || (id === IDS.ammonia && nid === IDS.bleach)) &&
      fastRand() < 0.3
    ) {
      ids[idx] = IDS.chlorine;
      ids[ni] = IDS.steam;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 14. Cryo Liquid Hydrogen + Oxygen / Fire -> cryogenic ignition blast
    if (
      ((id === IDS.liquidH2 && (nid === IDS.oxygen || nid === IDS.fire)) ||
        ((id === IDS.oxygen || id === IDS.fire) && nid === IDS.liquidH2)) &&
      fastRand() < 0.45
    ) {
      ctx.triggerExplosion(x, y, 7, 2200);
      return 'explosive';
    }

    // 15. Culinary Chemistry: Flour+Water->Dough, Yolk+Oil->Mayo, Milk+Acid->Cheese, Yeast+Sugar->Alcohol+CO2
    if (
      ((id === IDS.flour && nid === IDS.water) || (id === IDS.water && nid === IDS.flour)) &&
      fastRand() < 0.3
    ) {
      ids[idx] = IDS.dough;
      ids[ni] = 0;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (
      ((id === IDS.yolk && nid === IDS.oil) || (id === IDS.oil && nid === IDS.yolk)) &&
      fastRand() < 0.3
    ) {
      ids[idx] = IDS.mayo;
      ids[ni] = IDS.mayo;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (
      ((id === IDS.milk && nDef.reactivity === 'acid') ||
        (def.reactivity === 'acid' && nid === IDS.milk)) &&
      fastRand() < 0.16
    ) {
      ids[idx] = IDS.cheese;
      ids[ni] = IDS.water;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (
      ((id === IDS.yeast && nid === IDS.sugar) || (id === IDS.sugar && nid === IDS.yeast)) &&
      fastRand() < 0.14
    ) {
      ids[idx] = IDS.ethanol;
      ids[ni] = IDS.co2;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 16. Biology, Pathogens & Cures
    if (
      ((id === IDS.primordialSoup && (nid === IDS.lightning || nid === IDS.electric)) ||
        ((id === IDS.lightning || id === IDS.electric) && nid === IDS.primordialSoup)) &&
      fastRand() < 0.55
    ) {
      ids[idx] = IDS.cell;
      ids[ni] = IDS.cell;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if ((id === IDS.plague || id === IDS.virus) && nDef.reactivity === 'organic' && fastRand() < 0.14) {
      ids[ni] = id;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (
      ((id === IDS.vaccine || id === IDS.antidote || id === IDS.bless) &&
        (nid === IDS.plague || nid === IDS.virus || nid === IDS.poison)) ||
      ((id === IDS.plague || id === IDS.virus || id === IDS.poison) &&
        (nid === IDS.vaccine || nid === IDS.antidote || nid === IDS.bless))
    ) {
      const badIdx =
        id === IDS.plague || id === IDS.virus || id === IDS.poison ? idx : ni;
      ids[badIdx] = IDS.water;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (id === IDS.bless && nid === IDS.dirt && fastRand() < 0.2) {
      ids[ni] = IDS.plant;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (id === IDS.termite && nid === IDS.wood && fastRand() < 0.15) {
      ids[ni] = IDS.sawdust;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (id === IDS.fragrance && nid === IDS.stench && fastRand() < 0.4) {
      ids[ni] = 0;
      ctx.recordReaction(1);
      return 'reacted';
    }
    if (id === IDS.slug && nid === IDS.salt && fastRand() < 0.35) {
      ids[idx] = IDS.slime;
      ctx.recordReaction(1);
      return 'reacted';
    }

    // 17. Exotic Special Transmutations (MidasTouch, IceNine, GrayGoo, Sponge — symmetric)
    const isProtectedN =
      nid === IDS.wall || nid === IDS.border || nid === IDS.blackHole || nid === IDS.voidDrain;
    const isProtectedSelf =
      id === IDS.wall || id === IDS.border || id === IDS.blackHole || id === IDS.voidDrain;

    if (id === IDS.midasTouch && !isProtectedN && nid !== IDS.gold && nDef.state !== 'gas' && nDef.state !== 'energy') {
      if (fastRand() < 0.35) {
        ids[ni] = IDS.gold;
        ctx.recordReaction(1);
        return 'reacted';
      }
    } else if (nid === IDS.midasTouch && !isProtectedSelf && id !== IDS.gold && def.state !== 'gas' && def.state !== 'energy') {
      if (fastRand() < 0.35) {
        ids[idx] = IDS.gold;
        ctx.recordReaction(1);
        return 'reacted';
      }
    }

    if (id === IDS.iceNine && nDef.state === 'liquid' && nid !== IDS.lava) {
      if (fastRand() < 0.55) {
        ids[ni] = IDS.iceNine;
        temps[ni] = -40;
        ctx.recordReaction(1);
        return 'cryo';
      }
    } else if (nid === IDS.iceNine && def.state === 'liquid' && id !== IDS.lava) {
      if (fastRand() < 0.55) {
        ids[idx] = IDS.iceNine;
        temps[idx] = -40;
        ctx.recordReaction(1);
        return 'cryo';
      }
    }

    if (id === IDS.grayGoo && !isProtectedN && nid !== IDS.grayGoo && fastRand() < 0.05) {
      ids[ni] = IDS.grayGoo;
      ctx.recordReaction(1);
      return 'reacted';
    } else if (nid === IDS.grayGoo && !isProtectedSelf && id !== IDS.grayGoo && fastRand() < 0.05) {
      ids[idx] = IDS.grayGoo;
      ctx.recordReaction(1);
      return 'reacted';
    }

    if (id === IDS.sponge && nDef.state === 'liquid' && fastRand() < 0.08) {
      ids[ni] = 0;
      return 'reacted';
    } else if (nid === IDS.sponge && def.state === 'liquid' && fastRand() < 0.08) {
      ids[idx] = 0;
      return 'reacted';
    }

    // 18. Fire / Ember quenching by Water or CO2
    if ((id === IDS.fire || id === IDS.ember) && (nDef.reactivity === 'water' || nid === IDS.co2)) {
      ids[idx] = nid === IDS.co2 ? IDS.smoke : IDS.steam;
      if (nid !== IDS.co2) ids[ni] = IDS.steam;
      ctx.recordReaction(1);
      return 'reacted';
    }
  }

  return 'none';
}
