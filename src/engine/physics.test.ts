import test from 'node:test';
import assert from 'node:assert/strict';
import { PERIODIC_ELEMENTS, ELEMENTS_BY_CATEGORY, getElementId, CATEGORIES, TOOLS } from './elements';
import { SandboxSimulation, updateTrailBuffer } from './simulation';
import { AdaptiveGovernor, computeGridForAspect } from './adaptiveGovernor';
import { telemetryToCsv, telemetryToJson } from '../utils/exportLogs';

test('computeGridForAspect keeps cells square on both portrait mobile and landscape desktop', () => {
  const mobileGrid = computeGridForAspect(390 / 520, 'low');
  const mobileAspect = mobileGrid.width / mobileGrid.height;
  assert.ok(Math.abs(mobileAspect - 0.75) < 0.12, `Expected portrait aspect ~0.75, got ${mobileAspect}`);

  const desktopGrid = computeGridForAspect(1440 / 680, 'balanced');
  const desktopAspect = desktopGrid.width / desktopGrid.height;
  assert.ok(Math.abs(desktopAspect - 2.11) < 0.15, `Expected landscape aspect ~2.11, got ${desktopAspect}`);
});

test('Periodic table contains all 118 elements with unique atomic numbers 1..118', () => {
  assert.equal(PERIODIC_ELEMENTS.length, 118);
  const seenZ = new Set<number>();
  const seenSym = new Set<string>();
  for (const el of PERIODIC_ELEMENTS) {
    assert.ok(el.atomicNumber && el.atomicNumber >= 1 && el.atomicNumber <= 118);
    assert.ok(el.symbol && el.symbol.length >= 1 && el.symbol.length <= 2);
    assert.ok(el.density > 0, `Expected positive density for ${el.name}`);
    seenZ.add(el.atomicNumber);
    seenSym.add(el.symbol);
  }
  assert.equal(seenZ.size, 118);
  assert.equal(seenSym.size, 118);
  assert.equal(PERIODIC_ELEMENTS[0].symbol, 'H');
  assert.equal(PERIODIC_ELEMENTS[78].symbol, 'Au');
  assert.equal(PERIODIC_ELEMENTS[117].symbol, 'Og');
});

test('Reference Sandboxels tabs and tools are all registered', () => {
  const catIds = CATEGORIES.map((c) => c.id);
  for (const required of ['land', 'liquids', 'life', 'powders', 'solids', 'energy', 'weapons', 'gases', 'food', 'machines', 'special', 'periodic']) {
    assert.ok(catIds.includes(required as typeof catIds[number]), `Missing category ${required}`);
  }
  const toolIds = TOOLS.map((t) => t.id);
  for (const required of ['erase', 'drag', 'pick', 'mix', 'heat', 'cool', 'lookup', 'shock', 'paint', 'smash', 'gravity']) {
    assert.ok(toolIds.includes(required as typeof toolIds[number]), `Missing tool ${required}`);
  }
});

test('Liquid mixing dissolves Salt into Water to produce Saltwater', () => {
  const sim = new SandboxSimulation(32, 32);
  const saltId = getElementId('salt');
  const waterId = getElementId('water');
  const saltwaterId = getElementId('saltwater');

  sim.setCell(16, 16, saltId);
  sim.setCell(16, 17, waterId);
  sim.step();

  let foundSaltwater = 0;
  for (let i = 0; i < sim.size; i++) {
    if (sim.ids[i] === saltwaterId) foundSaltwater++;
  }
  assert.ok(foundSaltwater >= 1, 'Expected Salt + Water to mix into Saltwater');
  assert.ok(sim.totalReactions >= 1);
});

test('Alkali metal Sodium reacts exothermically with Water', () => {
  const sim = new SandboxSimulation(32, 32);
  const naId = getElementId('el_na');
  const waterId = getElementId('water');

  sim.setCell(15, 15, naId);
  sim.setCell(15, 16, waterId);
  sim.step();

  assert.ok(sim.totalReactions >= 1, 'Expected exothermic reaction between Sodium and Water');
  let maxTemp = 0;
  for (let i = 0; i < sim.size; i++) {
    if (sim.temps[i] > maxTemp) maxTemp = sim.temps[i];
  }
  assert.ok(maxTemp > 500, `Expected high exothermic heat (>500°C), got ${maxTemp}`);
});

test('Thermal phase transitions melt Ice and boil Water', () => {
  const sim = new SandboxSimulation(24, 24);
  const iceId = getElementId('ice');
  const waterId = getElementId('water');
  const steamId = getElementId('steam');

  // Heated ice melts to water
  sim.setCell(10, 10, iceId, 45);
  // Superheated water boils to steam
  sim.setCell(14, 14, waterId, 160);
  sim.step();

  assert.equal(sim.ids[10 * 24 + 10], waterId);
  assert.equal(sim.ids[14 * 24 + 14], steamId);
});

test('Smash tool fractures brittle Glass into Sand shards', () => {
  const sim = new SandboxSimulation(24, 24);
  const glassId = getElementId('glass');
  const sandId = getElementId('sand');

  sim.setCell(12, 12, glassId);
  sim.applyToolStroke(12, 12, 12, 12, 'smash', 0, 2, 'circle', true);
  assert.equal(sim.ids[12 * 24 + 12], sandId);
});

test('Vector gravity field reflects global gravity and Attractor/Repulsor wells', () => {
  const sim = new SandboxSimulation(100, 100);
  sim.gravityX = 0;
  sim.gravityY = 0;

  // Attractor well to the right of probe point (40, 50)
  sim.addGravityWell(60, 50, 30);
  const attract = sim.computeGravityAt(40, 50);
  assert.ok(attract.gx > 0.5, `Expected positive gx pull toward attractor, got ${attract.gx}`);
  assert.ok(Math.abs(attract.gy) < 0.05);

  // Switch to Repulsor well
  sim.gravityWells[0].strength = -30;
  const repel = sim.computeGravityAt(40, 50);
  assert.ok(repel.gx < -0.5, `Expected negative gx push away from repulsor, got ${repel.gx}`);
});

test('Zero-GC texture packing encodes solid vs liquid phase and thermal glow accurately', () => {
  const sim = new SandboxSimulation(16, 16);
  const steelId = getElementId('steel');
  const waterId = getElementId('water');
  const lavaId = getElementId('lava');

  sim.setCell(1, 1, steelId, 20);
  sim.setCell(2, 1, waterId, 20);
  sim.setCell(3, 1, lavaId, 1400);

  const albedo = new Uint8Array(sim.size * 4);
  const state = new Uint8Array(sim.size * 4);
  sim.packTextures(albedo, state);

  const steelOff = (1 * 16 + 1) * 4;
  const waterOff = (1 * 16 + 2) * 4;
  const lavaOff = (1 * 16 + 3) * 4;

  assert.equal(state[steelOff], 64, 'Solid should encode phase 64');
  assert.equal(state[waterOff], 170, 'Liquid should encode phase 170');
  assert.ok(state[lavaOff + 1] > 100, 'Hot lava should emit strong blackbody heat channel');
  assert.equal(albedo[0 + 3], 0, 'Empty cell should have 0 occupancy alpha');
});

test('AdaptiveGovernor steps down shader tier and resolution under heavy mobile frame times', () => {
  const gov = new AdaptiveGovernor('auto', false, false);
  assert.equal(gov.getSnapshot().shaderTier, 2);

  // Feed 25 slow frames (40ms = 25fps) to trigger tier step-down
  let tierDropped = false;
  for (let i = 0; i < 120; i++) {
    const res = gov.recordFrame(40);
    if (res.tierChanged) tierDropped = true;
  }
  assert.ok(tierDropped, 'Expected shader tier to step down under 40ms frame times');
  assert.ok(gov.getSnapshot().shaderTier < 2);
});

test('CSV and JSON telemetry log serializers produce valid output', () => {
  const sim = new SandboxSimulation(32, 32);
  sim.loadPreset('fluid_stratification');
  sim.step();
  const sample = sim.sampleTelemetry(60);

  const csv = telemetryToCsv([sample]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].includes('total_particles'));
  assert.ok(lines[0].includes('kinetic_energy_j'));

  const jsonStr = telemetryToJson([sample], {
    experimentName: 'Density Column',
    gridWidth: 32,
    gridHeight: 32,
    exportedAt: '2026-11-28T00:00:00.000Z',
  });
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.application, 'Elementa Sandbox');
  assert.equal(parsed.sampleCount, 1);
  assert.ok(parsed.samples[0].totalParticles > 0);
});

test('All 10 uploaded reference image elements are registered across categories', () => {
  const expectedByCat: Array<[keyof typeof ELEMENTS_BY_CATEGORY, string[]]> = [
    ['liquids', ['Water', 'SaltWater', 'Magma', 'Slime', 'Acid', 'Glue', 'Vinegar', 'LiquidHydrogen', 'LiquidNitrogen']],
    ['life', ['Plant', 'Algae', 'Cell', 'Plague', 'Termite', 'Firefly', 'PrimordialSoup']],
    ['powders', ['Concrete', 'Lye', 'Thermite', 'Diamond', 'GoldCoin', 'Rust', 'Borax']],
    ['solids', ['Wall', 'Ice', 'StainedGlass', 'Insulation', 'Steel', 'DryIce', 'Iron', 'Gold']],
    ['energy', ['Fire', 'Plasma', 'ColdFire', 'Laser', 'Radiation', 'Bless', 'FreezeRay', 'RoomTemp']],
    ['weapons', ['TNT', 'C-4', 'Firework', 'Nuke', 'HBomb', 'ColdBomb', 'Tornado', 'Tsunami']],
    ['gases', ['Steam', 'CarbonDioxide', 'AcidGas', 'RainCloud', 'ThunderCloud', 'SprayPaint']],
    ['food', ['Salt', 'Sugar', 'Flour', 'Dough', 'Cheese', 'Yeast', 'Bread', 'BakingSoda']],
    ['machines', ['Wire', 'Battery', 'Cloner', 'Burner', 'Mixer', 'Grinder', 'PortalIn', 'PortalOut', 'LED']],
    ['special', ['Random', 'Void', 'Sun', 'Torch', 'Antipowder', 'Rainbow', 'GrayGoo', 'IceNine', 'MidasTouch']],
  ];

  for (const [cat, names] of expectedByCat) {
    const present = new Set(ELEMENTS_BY_CATEGORY[cat].map((e) => e.name));
    for (const name of names) {
      assert.ok(present.has(name), `Expected "${name}" in category "${cat}"`);
    }
  }
});

test('reactions.ts handles acid-base neutralization, ferrous oxidation, saponification, slime, cures & exotic transmutations', () => {
  // 1. Acid + Lye neutralization -> SaltWater + exothermic heat
  const sim1 = new SandboxSimulation(24, 24);
  const acidId = getElementId('acid');
  const lyeId = getElementId('lye');
  const saltwaterId = getElementId('saltwater');
  for (let x = 6; x <= 14; x++) {
    sim1.setCell(x, 12, acidId);
    sim1.setCell(x, 13, lyeId);
  }
  for (let t = 0; t < 12; t++) sim1.step();
  let swCount = 0;
  let maxT = 0;
  for (let i = 0; i < sim1.size; i++) {
    if (sim1.ids[i] === saltwaterId) swCount++;
    if (sim1.temps[i] > maxT) maxT = sim1.temps[i];
  }
  assert.ok(swCount >= 1, 'Expected Acid + Lye to neutralize into SaltWater');
  assert.ok(maxT > 35, `Expected exothermic neutralization heat (>35°C), got ${maxT}`);

  // 2. Iron + SaltWater oxidation -> Rust
  const sim2 = new SandboxSimulation(24, 24);
  const ironId = getElementId('el_fe');
  const rustId = getElementId('rust');
  for (let x = 4; x <= 18; x++) {
    sim2.setCell(x, 14, ironId);
    sim2.setCell(x, 13, saltwaterId);
  }
  for (let t = 0; t < 40; t++) sim2.step();
  let rustCount = 0;
  for (let i = 0; i < sim2.size; i++) {
    if (sim2.ids[i] === rustId) rustCount++;
  }
  assert.ok(rustCount >= 1, 'Expected Iron + SaltWater to oxidize into Rust');

  // 3. Borax + Glue -> Slime & Lye + Oil -> Soap
  const sim3 = new SandboxSimulation(24, 24);
  const boraxId = getElementId('borax');
  const glueId = getElementId('glue');
  const slimeId = getElementId('slime');
  const oilId = getElementId('oil');
  const soapId = getElementId('soap');
  for (let x = 4; x <= 10; x++) {
    sim3.setCell(x, 15, boraxId);
    sim3.setCell(x, 16, glueId);
    sim3.setCell(x + 8, 15, lyeId);
    sim3.setCell(x + 8, 16, oilId);
  }
  for (let t = 0; t < 15; t++) sim3.step();
  let slimeCount = 0;
  let soapCount = 0;
  for (let i = 0; i < sim3.size; i++) {
    if (sim3.ids[i] === slimeId) slimeCount++;
    if (sim3.ids[i] === soapId) soapCount++;
  }
  assert.ok(slimeCount >= 1, 'Expected Borax + Glue to cross-link into Slime');
  assert.ok(soapCount >= 1, 'Expected Lye + Oil saponification to produce Soap');

  // 4. MidasTouch + Rock -> Gold, IceNine + Water -> IceNine, Virus + Vaccine -> Water
  const sim4 = new SandboxSimulation(24, 24);
  const midasId = getElementId('midas_touch');
  const rockId = getElementId('rock');
  const goldId = getElementId('el_au');
  const iceNineId = getElementId('ice_nine');
  const waterId = getElementId('water');
  const virusId = getElementId('virus');
  const vaccineId = getElementId('vaccine');
  for (let x = 2; x <= 6; x++) {
    sim4.setCell(x, 15, midasId);
    sim4.setCell(x, 16, rockId);
  }
  for (let x = 9; x <= 13; x++) {
    sim4.setCell(x, 15, iceNineId);
    sim4.setCell(x, 16, waterId);
  }
  sim4.setCell(18, 15, virusId);
  sim4.setCell(18, 16, vaccineId);
  for (let t = 0; t < 16; t++) sim4.step();
  let goldCount = 0;
  let iceNineCount = 0;
  let virusCount = 0;
  for (let i = 0; i < sim4.size; i++) {
    if (sim4.ids[i] === goldId) goldCount++;
    if (sim4.ids[i] === iceNineId) iceNineCount++;
    if (sim4.ids[i] === virusId) virusCount++;
  }
  assert.ok(goldCount >= 1, 'Expected MidasTouch to transmute Rock into Gold');
  assert.ok(iceNineCount > 5, 'Expected IceNine to crystallize adjacent Water');
  assert.equal(virusCount, 0, 'Expected Vaccine to cure adjacent Virus');
});

test('Zero-GC trail buffer stamps moving particles and fades cleanly over frames', () => {
  const sim = new SandboxSimulation(16, 16);
  const waterId = getElementId('water');
  sim.setCell(8, 8, waterId);
  const idx = 8 * 16 + 8;
  sim.vx[idx] = 2.5;
  sim.vy[idx] = -1.5;

  const albedo = new Uint8Array(sim.size * 4);
  const state = new Uint8Array(sim.size * 4);
  const trail = new Uint8Array(sim.size * 4);

  sim.packTextures(albedo, state);
  updateTrailBuffer(sim.ids, sim.vx, sim.vy, albedo, state, trail, 0.85);

  const off = idx * 4;
  const initialAlpha = trail[off + 3];
  assert.ok(initialAlpha > 150, `Expected bright trail stamp for moving particle, got ${initialAlpha}`);

  // Remove particle from original cell (as if it moved away) and decay over frames
  sim.ids[idx] = 0;
  sim.packTextures(albedo, state);
  updateTrailBuffer(sim.ids, sim.vx, sim.vy, albedo, state, trail, 0.85);
  const decayedOnce = trail[off + 3];
  assert.ok(decayedOnce > 0 && decayedOnce < initialAlpha, `Expected smooth fade, got ${decayedOnce} vs ${initialAlpha}`);

  // After sufficient frames, trail fades completely to 0 without residual haze
  for (let f = 0; f < 40; f++) {
    updateTrailBuffer(sim.ids, sim.vx, sim.vy, albedo, state, trail, 0.85);
  }
  assert.equal(trail[off + 3], 0, 'Expected faded trail to snap cleanly to 0');
});

test('Life animals actively fly, swim, walk, hop, climb, and burrow', () => {
  // 1. Flying animals (Bird, Bee, Fly, Firefly) move through open airspace without sinking to the floor
  for (const key of ['bird', 'bee', 'fly', 'firefly']) {
    const sim = new SandboxSimulation(40, 30);
    const id = getElementId(key);
    const startX = 20;
    const startY = 15;
    sim.setCell(startX, startY, id);

    for (let t = 0; t < 35; t++) sim.step();

    let fx = -1;
    let fy = -1;
    for (let y = 0; y < sim.height; y++) {
      for (let x = 0; x < sim.width; x++) {
        if (sim.ids[y * sim.width + x] === id) {
          fx = x;
          fy = y;
        }
      }
    }
    assert.ok(fx >= 0, `Expected flying animal "${key}" to remain present`);
    assert.ok(fx !== startX || fy !== startY, `Expected flying animal "${key}" to move from (${startX},${startY})`);
    assert.ok(fy < sim.height - 2, `Expected flying animal "${key}" to stay airborne instead of sinking to floor (y=${fy})`);
  }

  // 2. Ground walkers, hoppers, climbers & burrowers actively translate across terrain
  for (const key of ['human', 'rat', 'frog', 'flea', 'spider', 'ant', 'termite', 'stink_bug', 'slug', 'snail', 'worm']) {
    const sim = new SandboxSimulation(48, 24);
    const id = getElementId(key);
    const dirtId = getElementId('dirt');
    const wallId = getElementId('rock_wall');
    for (let x = 0; x < 48; x++) {
      sim.setCell(x, 22, wallId);
      sim.setCell(x, 21, dirtId);
      sim.setCell(x, 20, dirtId);
    }
    const startX = 24;
    const startY = key === 'worm' ? 20 : 19;
    sim.setCell(startX, startY, id);

    let moved = false;
    for (let t = 0; t < 55; t++) {
      sim.step();
      if (sim.ids[startY * sim.width + startX] !== id) {
        moved = true;
        break;
      }
    }
    assert.ok(moved, `Expected land animal "${key}" to actively move from its starting position`);
  }

  // 3. Fish actively swims horizontally inside water
  const simFish = new SandboxSimulation(40, 24);
  const waterId = getElementId('water');
  const fishId = getElementId('fish');
  const glassId = getElementId('glass');
  for (let x = 4; x <= 35; x++) simFish.setCell(x, 22, glassId);
  for (let y = 10; y <= 22; y++) {
    simFish.setCell(4, y, glassId);
    simFish.setCell(35, y, glassId);
  }
  for (let y = 12; y <= 21; y++) {
    for (let x = 5; x <= 34; x++) {
      simFish.setCell(x, y, waterId);
    }
  }
  simFish.setCell(20, 16, fishId);
  for (let t = 0; t < 25; t++) simFish.step();
  let fishX = -1;
  let fishY = -1;
  for (let y = 0; y < simFish.height; y++) {
    for (let x = 0; x < simFish.width; x++) {
      if (simFish.ids[y * simFish.width + x] === fishId) {
        fishX = x;
        fishY = y;
      }
    }
  }
  assert.ok(fishX >= 5 && fishX <= 34 && fishX !== 20, `Expected Fish to swim horizontally inside water (x=${fishX}, y=${fishY})`);
});

test('Life plants and flora actively grow upward, spread, bloom, and branch', () => {
  const sim = new SandboxSimulation(72, 42);
  const dirtId = getElementId('dirt');
  const sandId = getElementId('sand');
  const rockWallId = getElementId('rock_wall');
  const saltwaterId = getElementId('saltwater');

  // Ground floor
  for (let x = 0; x < 72; x++) {
    sim.setCell(x, 40, rockWallId);
    sim.setCell(x, 39, x < 38 ? dirtId : sandId);
  }
  // Overhang for hanging vines
  for (let x = 2; x <= 10; x++) sim.setCell(x, 8, rockWallId);

  // Submerged tank on right for Kelp, Coral & Algae
  for (let y = 22; y <= 40; y++) {
    sim.setCell(50, y, rockWallId);
    sim.setCell(70, y, rockWallId);
  }
  for (let y = 24; y <= 38; y++) {
    for (let x = 51; x <= 69; x++) sim.setCell(x, y, saltwaterId);
  }

  const plantId = getElementId('plant');
  const grassId = getElementId('grass');
  const saplingId = getElementId('sapling');
  const woodId = getElementId('wood');
  const flowerSeedId = getElementId('flower_seed');
  const petalId = getElementId('petal');
  const cactusId = getElementId('cactus');
  const bambooPlantId = getElementId('bamboo_plant');
  const bambooId = getElementId('bamboo');
  const vineId = getElementId('vine');
  const kelpId = getElementId('kelp');
  const coralId = getElementId('coral');
  const seedId = getElementId('seed');

  sim.setCell(6, 9, vineId);
  sim.setCell(12, 38, grassId);
  sim.setCell(18, 38, saplingId);
  sim.setCell(26, 38, flowerSeedId);
  sim.setCell(32, 38, seedId);
  sim.setCell(41, 38, cactusId);
  sim.setCell(46, 38, bambooPlantId);
  sim.setCell(55, 38, kelpId);
  sim.setCell(62, 38, coralId);

  for (let t = 0; t < 240; t++) sim.step();

  const count = (id: number) => {
    let n = 0;
    for (let i = 0; i < sim.size; i++) if (sim.ids[i] === id) n++;
    return n;
  };

  assert.ok(count(woodId) >= 4, `Expected Sapling to grow a Wood trunk, got ${count(woodId)}`);
  assert.ok(count(plantId) >= 6, `Expected Sapling/Seed/Flower to grow Plant foliage, got ${count(plantId)}`);
  assert.ok(count(petalId) >= 2, `Expected FlowerSeed to bloom Petals, got ${count(petalId)}`);
  assert.ok(count(grassId) >= 3, `Expected Grass to spread/grow blades, got ${count(grassId)}`);
  assert.ok(count(cactusId) >= 3, `Expected Cactus to grow taller, got ${count(cactusId)}`);
  assert.ok(count(bambooId) >= 4, `Expected BambooPlant to grow Bamboo stalks, got ${count(bambooId)}`);
  assert.ok(count(vineId) >= 3, `Expected Vine to drape downward, got ${count(vineId)}`);
  assert.ok(count(kelpId) >= 3, `Expected Kelp to grow upward underwater, got ${count(kelpId)}`);
  assert.ok(count(coralId) >= 2, `Expected Coral to branch underwater, got ${count(coralId)}`);
});

test('CreatureEngine runs PlantStage state machine, AnimalMotionMode states, and mobile-first optimizations', async () => {
  const {
    PlantStage,
    AnimalMotionMode,
    packPlantState,
    unpackPlantStage,
    unpackPlantBudget,
    unpackAnimalMode,
  } = await import('./creatureEngine.ts');

  // 1. Verify bit-packed state machine round-trip
  const packed = packPlantState(PlantStage.BLOOMING, 14);
  assert.equal(unpackPlantStage(packed), PlantStage.BLOOMING);
  assert.equal(unpackPlantBudget(packed), 14);

  // 2. Verify Mobile-Lite tier enforces per-tick growth cap & fast-skips MATURE plants
  const sim = new SandboxSimulation(60, 32);
  sim.setQualityTier(0); // Mobile-Lite (maxGrowthOpsPerTick = 28, time-sliced 25%)
  const dirtId = getElementId('dirt');
  const plantId = getElementId('plant');
  const birdId = getElementId('bird');
  const frogId = getElementId('frog');

  for (let x = 2; x < 58; x++) {
    sim.setCell(x, 30, dirtId);
    sim.setCell(x, 29, plantId);
  }
  sim.setCell(20, 10, birdId);
  sim.setCell(30, 28, frogId);

  let sawMatureSkip = false;
  let sawAnimalMode = false;
  for (let t = 0; t < 160; t++) {
    sim.step();
    assert.ok(
      sim.creatures.lastTickStats.plantGrowthOps <= 28,
      `Mobile-Lite must cap plantGrowthOps <= 28 per tick, got ${sim.creatures.lastTickStats.plantGrowthOps}`
    );
    if (sim.creatures.lastTickStats.matureFastSkips > 0) sawMatureSkip = true;
    for (let i = 0; i < sim.size; i++) {
      if (sim.ids[i] === birdId || sim.ids[i] === frogId) {
        const mode = unpackAnimalMode(sim.meta[i]);
        if (
          mode === AnimalMotionMode.CRUISE ||
          mode === AnimalMotionMode.LEAP ||
          mode === AnimalMotionMode.IDLE
        ) {
          sawAnimalMode = true;
        }
      }
    }
  }

  let matureCount = 0;
  for (let i = 0; i < sim.size; i++) {
    if (sim.ids[i] === plantId && unpackPlantStage(sim.meta[i]) === PlantStage.MATURE) {
      matureCount++;
    }
  }
  assert.ok(matureCount > 10, `Expected grown plant cells to transition to PlantStage.MATURE, got ${matureCount}`);
  assert.ok(sawMatureSkip, 'Expected CreatureEngine mobile-first fast-path to skip MATURE plant cells');
  assert.ok(sawAnimalMode, 'Expected animals to populate explicit AnimalMotionMode state bits');
});

test('BiologicalLifecycleManager enforces species growth intervals, velocity profiles, and simulation state transitions', async () => {
  const {
    computeGrowthInterval,
    computeCreatureVelocity,
  } = await import('./biologicalLifecycleManager.ts');
  const { AnimalMotionMode } = await import('./creatureEngine.ts');

  const bambooId = getElementId('bamboo_plant');
  const lichenId = getElementId('lichen');
  const birdId = getElementId('bird');
  const slugId = getElementId('slug');
  const frogId = getElementId('frog');

  // 1. Species-specific growth intervals & hydration/light acceleration
  const bambooBase = computeGrowthInterval(bambooId, false, 1);
  const bambooBoosted = computeGrowthInterval(bambooId, true, 1);
  const lichenBase = computeGrowthInterval(lichenId, false, 1);
  const lichenMobile = computeGrowthInterval(lichenId, false, 0);

  assert.ok(bambooBase < lichenBase, `Expected Bamboo (${bambooBase}) to grow faster than Lichen (${lichenBase})`);
  assert.ok(bambooBoosted < bambooBase, `Expected hydration/light boost (${bambooBoosted}) < base (${bambooBase})`);
  assert.ok(lichenMobile >= lichenBase, `Expected Mobile-Lite tier interval (${lichenMobile}) >= balanced (${lichenBase})`);

  // 2. Species-specific creature velocity profiles across motion modes
  const birdCruise = computeCreatureVelocity(birdId, AnimalMotionMode.CRUISE, 1, 0, 0);
  const slugCruise = computeCreatureVelocity(slugId, AnimalMotionMode.CRUISE, 1, 0, 0);
  const frogLeap = computeCreatureVelocity(frogId, AnimalMotionMode.LEAP, -1, 0, 0);
  const birdIdle = computeCreatureVelocity(birdId, AnimalMotionMode.IDLE, 1, 2.0, -1.0);

  assert.ok(birdCruise.vx > slugCruise.vx * 3, `Expected Bird cruise vx (${birdCruise.vx}) >> Slug (${slugCruise.vx})`);
  assert.ok(frogLeap.vy < -2.0 && frogLeap.vx < -1.0, `Expected Frog leftward leap impulse, got (${frogLeap.vx}, ${frogLeap.vy})`);
  assert.ok(Math.abs(birdIdle.vx) < 2.0 && Math.abs(birdIdle.vy) < 1.0, 'Expected IDLE mode to damp velocity');

  // 3. Integrated SandboxSimulation.lifecycle tracking during sim.step()
  const sim = new SandboxSimulation(48, 30);
  const dirtId = getElementId('dirt');
  const waterId = getElementId('water');
  const saplingId = getElementId('sapling');
  for (let x = 2; x < 46; x++) sim.setCell(x, 28, dirtId);
  sim.setCell(14, 27, saplingId);
  sim.setCell(15, 27, waterId);
  sim.setCell(24, 12, birdId);
  sim.setCell(32, 27, frogId);

  let velocityUpdatesSeen = 0;
  for (let t = 0; t < 120; t++) {
    sim.step();
    velocityUpdatesSeen += sim.lifecycle.stats.velocityUpdates;
  }

  assert.ok(sim.lifecycle.totalPlantTransitions >= 3, `Expected plant lifecycle transitions, got ${sim.lifecycle.totalPlantTransitions}`);
  assert.ok(sim.lifecycle.totalAnimalTransitions >= 5, `Expected animal lifecycle transitions, got ${sim.lifecycle.totalAnimalTransitions}`);
  assert.ok(velocityUpdatesSeen >= 20, `Expected creature velocity updates via BiologicalLifecycleManager, got ${velocityUpdatesSeen}`);
});

test('WebGLParticleRenderer Schlick Fresnel and gravity/light-reactive Liquid Glass math respond accurately', async () => {
  const {
    evaluateSchlickFresnel,
    computeFresnelLiquidParams,
  } = await import('./webglRenderer.ts');

  // 1. Schlick Fresnel monotonically increases toward grazing angles
  const fNormal = evaluateSchlickFresnel(1.0, 0.05);
  const fMid = evaluateSchlickFresnel(0.5, 0.05);
  const fGrazing = evaluateSchlickFresnel(0.05, 0.05);
  const fEdge = evaluateSchlickFresnel(0.0, 0.05);

  assert.ok(Math.abs(fNormal - 0.05) < 1e-6, `Expected normal incidence F(1)=0.05, got ${fNormal}`);
  assert.ok(fMid > fNormal && fGrazing > fMid, `Expected monotonic Fresnel increase: ${fNormal} < ${fMid} < ${fGrazing}`);
  assert.ok(Math.abs(fEdge - 1.0) < 1e-6, `Expected grazing incidence F(0)=1.0, got ${fEdge}`);

  // 2. Gravity orientation flips meniscus normal reference & studio dome key light
  const earth = computeFresnelLiquidParams(0, 9.81, 0, null);
  const inverted = computeFresnelLiquidParams(0, -9.81, 0, null);
  const sideways = computeFresnelLiquidParams(9.81, 0, 0, null);
  const zeroG = computeFresnelLiquidParams(0, 0, 0, null);
  const pointerLit = computeFresnelLiquidParams(0, 9.81, 0, { x: 0.82, y: 0.24 });

  assert.equal(earth.gravityDirY, 1);
  assert.equal(earth.gravityMagNorm, 1);
  assert.ok(earth.lightY < 0.5, `Expected Earth gravity key light in upper dome, got y=${earth.lightY}`);

  assert.equal(inverted.gravityDirY, -1);
  assert.equal(inverted.gravityMagNorm, 1);
  assert.ok(inverted.lightY > 0.5, `Expected Inverted gravity key light in lower dome, got y=${inverted.lightY}`);

  assert.equal(sideways.gravityDirX, 1);
  assert.equal(sideways.gravityDirY, 0);

  assert.equal(zeroG.gravityMagNorm, 0);

  assert.ok(Math.abs(pointerLit.lightX - 0.82) < 1e-6 && Math.abs(pointerLit.lightY - 0.24) < 1e-6);
});



