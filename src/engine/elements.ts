import { PERIODIC_ELEMENTS_RAW } from './periodicTable';
import { CategoryId, CategoryMeta, ElementDef, MatterState, ToolMeta } from './types';

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'land', label: 'Land', accent: '#E5B85B' },
  { id: 'liquids', label: 'Liquids', accent: '#38A3FF' },
  { id: 'life', label: 'Life', accent: '#32D74B' },
  { id: 'powders', label: 'Powders', accent: '#D4B483' },
  { id: 'solids', label: 'Solids', accent: '#9BA3B4' },
  { id: 'energy', label: 'Energy', accent: '#FF9F0A' },
  { id: 'weapons', label: 'Weapons', accent: '#FF453A' },
  { id: 'gases', label: 'Gases', accent: '#64D2FF' },
  { id: 'food', label: 'Food', accent: '#FF8A65' },
  { id: 'machines', label: 'Machines', accent: '#BF5AF2' },
  { id: 'special', label: 'Special', accent: '#5E5CE6' },
  { id: 'periodic', label: 'Periodic (118)', accent: '#0A84FF' },
];

export const TOOLS: ToolMeta[] = [
  { id: 'erase', label: 'Erase', shortcut: 'E', accent: '#FF6B9D', description: 'Remove particles inside brush' },
  { id: 'drag', label: 'Drag', shortcut: 'D', accent: '#A8C69F', description: 'Grab & fling liquids and solids' },
  { id: 'pick', label: 'Pick', shortcut: 'I', accent: '#64D2FF', description: 'Sample element from canvas' },
  { id: 'mix', label: 'Mix', shortcut: 'X', accent: '#F2C97D', description: 'Swirl and agitate fluids & powders' },
  { id: 'heat', label: 'Heat', shortcut: 'H', accent: '#FF453A', description: 'Inject thermal energy (+120°C)' },
  { id: 'cool', label: 'Cool', shortcut: 'C', accent: '#0A84FF', description: 'Extract heat (-100°C cryo)' },
  { id: 'lookup', label: 'Lookup', shortcut: 'L', accent: '#7CA3A8', description: 'Inspect temperature, velocity & composition' },
  { id: 'shock', label: 'Shock', shortcut: 'K', accent: '#FFD60A', description: 'Discharge high-voltage arc' },
  { id: 'paint', label: 'Paint', shortcut: 'T', accent: '#BF5AF2', description: 'Tint particles with current element hue' },
  { id: 'smash', label: 'Smash', shortcut: 'S', accent: '#98A0B3', description: 'Shatter brittle solids with kinetic impulse' },
  { id: 'gravity', label: 'Gravity', shortcut: 'G', accent: '#30D158', description: 'Place or drag Attractor / Repulsor wells' },
];

interface RawElementSpec {
  key: string;
  name: string;
  symbol?: string;
  category: CategoryId;
  state: MatterState;
  color: string;
  colorVariance?: number;
  density: number;
  defaultTemp?: number;
  meltC?: number;
  boilC?: number;
  conductivity?: number;
  viscosity?: number;
  brittle?: boolean;
  immovable?: boolean;
  electricConductivity?: number;
  flammableTemp?: number;
  radioactive?: number;
  reactivity?: ElementDef['reactivity'];
  glow?: number;
  description: string;
}

const SANDBOX_RAW: RawElementSpec[] = [
  // ======================== LAND ========================
  { key: 'sand', name: 'Sand', category: 'land', state: 'powder', color: '#E2C275', colorVariance: 18, density: 2.65, meltC: 1700, conductivity: 0.2, description: 'Fine silica grains that melt into glass at extreme heat.' },
  { key: 'dirt', name: 'Dirt', category: 'land', state: 'powder', color: '#7D5A3C', colorVariance: 16, density: 1.5, conductivity: 0.18, description: 'Organic topsoil; absorbs water to become rich mud.' },
  { key: 'mud', name: 'Mud', category: 'land', state: 'powder', color: '#563D28', colorVariance: 12, density: 1.73, boilC: 105, conductivity: 0.35, description: 'Water-saturated soil that dries back to dirt when heated.' },
  { key: 'rock', name: 'Rock', category: 'land', state: 'powder', color: '#7A7F87', colorVariance: 18, density: 2.75, meltC: 1200, conductivity: 0.3, brittle: true, description: 'Heavy mineral rubble; melts into molten magma.' },
  { key: 'rock_wall', name: 'RockWall', category: 'land', state: 'solid', color: '#5A606B', colorVariance: 12, density: 2.8, meltC: 1300, conductivity: 0.3, immovable: true, brittle: true, description: 'Structural stone barrier; shatters with Smash.' },
  { key: 'sandstone', name: 'Sandstone', category: 'land', state: 'solid', color: '#C89B63', colorVariance: 14, density: 2.35, meltC: 1550, conductivity: 0.25, immovable: true, brittle: true, description: 'Layered sedimentary stone; shatters into sand.' },
  { key: 'mudstone', name: 'Mudstone', category: 'land', state: 'solid', color: '#7B634E', colorVariance: 12, density: 2.3, meltC: 1250, conductivity: 0.25, immovable: true, brittle: true, description: 'Compacted siltstone formed from ancient mud beds.' },
  { key: 'snow', name: 'Snow', category: 'land', state: 'powder', color: '#EAF4FF', colorVariance: 8, density: 0.45, defaultTemp: -8, meltC: 0, conductivity: 0.15, reactivity: 'water', description: 'Crystalline frozen precipitation that melts into water.' },
  { key: 'gravel', name: 'Gravel', category: 'land', state: 'powder', color: '#8E929B', colorVariance: 22, density: 2.5, meltC: 1250, conductivity: 0.24, description: 'Coarse aggregate grains with steep angle of repose.' },
  { key: 'clay', name: 'Clay', category: 'land', state: 'powder', color: '#B37A59', colorVariance: 10, density: 1.9, meltC: 950, conductivity: 0.25, description: 'Fine silicate mineral that fires into baked clay and brick.' },
  { key: 'clay_soil', name: 'ClaySoil', category: 'land', state: 'powder', color: '#9E6E54', colorVariance: 14, density: 1.75, conductivity: 0.22, description: 'Dense clay-rich soil retaining moisture.' },
  { key: 'permafrost', name: 'Permafrost', category: 'land', state: 'solid', color: '#6E8594', colorVariance: 10, density: 1.85, defaultTemp: -20, meltC: 0, conductivity: 0.4, immovable: true, brittle: true, description: 'Frozen earth that thaws into mud above freezing.' },
  { key: 'mycelium', name: 'Mycelium', category: 'land', state: 'solid', color: '#C7B8C9', colorVariance: 12, density: 0.9, conductivity: 0.2, immovable: true, flammableTemp: 260, reactivity: 'organic', description: 'Fungal network that spreads through dirt and decaying wood.' },
  { key: 'mulch', name: 'Mulch', category: 'land', state: 'powder', color: '#6E462C', colorVariance: 16, density: 0.6, conductivity: 0.14, flammableTemp: 230, reactivity: 'organic', description: 'Shredded organic bark that nurtures plants and burns easily.' },
  { key: 'basalt', name: 'Basalt', category: 'land', state: 'solid', color: '#393E47', colorVariance: 10, density: 3.0, meltC: 1150, conductivity: 0.35, immovable: true, brittle: true, description: 'Dense volcanic rock formed from cooled magma.' },
  { key: 'tuff', name: 'Tuff', category: 'land', state: 'solid', color: '#8C7A6B', colorVariance: 14, density: 2.1, meltC: 1200, conductivity: 0.24, immovable: true, brittle: true, description: 'Porous rock consolidated from volcanic ash.' },
  { key: 'cinnabar', name: 'Cinnabar', symbol: 'HgS', category: 'land', state: 'solid', color: '#C43B3B', colorVariance: 14, density: 8.1, meltC: 580, conductivity: 0.3, immovable: true, brittle: true, description: 'Scarlet mercury sulfide ore; releases liquid mercury when roasted.' },
  { key: 'limestone', name: 'Limestone', symbol: 'CaCO₃', category: 'land', state: 'solid', color: '#D4CEB8', colorVariance: 12, density: 2.6, meltC: 1330, conductivity: 0.25, immovable: true, brittle: true, reactivity: 'base', description: 'Calcium carbonate stone that fizzes CO₂ with acid.' },

  // ======================== LIQUIDS (Image 1) ========================
  { key: 'water', name: 'Water', symbol: 'H₂O', category: 'liquids', state: 'liquid', color: '#2E8BFF', colorVariance: 10, density: 1.0, defaultTemp: 20, meltC: 0, boilC: 100, conductivity: 0.62, viscosity: 0.08, electricConductivity: 0.45, reactivity: 'water', description: 'Universal solvent; freezes to ice, boils to steam, reacts violently with alkali metals.' },
  { key: 'saltwater', name: 'SaltWater', symbol: 'NaCl(aq)', category: 'liquids', state: 'liquid', color: '#3E82F7', colorVariance: 10, density: 1.04, defaultTemp: 20, meltC: -12, boilC: 104, conductivity: 0.68, viscosity: 0.1, electricConductivity: 0.85, reactivity: 'water', description: 'Dense conductive brine solution; sinks beneath fresh water.' },
  { key: 'lava', name: 'Magma', category: 'liquids', state: 'liquid', color: '#FF5B14', colorVariance: 18, density: 2.8, defaultTemp: 1180, meltC: 850, boilC: 2800, conductivity: 0.55, viscosity: 0.68, glow: 0.94, description: 'Incandescent molten silicate; quenches into basalt or obsidian on water contact.' },
  { key: 'slime', name: 'Slime', category: 'liquids', state: 'liquid', color: '#6BD459', colorVariance: 14, density: 1.15, viscosity: 0.72, conductivity: 0.3, glow: 0.2, description: 'Viscoelastic gelatinous fluid that flows sluggishly.' },
  { key: 'wet_cement', name: 'Cement', category: 'liquids', state: 'liquid', color: '#9FA5AE', colorVariance: 10, density: 2.1, viscosity: 0.74, conductivity: 0.3, description: 'Pourable slurry that cures into hardened structural concrete.' },
  { key: 'oil', name: 'Oil', category: 'liquids', state: 'liquid', color: '#452414', colorVariance: 8, density: 0.84, boilC: 310, conductivity: 0.18, viscosity: 0.32, flammableTemp: 210, reactivity: 'fuel', description: 'Immiscible crude hydrocarbon that floats on water and burns intensely.' },
  { key: 'lamp_oil', name: 'LampOil', category: 'liquids', state: 'liquid', color: '#B3AA88', colorVariance: 8, density: 0.8, boilC: 240, conductivity: 0.2, viscosity: 0.14, flammableTemp: 150, reactivity: 'fuel', description: 'Refined kerosene lamp fuel with low viscosity and bright flame.' },
  { key: 'soap_bubble', name: 'Foam', category: 'liquids', state: 'liquid', color: '#CFDCEB', colorVariance: 12, density: 0.28, viscosity: 0.55, conductivity: 0.12, description: 'Aerated surfactant froth that floats gently over liquids.' },
  { key: 'acid', name: 'Acid', symbol: 'HCl', category: 'liquids', state: 'liquid', color: '#78E83A', colorVariance: 12, density: 1.18, boilC: 108, conductivity: 0.52, viscosity: 0.14, electricConductivity: 0.8, reactivity: 'acid', glow: 0.32, description: 'Strong corrosive acid that dissolves metals and neutralizes bases.' },
  { key: 'glue', name: 'Glue', category: 'liquids', state: 'liquid', color: '#ECEFF2', colorVariance: 6, density: 1.12, viscosity: 0.8, conductivity: 0.18, description: 'Sticky adhesive polymer that binds loose powders on contact.' },
  { key: 'soda', name: 'Soda', category: 'liquids', state: 'liquid', color: '#592B1B', colorVariance: 10, density: 1.04, boilC: 98, conductivity: 0.5, viscosity: 0.12, description: 'Carbonated beverage releasing gentle CO₂ bubbles.' },
  { key: 'juice', name: 'Juice', category: 'liquids', state: 'liquid', color: '#F0A830', colorVariance: 12, density: 1.05, boilC: 101, conductivity: 0.5, viscosity: 0.14, description: 'Sweet citrus fluid.' },
  { key: 'milk', name: 'Milk', category: 'liquids', state: 'liquid', color: '#F5F4EE', colorVariance: 5, density: 1.03, boilC: 100.5, conductivity: 0.5, viscosity: 0.18, description: 'Colloidal dairy emulsion; curdles on contact with acid.' },
  { key: 'vinegar', name: 'Vinegar', category: 'liquids', state: 'liquid', color: '#E8D5A7', colorVariance: 8, density: 1.01, boilC: 101, conductivity: 0.5, viscosity: 0.12, reactivity: 'acid', description: 'Acetic acid solution; erupts into CO₂ foam with baking soda.' },
  { key: 'ethanol', name: 'Alcohol', symbol: 'C₂H₅OH', category: 'liquids', state: 'liquid', color: '#C8CFD6', colorVariance: 6, density: 0.789, boilC: 78, conductivity: 0.35, viscosity: 0.08, flammableTemp: 155, reactivity: 'fuel', description: 'Volatile ethanol; floats on water and ignites rapidly.' },
  { key: 'soap', name: 'Soap', category: 'liquids', state: 'liquid', color: '#E3EEF5', colorVariance: 8, density: 1.06, viscosity: 0.45, conductivity: 0.35, reactivity: 'base', description: 'Surfactant cleanser; whips into foam with water and neutralizes mild acid.' },
  { key: 'bleach', name: 'Bleach', symbol: 'NaClO', category: 'liquids', state: 'liquid', color: '#F2F7F4', colorVariance: 6, density: 1.11, boilC: 101, conductivity: 0.5, viscosity: 0.12, reactivity: 'base', description: 'Strong alkaline oxidizer; reacts with acid or ammonia to release chlorine.' },
  { key: 'dye', name: 'Dye', category: 'liquids', state: 'liquid', color: '#00C7BE', colorVariance: 42, density: 1.01, boilC: 102, conductivity: 0.5, viscosity: 0.1, glow: 0.25, description: 'Prismatic tracer liquid for visualizing fluid mixing and vortices.' },
  { key: 'ink', name: 'Ink', category: 'liquids', state: 'liquid', color: '#1E222B', colorVariance: 6, density: 1.08, boilC: 103, conductivity: 0.42, viscosity: 0.18, description: 'Deep obsidian pigment fluid.' },
  { key: 'blood', name: 'Blood', category: 'liquids', state: 'liquid', color: '#D1192E', colorVariance: 10, density: 1.06, defaultTemp: 37, boilC: 102, conductivity: 0.55, viscosity: 0.28, description: 'Warm viscoelastic biological fluid.' },
  { key: 'vaccine', name: 'Vaccine', category: 'liquids', state: 'liquid', color: '#E3D5BA', colorVariance: 8, density: 1.02, viscosity: 0.14, conductivity: 0.45, description: 'Immunizing solution that neutralizes Plague and Virus.' },
  { key: 'poison', name: 'Poison', category: 'liquids', state: 'liquid', color: '#1CF22C', colorVariance: 14, density: 1.12, viscosity: 0.22, conductivity: 0.4, glow: 0.45, description: 'Toxic mutagen that corrupts life and water until neutralized by Antidote.' },
  { key: 'antidote', name: 'Antidote', category: 'liquids', state: 'liquid', color: '#C9C455', colorVariance: 10, density: 1.05, viscosity: 0.16, conductivity: 0.45, description: 'Restorative reagent that neutralizes Poison and Plague.' },
  { key: 'honey', name: 'Honey', category: 'liquids', state: 'liquid', color: '#E89B1C', colorVariance: 10, density: 1.42, boilC: 145, conductivity: 0.2, viscosity: 0.82, description: 'Dense, high-viscosity golden nectar.' },
  { key: 'sap', name: 'Sap', category: 'liquids', state: 'liquid', color: '#C97B24', colorVariance: 10, density: 1.25, viscosity: 0.72, conductivity: 0.2, description: 'Resinous tree exudate.' },
  { key: 'caramel', name: 'Caramel', category: 'liquids', state: 'liquid', color: '#D98C52', colorVariance: 10, density: 1.38, defaultTemp: 90, viscosity: 0.78, conductivity: 0.22, description: 'Molten caramelized sugar.' },
  { key: 'molasses', name: 'Molasses', category: 'liquids', state: 'liquid', color: '#33140A', colorVariance: 6, density: 1.46, viscosity: 0.88, conductivity: 0.2, description: 'Ultra-viscous dark sugar syrup.' },
  { key: 'ketchup', name: 'Ketchup', category: 'liquids', state: 'liquid', color: '#E03124', colorVariance: 8, density: 1.15, viscosity: 0.74, conductivity: 0.35, description: 'Thick shear-thinning tomato condiment.' },
  { key: 'mayo', name: 'Mayo', category: 'liquids', state: 'liquid', color: '#F2F0C9', colorVariance: 6, density: 0.94, viscosity: 0.82, conductivity: 0.22, description: 'Creamy emulsified oil-egg dressing.' },
  { key: 'liquid_h2', name: 'LiquidHydrogen', symbol: 'LH₂', category: 'liquids', state: 'liquid', color: '#8CB4DB', colorVariance: 8, density: 0.071, defaultTemp: -256, boilC: -252.9, conductivity: 0.45, viscosity: 0.02, flammableTemp: -100, reactivity: 'cryo', glow: 0.3, description: 'Ultra-light cryogenic rocket fuel; boils to explosive hydrogen gas.' },
  { key: 'liquid_n2', name: 'LiquidNitrogen', symbol: 'LN₂', category: 'liquids', state: 'liquid', color: '#C2DBE8', colorVariance: 8, density: 0.808, defaultTemp: -200, boilC: -195.8, conductivity: 0.5, viscosity: 0.05, reactivity: 'cryo', glow: 0.25, description: 'Cryogenic coolant that flash-freezes water and condenses hot vapors.' },

  // ======================== LIFE (Image 2) ========================
  { key: 'plant', name: 'Plant', category: 'life', state: 'solid', color: '#14C42E', colorVariance: 16, density: 0.8, conductivity: 0.2, immovable: true, flammableTemp: 260, reactivity: 'organic', description: 'Living foliage that grows upward when hydrated.' },
  { key: 'grass', name: 'Grass', category: 'life', state: 'solid', color: '#298C33', colorVariance: 16, density: 0.75, conductivity: 0.2, immovable: true, flammableTemp: 240, reactivity: 'organic', description: 'Spreads across damp dirt and topsoil.' },
  { key: 'algae', name: 'Algae', category: 'life', state: 'powder', color: '#61A626', colorVariance: 14, density: 0.96, conductivity: 0.3, reactivity: 'organic', description: 'Aquatic flora that floats near the water surface.' },
  { key: 'cell', name: 'Cell', category: 'life', state: 'powder', color: '#7CFF1C', colorVariance: 14, density: 1.05, conductivity: 0.3, reactivity: 'organic', glow: 0.22, description: 'Dividing biological cell; thrives in water and primordial soup.' },
  { key: 'plague', name: 'Plague', category: 'life', state: 'gas', color: '#5D1E96', colorVariance: 18, density: 0.0014, conductivity: 0.2, glow: 0.4, description: 'Contagious pathogen that infects organic matter; cured by Vaccine or Antidote.' },
  { key: 'worm', name: 'Worm', category: 'life', state: 'powder', color: '#D95D48', colorVariance: 12, density: 1.1, conductivity: 0.2, reactivity: 'organic', description: 'Burrowing annelid that aerates soil and mud.' },
  { key: 'flea', name: 'Flea', category: 'life', state: 'powder', color: '#9E4B3A', colorVariance: 10, density: 0.9, conductivity: 0.2, reactivity: 'organic', description: 'Tiny hopping insect.' },
  { key: 'termite', name: 'Termite', category: 'life', state: 'powder', color: '#E39B62', colorVariance: 12, density: 1.0, conductivity: 0.2, reactivity: 'organic', description: 'Wood-boring insect that chews through timber and turns it into sawdust.' },
  { key: 'ant', name: 'Ant', category: 'life', state: 'powder', color: '#6B1717', colorVariance: 10, density: 1.1, conductivity: 0.2, reactivity: 'organic', description: 'Foraging colony insect that tunnels through sand and dirt.' },
  { key: 'spider', name: 'Spider', category: 'life', state: 'powder', color: '#59373D', colorVariance: 10, density: 1.0, conductivity: 0.2, reactivity: 'organic', description: 'Predatory arachnid.' },
  { key: 'fly', name: 'Fly', category: 'life', state: 'powder', color: '#595E57', colorVariance: 10, density: 0.9, conductivity: 0.1, reactivity: 'organic', description: 'Buzzing winged insect that darts through the air.' },
  { key: 'firefly', name: 'Firefly', category: 'life', state: 'powder', color: '#E8FF5A', colorVariance: 16, density: 0.9, conductivity: 0.1, glow: 0.92, reactivity: 'organic', description: 'Bioluminescent flying beetle leaving soft glowing trails.' },
  { key: 'bee', name: 'Bee', category: 'life', state: 'powder', color: '#F2C71E', colorVariance: 16, density: 0.92, conductivity: 0.1, reactivity: 'organic', description: 'Flying pollinator that seeks flowers and produces honey.' },
  { key: 'stink_bug', name: 'StinkBug', category: 'life', state: 'powder', color: '#69573C', colorVariance: 10, density: 1.0, conductivity: 0.2, reactivity: 'organic', description: 'Crawling beetle that releases stench gas when heated or agitated.' },
  { key: 'human', name: 'Human', category: 'life', state: 'powder', color: '#D4B094', colorVariance: 14, density: 1.05, defaultTemp: 37, conductivity: 0.35, reactivity: 'organic', description: 'Warm-blooded bipedal explorer that walks, climbs ledges, and swims.' },
  { key: 'bird', name: 'Bird', category: 'life', state: 'powder', color: '#C48A5E', colorVariance: 16, density: 0.92, defaultTemp: 40, conductivity: 0.2, reactivity: 'organic', description: 'Soaring avian lifeform that glides and swoops across the sky.' },
  { key: 'rat', name: 'Rat', category: 'life', state: 'powder', color: '#99909B', colorVariance: 12, density: 1.05, defaultTemp: 37, conductivity: 0.25, reactivity: 'organic', description: 'Scurrying rodent.' },
  { key: 'frog', name: 'Frog', category: 'life', state: 'powder', color: '#5E8A26', colorVariance: 12, density: 1.02, conductivity: 0.3, reactivity: 'organic', description: 'Amphibious jumper thriving near water.' },
  { key: 'fish', name: 'Fish', category: 'life', state: 'powder', color: '#B39370', colorVariance: 14, density: 1.01, conductivity: 0.35, reactivity: 'organic', description: 'Aquatic swimmer buoyant inside water.' },
  { key: 'slug', name: 'Slug', category: 'life', state: 'powder', color: '#7D7434', colorVariance: 10, density: 1.08, conductivity: 0.25, reactivity: 'organic', description: 'Slow gastropod sensitive to salt.' },
  { key: 'snail', name: 'Snail', category: 'life', state: 'powder', color: '#784819', colorVariance: 12, density: 1.25, conductivity: 0.25, reactivity: 'organic', description: 'Shelled gastropod.' },
  { key: 'bone', name: 'Bone', category: 'life', state: 'solid', color: '#EAECEB', colorVariance: 8, density: 1.9, meltC: 1600, conductivity: 0.25, immovable: true, brittle: true, description: 'Calcium phosphate skeletal structure; dissolves in strong acid.' },
  { key: 'sapling', name: 'Sapling', category: 'life', state: 'powder', color: '#3FA84A', colorVariance: 12, density: 0.9, conductivity: 0.2, flammableTemp: 250, reactivity: 'organic', description: 'Grows upward into wood and foliage when watered.' },
  { key: 'pinecone', name: 'Pinecone', category: 'life', state: 'powder', color: '#614231', colorVariance: 10, density: 0.85, conductivity: 0.15, flammableTemp: 240, reactivity: 'organic', description: 'Conifer seed cone.' },
  { key: 'cactus', name: 'Cactus', category: 'life', state: 'solid', color: '#73A650', colorVariance: 12, density: 0.9, conductivity: 0.22, immovable: true, flammableTemp: 280, reactivity: 'organic', description: 'Arid succulent that grows out of sand.' },
  { key: 'kelp', name: 'Kelp', category: 'life', state: 'solid', color: '#839C2A', colorVariance: 12, density: 0.98, conductivity: 0.3, immovable: true, reactivity: 'organic', description: 'Underwater seaweed thriving in saltwater.' },
  { key: 'coral', name: 'Coral', category: 'life', state: 'solid', color: '#F07189', colorVariance: 32, density: 2.1, conductivity: 0.25, immovable: true, brittle: true, reactivity: 'base', description: 'Vibrant calcareous reef colony.' },
  { key: 'seed', name: 'Seeds', category: 'life', state: 'powder', color: '#71B046', colorVariance: 12, density: 1.1, conductivity: 0.15, flammableTemp: 270, reactivity: 'organic', description: 'Sprouts into thriving plants upon contact with water or mud.' },
  { key: 'pollen', name: 'Pollen', category: 'life', state: 'powder', color: '#FAF2A8', colorVariance: 8, density: 0.35, conductivity: 0.12, flammableTemp: 200, reactivity: 'organic', description: 'Fine drifting botanical grains.' },
  { key: 'flower_seed', name: 'FlowerSeed', category: 'life', state: 'powder', color: '#29962B', colorVariance: 12, density: 1.05, conductivity: 0.18, reactivity: 'organic', description: 'Blooms colorful petals when hydrated.' },
  { key: 'petal', name: 'Petal', category: 'life', state: 'powder', color: '#FF5CE6', colorVariance: 45, density: 0.4, conductivity: 0.15, flammableTemp: 230, reactivity: 'organic', description: 'Delicate prismatic blossom petals.' },
  { key: 'vine', name: 'Vine', category: 'life', state: 'solid', color: '#147A1E', colorVariance: 12, density: 0.8, conductivity: 0.2, immovable: true, flammableTemp: 250, reactivity: 'organic', description: 'Climbing foliage that creeps downward and sideways.' },
  { key: 'bamboo_plant', name: 'BambooPlant', category: 'life', state: 'solid', color: '#D6A665', colorVariance: 10, density: 0.82, conductivity: 0.2, immovable: true, flammableTemp: 280, reactivity: 'organic', description: 'Fast-growing tall bamboo shoot.' },
  { key: 'mushroom_spore', name: 'MushroomSpore', category: 'life', state: 'powder', color: '#C2B0C9', colorVariance: 18, density: 0.5, conductivity: 0.15, reactivity: 'organic', description: 'Germinates into fungal mycelium on damp soil.' },
  { key: 'lichen', name: 'Lichen', category: 'life', state: 'solid', color: '#8FA89C', colorVariance: 10, density: 0.75, conductivity: 0.18, immovable: true, reactivity: 'organic', description: 'Symbiotic organism that clings to rock walls.' },
  { key: 'primordial_soup', name: 'PrimordialSoup', category: 'life', state: 'liquid', color: '#6E2B26', colorVariance: 14, density: 1.08, viscosity: 0.22, conductivity: 0.5, electricConductivity: 0.7, description: 'Prebiotic amino broth; sparks into living Cells when struck by Lightning or Shock.' },

  // ======================== POWDERS (Image 3) ========================
  { key: 'concrete_powder', name: 'Concrete', category: 'powders', state: 'powder', color: '#A9ADB5', colorVariance: 10, density: 2.3, conductivity: 0.22, description: 'Dry cement mix that hydrates into solid concrete.' },
  { key: 'dust', name: 'Dust', category: 'powders', state: 'powder', color: '#73767D', colorVariance: 14, density: 0.4, conductivity: 0.1, flammableTemp: 240, description: 'Ultra-fine airborne particulate; causes dust flashes if ignited.' },
  { key: 'ash', name: 'Ash', category: 'powders', state: 'powder', color: '#9EA3AD', colorVariance: 16, density: 0.65, conductivity: 0.14, reactivity: 'base', description: 'Alkaline combustion residue.' },
  { key: 'charcoal', name: 'Charcoal', category: 'powders', state: 'powder', color: '#282A30', colorVariance: 10, density: 1.4, conductivity: 0.22, flammableTemp: 340, reactivity: 'fuel', description: 'Carbon fuel burning into lasting embers.' },
  { key: 'tinder', name: 'Tinder', category: 'powders', state: 'powder', color: '#8C6245', colorVariance: 12, density: 0.5, conductivity: 0.12, flammableTemp: 150, reactivity: 'fuel', description: 'Dry kindling that ignites at low temperature.' },
  { key: 'sawdust', name: 'Sawdust', category: 'powders', state: 'powder', color: '#D1A956', colorVariance: 14, density: 0.45, conductivity: 0.12, flammableTemp: 205, reactivity: 'fuel', description: 'Buoyant flammable wood shavings.' },
  { key: 'wax', name: 'Wax', category: 'powders', state: 'solid', color: '#F5E7C6', colorVariance: 8, density: 0.93, meltC: 58, boilC: 370, conductivity: 0.12, immovable: true, flammableTemp: 260, reactivity: 'fuel', description: 'Low-melting barrier for thermal valves.' },
  { key: 'incense', name: 'Incense', category: 'powders', state: 'powder', color: '#4A261E', colorVariance: 10, density: 1.1, conductivity: 0.16, flammableTemp: 220, reactivity: 'fuel', description: 'Smolders slowly to release fragrant smoke.' },
  { key: 'lye', name: 'Lye', symbol: 'NaOH', category: 'powders', state: 'powder', color: '#D4E1F5', colorVariance: 8, density: 2.13, meltC: 318, conductivity: 0.35, reactivity: 'base', description: 'Strong caustic alkali; violently neutralizes acids and reacts with oil to make soap.' },
  { key: 'thermite', name: 'Thermite', category: 'powders', state: 'powder', color: '#73454E', colorVariance: 14, density: 3.4, conductivity: 0.4, flammableTemp: 450, reactivity: 'explosive', description: 'Aluminothermic powder reaching >2200°C, melting right through steel.' },
  { key: 'slag', name: 'Slag', category: 'powders', state: 'powder', color: '#5E5354', colorVariance: 14, density: 2.9, meltC: 1180, conductivity: 0.3, description: 'Glassy metallic smelting byproduct.' },
  { key: 'diamond', name: 'Diamond', symbol: 'C', category: 'powders', state: 'solid', color: '#61D4FA', colorVariance: 14, density: 3.51, meltC: 3550, conductivity: 0.99, immovable: true, glow: 0.32, description: 'Ultra-hard carbon crystal with exceptional thermal conductivity.' },
  { key: 'gold_coin', name: 'GoldCoin', symbol: 'Au', category: 'powders', state: 'powder', color: '#F5C440', colorVariance: 14, density: 19.3, meltC: 1064, conductivity: 0.94, electricConductivity: 0.95, reactivity: 'metal', description: 'Dense gleaming bullion grains.' },
  { key: 'rust', name: 'Rust', symbol: 'Fe₂O₃', category: 'powders', state: 'powder', color: '#A64B2A', colorVariance: 16, density: 5.2, meltC: 1565, conductivity: 0.3, description: 'Iron oxide formed when iron or steel oxidizes.' },
  { key: 'metal_scrap', name: 'MetalScrap', category: 'powders', state: 'powder', color: '#B5BCC4', colorVariance: 18, density: 7.4, meltC: 1420, conductivity: 0.72, electricConductivity: 0.85, reactivity: 'metal', description: 'Recycled ferrous shavings; conducts electricity and rusts in brine.' },
  { key: 'glass_shard', name: 'GlassShard', category: 'powders', state: 'powder', color: '#77A8B0', colorVariance: 12, density: 2.5, meltC: 1480, conductivity: 0.3, description: 'Shattered silica splinters; re-melts into solid glass.' },
  { key: 'baked_clay', name: 'BakedClay', category: 'powders', state: 'powder', color: '#BD6052', colorVariance: 12, density: 2.1, meltC: 1350, conductivity: 0.25, description: 'Kiln-hardened terracotta grains.' },
  { key: 'feather', name: 'Feather', category: 'powders', state: 'powder', color: '#F2F4F7', colorVariance: 6, density: 0.15, conductivity: 0.08, flammableTemp: 210, reactivity: 'organic', description: 'Ultra-light drifting plumage.' },
  { key: 'confetti', name: 'Confetti', category: 'powders', state: 'powder', color: '#FF70A6', colorVariance: 50, density: 0.25, conductivity: 0.1, flammableTemp: 230, description: 'Festive fluttering multi-colored paper flakes.' },
  { key: 'glitter', name: 'Glitter', category: 'powders', state: 'powder', color: '#B37CFF', colorVariance: 45, density: 1.2, conductivity: 0.25, glow: 0.45, description: 'Sparkling prismatic micro-flakes.' },
  { key: 'bead', name: 'Bead', category: 'powders', state: 'powder', color: '#7AC7FF', colorVariance: 45, density: 1.35, conductivity: 0.18, description: 'Smooth rolling polymer beads.' },
  { key: 'color_sand', name: 'ColorSand', category: 'powders', state: 'powder', color: '#47E5B8', colorVariance: 48, density: 2.6, meltC: 1650, conductivity: 0.2, description: 'Chromatic silica sand for layered art.' },
  { key: 'borax', name: 'Borax', category: 'powders', state: 'powder', color: '#F2F5FA', colorVariance: 6, density: 1.73, meltC: 743, conductivity: 0.25, reactivity: 'base', description: 'Borate mineral salt; cross-links glue into slime!' },

  // ======================== SOLIDS (Image 4) ========================
  { key: 'wall', name: 'Wall', category: 'solids', state: 'solid', color: '#7D828C', colorVariance: 6, density: 10.0, conductivity: 0.05, immovable: true, description: 'Indestructible insulating chamber barrier.' },
  { key: 'ice', name: 'Ice', symbol: 'H₂O(s)', category: 'solids', state: 'solid', color: '#A5E3FF', colorVariance: 8, density: 0.917, defaultTemp: -15, meltC: 0, conductivity: 0.48, immovable: true, brittle: true, reactivity: 'water', description: 'Frozen water lattice; brittle and melts cleanly into liquid water.' },
  { key: 'wood', name: 'Wood', category: 'solids', state: 'solid', color: '#8A5A36', colorVariance: 14, density: 0.72, conductivity: 0.14, immovable: true, flammableTemp: 290, reactivity: 'organic', description: 'Structural timber; ignites into ember and ash.' },
  { key: 'glass', name: 'Glass', symbol: 'SiO₂', category: 'solids', state: 'solid', color: '#8EC9D9', colorVariance: 6, density: 2.5, meltC: 1500, conductivity: 0.32, immovable: true, brittle: true, description: 'Rigid amorphous silica; shatters into glass shards.' },
  { key: 'stained_glass', name: 'StainedGlass', category: 'solids', state: 'solid', color: '#5CC49A', colorVariance: 42, density: 2.5, meltC: 1500, conductivity: 0.32, immovable: true, brittle: true, glow: 0.18, description: 'Jewel-toned cathedral glass.' },
  { key: 'brick', name: 'Brick', category: 'solids', state: 'solid', color: '#BD423A', colorVariance: 14, density: 2.0, meltC: 1450, conductivity: 0.22, immovable: true, brittle: true, description: 'Kiln-fired masonry wall.' },
  { key: 'ruins', name: 'Ruins', category: 'solids', state: 'solid', color: '#585B61', colorVariance: 18, density: 2.3, meltC: 1350, conductivity: 0.22, immovable: true, brittle: true, description: 'Weathered ancient stonework.' },
  { key: 'adobe', name: 'Adobe', category: 'solids', state: 'solid', color: '#9E6E52', colorVariance: 12, density: 1.8, meltC: 1200, conductivity: 0.18, immovable: true, brittle: true, description: 'Sun-dried earthen brick.' },
  { key: 'gel', name: 'Gel', category: 'solids', state: 'solid', color: '#9E7866', colorVariance: 10, density: 1.1, meltC: 75, conductivity: 0.2, immovable: true, description: 'Soft semi-solid colloid.' },
  { key: 'straw', name: 'Straw', category: 'solids', state: 'solid', color: '#C7A972', colorVariance: 14, density: 0.35, conductivity: 0.08, immovable: true, flammableTemp: 195, reactivity: 'fuel', description: 'Dry thatch stalks; ignites rapidly.' },
  { key: 'porcelain', name: 'Porcelain', category: 'solids', state: 'solid', color: '#DCE0D5', colorVariance: 6, density: 2.4, meltC: 1650, conductivity: 0.24, immovable: true, brittle: true, description: 'Vitrified white ceramic insulator.' },
  { key: 'paper', name: 'Paper', category: 'solids', state: 'solid', color: '#F0F2F5', colorVariance: 4, density: 0.8, conductivity: 0.1, immovable: true, flammableTemp: 233, reactivity: 'fuel', description: 'Cellulose sheet; chars at 233°C.' },
  { key: 'plastic', name: 'Plastic', category: 'solids', state: 'solid', color: '#B3D1D4', colorVariance: 8, density: 0.95, meltC: 180, conductivity: 0.12, immovable: true, flammableTemp: 350, description: 'Thermoplastic polymer wall.' },
  { key: 'cloth', name: 'Cloth', category: 'solids', state: 'solid', color: '#E8EBF0', colorVariance: 8, density: 0.6, conductivity: 0.08, immovable: true, flammableTemp: 250, reactivity: 'fuel', description: 'Woven absorbent textile.' },
  { key: 'insulation', name: 'Insulation', category: 'solids', state: 'solid', color: '#B5AAA3', colorVariance: 10, density: 0.4, conductivity: 0.01, immovable: true, electricConductivity: 0, description: 'Near-zero thermal & electrical conductivity barrier.' },
  { key: 'sponge', name: 'Sponge', category: 'solids', state: 'solid', color: '#C79E12', colorVariance: 12, density: 0.4, conductivity: 0.12, immovable: true, flammableTemp: 280, description: 'Porous solid that wicks and absorbs adjacent liquids.' },
  { key: 'bamboo', name: 'Bamboo', category: 'solids', state: 'solid', color: '#78B824', colorVariance: 12, density: 0.78, conductivity: 0.16, immovable: true, flammableTemp: 280, reactivity: 'organic', description: 'Hollow resilient stalk.' },
  { key: 'steel', name: 'Steel', category: 'solids', state: 'solid', color: '#707B8C', colorVariance: 8, density: 7.85, meltC: 1480, conductivity: 0.78, immovable: true, electricConductivity: 0.9, reactivity: 'metal', description: 'Reinforced iron-carbon alloy; conducts electricity and resists blasts.' },
  { key: 'concrete', name: 'Concrete', category: 'solids', state: 'solid', color: '#838891', colorVariance: 10, density: 2.4, meltC: 1500, conductivity: 0.25, immovable: true, brittle: true, description: 'Hardened structural composite.' },
  { key: 'obsidian', name: 'Obsidian', category: 'solids', state: 'solid', color: '#292238', colorVariance: 10, density: 2.6, meltC: 1350, conductivity: 0.28, immovable: true, brittle: true, description: 'Volcanic glass quenched from magma.' },
  { key: 'dry_ice', name: 'DryIce', symbol: 'CO₂(s)', category: 'solids', state: 'solid', color: '#E3EBF2', colorVariance: 6, density: 1.56, defaultTemp: -85, meltC: -78, boilC: -78, conductivity: 0.35, immovable: true, brittle: true, reactivity: 'cryo', description: 'Solid carbon dioxide that sublimates directly into dense cold CO₂ gas.' },
  { key: 'skin', name: 'Skin', category: 'solids', state: 'solid', color: '#CCA383', colorVariance: 12, density: 1.05, defaultTemp: 36, conductivity: 0.3, immovable: true, reactivity: 'organic', description: 'Organic biological tissue.' },

  // ======================== ENERGY (Image 5) ========================
  { key: 'fire', name: 'Fire', category: 'energy', state: 'energy', color: '#FF7B1A', colorVariance: 24, density: 0.0005, defaultTemp: 650, conductivity: 0.85, glow: 0.95, description: 'Combustion plasma plume that ignites fuels and heats surroundings.' },
  { key: 'plasma', name: 'Plasma', category: 'energy', state: 'energy', color: '#B46BFF', colorVariance: 26, density: 0.0002, defaultTemp: 3200, conductivity: 0.95, electricConductivity: 1.0, glow: 1.0, description: 'Ultra-hot ionized matter capable of melting tungsten.' },
  { key: 'cold_fire', name: 'ColdFire', category: 'energy', state: 'energy', color: '#0095FF', colorVariance: 22, density: 0.0005, defaultTemp: -160, conductivity: 0.85, reactivity: 'cryo', glow: 0.92, description: 'Cryogenic blue flame that extracts heat and freezes liquids on contact.' },
  { key: 'light', name: 'Light', category: 'energy', state: 'energy', color: '#FFF8C4', colorVariance: 10, density: 0.00001, defaultTemp: 25, conductivity: 0.1, glow: 1.0, description: 'Luminous photon stream leaving radiant trails.' },
  { key: 'laser', name: 'Laser', category: 'energy', state: 'energy', color: '#FF1E1E', colorVariance: 10, density: 0.00001, defaultTemp: 1400, conductivity: 0.8, glow: 1.0, description: 'Coherent high-energy thermal beam.' },
  { key: 'radiation', name: 'Radiation', category: 'energy', state: 'energy', color: '#26FF1C', colorVariance: 18, density: 0.0001, defaultTemp: 120, conductivity: 0.4, radioactive: 0.9, glow: 0.95, description: 'Ionizing radiation that mutates cells and triggers nuclear fission.' },
  { key: 'pulse', name: 'Pulse', category: 'energy', state: 'energy', color: '#B8C4DB', colorVariance: 14, density: 0.0002, defaultTemp: 40, conductivity: 0.3, electricConductivity: 1.0, glow: 0.75, description: 'Electromagnetic shock pulse.' },
  { key: 'neutron', name: 'Neutron', category: 'energy', state: 'energy', color: '#9EF2FF', colorVariance: 10, density: 0.0001, defaultTemp: 400, conductivity: 0.5, radioactive: 1.0, glow: 0.95, description: 'High-energy particle triggering fission in Uranium & Plutonium.' },
  { key: 'proton', name: 'Proton', category: 'energy', state: 'energy', color: '#FF9EA8', colorVariance: 10, density: 0.0001, defaultTemp: 450, conductivity: 0.5, electricConductivity: 1.0, glow: 0.9, description: 'Positively charged energetic nucleon.' },
  { key: 'electric', name: 'Electric', category: 'energy', state: 'energy', color: '#FFF08A', colorVariance: 18, density: 0.0001, defaultTemp: 500, conductivity: 0.8, electricConductivity: 1.0, glow: 0.95, description: 'Sustained electrical current spark.' },
  { key: 'lightning', name: 'Lightning', category: 'energy', state: 'energy', color: '#FFF8B8', colorVariance: 18, density: 0.0001, defaultTemp: 2400, conductivity: 0.9, electricConductivity: 1.0, glow: 1.0, description: 'High-voltage discharge arcing through metals, brine, and noble gases.' },
  { key: 'bless', name: 'Bless', category: 'energy', state: 'energy', color: '#8CFFE0', colorVariance: 24, density: 0.0003, defaultTemp: 24, conductivity: 0.3, glow: 0.95, description: 'Purifying aura that cures plague, neutralizes poison, and revives soil into plants.' },
  { key: 'god_ray', name: 'GodRay', category: 'energy', state: 'energy', color: '#FFF2A6', colorVariance: 14, density: 0.0001, defaultTemp: 38, conductivity: 0.2, glow: 1.0, description: 'Warm golden light beam accelerating plant growth.' },
  { key: 'heat_ray', name: 'HeatRay', category: 'energy', state: 'energy', color: '#FF3B14', colorVariance: 14, density: 0.0001, defaultTemp: 1900, conductivity: 0.95, glow: 1.0, description: 'Focused infrared thermal lance.' },
  { key: 'freeze_ray', name: 'FreezeRay', category: 'energy', state: 'energy', color: '#14C8FF', colorVariance: 14, density: 0.0001, defaultTemp: -240, conductivity: 0.95, reactivity: 'cryo', glow: 0.95, description: 'Cryogenic laser beam that flash-freezes matter.' },
  { key: 'explosion', name: 'Explosion', category: 'energy', state: 'energy', color: '#FFB870', colorVariance: 22, density: 0.0002, defaultTemp: 1800, conductivity: 0.9, glow: 1.0, reactivity: 'explosive', description: 'Instantaneous concussive blast wave.' },
  { key: 'cook', name: 'Cook', category: 'energy', state: 'energy', color: '#78482C', colorVariance: 12, density: 0.0003, defaultTemp: 220, conductivity: 0.75, glow: 0.55, description: 'Controlled culinary heat wave (220°C) ideal for baking dough and caramelizing sugar.' },
  { key: 'incinerate', name: 'Incinerate', category: 'energy', state: 'energy', color: '#F536E8', colorVariance: 18, density: 0.0002, defaultTemp: 4200, conductivity: 1.0, glow: 1.0, description: 'Extreme thermal wave vaporizing nearby solids.' },
  { key: 'room_temp', name: 'RoomTemp', category: 'energy', state: 'energy', color: '#A6BF78', colorVariance: 8, density: 0.0003, defaultTemp: 20, conductivity: 0.95, glow: 0.35, description: 'Thermal equalizer returning nearby cells to 20°C.' },
  { key: 'spark', name: 'Spark', category: 'energy', state: 'energy', color: '#FFD147', colorVariance: 20, density: 0.001, defaultTemp: 900, conductivity: 0.7, glow: 0.9, description: 'Fast incandescent ignition ember.' },
  { key: 'ember', name: 'Ember', category: 'energy', state: 'powder', color: '#E84A1E', colorVariance: 20, density: 0.9, defaultTemp: 750, conductivity: 0.65, glow: 0.88, description: 'Smoldering coal grain radiating steady heat.' },

  // ======================== WEAPONS (Image 6) ========================
  { key: 'bomb', name: 'Bomb', category: 'weapons', state: 'powder', color: '#524B42', colorVariance: 8, density: 4.0, conductivity: 0.4, flammableTemp: 150, reactivity: 'explosive', description: 'Impact-sensitive ordnance.' },
  { key: 'tnt', name: 'TNT', category: 'weapons', state: 'solid', color: '#CC2929', colorVariance: 10, density: 1.65, conductivity: 0.2, immovable: true, flammableTemp: 180, reactivity: 'explosive', description: 'High explosive block detonating on flame or shock.' },
  { key: 'c4', name: 'C-4', category: 'weapons', state: 'solid', color: '#C7A97B', colorVariance: 8, density: 1.72, conductivity: 0.22, immovable: true, electricConductivity: 0.6, flammableTemp: 420, reactivity: 'explosive', description: 'Stable plastic explosive triggered reliably by Shock.' },
  { key: 'grenade', name: 'Grenade', category: 'weapons', state: 'powder', color: '#616663', colorVariance: 8, density: 3.6, conductivity: 0.35, flammableTemp: 140, reactivity: 'explosive', description: 'Fragmentation charge scattering hot shrapnel.' },
  { key: 'dynamite', name: 'Dynamite', category: 'weapons', state: 'solid', color: '#D13030', colorVariance: 10, density: 1.5, conductivity: 0.2, immovable: true, flammableTemp: 150, reactivity: 'explosive', description: 'Nitroglycerin stick with rapid chain detonation.' },
  { key: 'gunpowder', name: 'Gunpowder', category: 'weapons', state: 'powder', color: '#696E63', colorVariance: 14, density: 1.7, conductivity: 0.2, flammableTemp: 185, reactivity: 'explosive', description: 'Deflagrating black powder.' },
  { key: 'firework', name: 'Firework', category: 'weapons', state: 'powder', color: '#C75852', colorVariance: 14, density: 1.4, conductivity: 0.25, flammableTemp: 160, reactivity: 'explosive', glow: 0.4, description: 'Launches skyward and bursts into glowing prismatic trails!' },
  { key: 'nuke', name: 'Nuke', category: 'weapons', state: 'powder', color: '#615442', colorVariance: 8, density: 8.5, conductivity: 0.5, flammableTemp: 180, radioactive: 0.9, reactivity: 'explosive', description: 'Fission warhead creating an immense plasma & radiation blast.' },
  { key: 'h_bomb', name: 'HBomb', category: 'weapons', state: 'powder', color: '#5E3D3D', colorVariance: 8, density: 9.0, conductivity: 0.5, flammableTemp: 180, radioactive: 1.0, reactivity: 'explosive', description: 'Thermonuclear fusion charge.' },
  { key: 'dirty_bomb', name: 'DirtyBomb', category: 'weapons', state: 'powder', color: '#4B6342', colorVariance: 10, density: 4.5, conductivity: 0.4, flammableTemp: 160, radioactive: 0.95, reactivity: 'explosive', description: 'Disperses glowing uranium and radiation on detonation.' },
  { key: 'emp_bomb', name: 'EmpBomb', category: 'weapons', state: 'powder', color: '#4D8078', colorVariance: 10, density: 3.5, conductivity: 0.6, electricConductivity: 1.0, flammableTemp: 160, reactivity: 'explosive', description: 'Emits a wide electrical surge across conductors.' },
  { key: 'nitro', name: 'Nitro', category: 'weapons', state: 'liquid', color: '#47CC14', colorVariance: 10, density: 1.6, viscosity: 0.12, conductivity: 0.3, flammableTemp: 90, reactivity: 'explosive', description: 'Shock-sensitive liquid nitroglycerin.' },
  { key: 'greek_fire', name: 'GreekFire', category: 'weapons', state: 'liquid', color: '#7D6645', colorVariance: 14, density: 0.9, viscosity: 0.5, conductivity: 0.3, flammableTemp: 80, reactivity: 'fuel', glow: 0.55, description: 'Water-resistant incendiary gel that burns even on top of water.' },
  { key: 'fireball', name: 'Fireball', category: 'weapons', state: 'energy', color: '#9E4226', colorVariance: 18, density: 0.6, defaultTemp: 1600, conductivity: 0.85, glow: 0.96, reactivity: 'explosive', description: 'Blazing projectile sphere.' },
  { key: 'rocket', name: 'Rocket', category: 'weapons', state: 'powder', color: '#F06A47', colorVariance: 12, density: 2.0, conductivity: 0.4, flammableTemp: 140, reactivity: 'explosive', glow: 0.45, description: 'Self-propelled thruster leaving luminous exhaust.' },
  { key: 'antibomb', name: 'Antibomb', category: 'weapons', state: 'powder', color: '#AEB8C7', colorVariance: 8, density: 3.0, conductivity: 0.4, reactivity: 'explosive', description: 'Implosive charge pulling debris inward.' },
  { key: 'cold_bomb', name: 'ColdBomb', category: 'weapons', state: 'powder', color: '#4C7280', colorVariance: 8, density: 3.0, defaultTemp: -150, conductivity: 0.5, reactivity: 'cryo', description: 'Cryogenic detonation flash-freezing a wide radius.' },
  { key: 'hot_bomb', name: 'HotBomb', category: 'weapons', state: 'powder', color: '#75467A', colorVariance: 10, density: 3.0, defaultTemp: 400, conductivity: 0.5, flammableTemp: 160, reactivity: 'explosive', description: 'Thermal bomb flooding surroundings with superheated plasma.' },
  { key: 'antimatter_bomb', name: 'AntimatterBomb', category: 'weapons', state: 'powder', color: '#6E464D', colorVariance: 12, density: 4.0, conductivity: 0.6, flammableTemp: 120, reactivity: 'explosive', glow: 0.6, description: 'Containment shell releasing volatile antimatter on impact.' },
  { key: 'party_popper', name: 'PartyPopper', category: 'weapons', state: 'powder', color: '#78A6FF', colorVariance: 48, density: 1.0, conductivity: 0.2, flammableTemp: 140, glow: 0.35, description: 'Bursts into celebratory confetti and glitter!' },
  { key: 'flashbang', name: 'Flashbang', category: 'weapons', state: 'powder', color: '#73767D', colorVariance: 8, density: 2.5, conductivity: 0.3, flammableTemp: 140, glow: 0.4, description: 'Emits an intense burst of luminous light particles.' },
  { key: 'smoke_grenade', name: 'SmokeGrenade', category: 'weapons', state: 'powder', color: '#6E7373', colorVariance: 8, density: 2.5, conductivity: 0.3, description: 'Continuously vents thick billowing smoke plumes.' },
  { key: 'landmine', name: 'Landmine', category: 'weapons', state: 'solid', color: '#8A7885', colorVariance: 8, density: 5.0, conductivity: 0.4, immovable: true, reactivity: 'explosive', description: 'Pressure-triggered mine detonating when touched from above.' },
  { key: 'tornado', name: 'Tornado', category: 'weapons', state: 'gas', color: '#B0B8C2', colorVariance: 14, density: 0.001, conductivity: 0.2, description: 'Violent swirling vortex flinging nearby particles skyward.' },
  { key: 'earthquake', name: 'Earthquake', category: 'weapons', state: 'energy', color: '#9C734B', colorVariance: 14, density: 0.001, conductivity: 0.3, description: 'Seismic shockwave fracturing brittle stone and shaking powders.' },
  { key: 'tsunami', name: 'Tsunami', category: 'weapons', state: 'liquid', color: '#4E7AA8', colorVariance: 12, density: 1.05, viscosity: 0.05, conductivity: 0.6, reactivity: 'water', description: 'Surging high-momentum tidal wave.' },
  { key: 'blaster', name: 'Blaster', category: 'weapons', state: 'energy', color: '#FF4E00', colorVariance: 16, density: 0.0005, defaultTemp: 1600, conductivity: 0.85, glow: 1.0, reactivity: 'explosive', description: 'High-velocity thermal energy bolt.' },

  // ======================== GASES (Image 7) ========================
  { key: 'steam', name: 'Steam', symbol: 'H₂O(g)', category: 'gases', state: 'gas', color: '#AED4F5', colorVariance: 10, density: 0.0006, defaultTemp: 120, meltC: 0, boilC: 99, conductivity: 0.32, reactivity: 'water', description: 'Hot water vapor condensing back into droplets when cooled.' },
  { key: 'smoke', name: 'Smoke', category: 'gases', state: 'gas', color: '#4E5259', colorVariance: 14, density: 0.001, defaultTemp: 90, conductivity: 0.16, description: 'Buoyant combustion particulates.' },
  { key: 'co2', name: 'CarbonDioxide', symbol: 'CO₂', category: 'gases', state: 'gas', color: '#454A52', colorVariance: 8, density: 0.00198, meltC: -78, conductivity: 0.18, description: 'Dense gas that sinks and smothers open flames.' },
  { key: 'bubble', name: 'Bubble', category: 'gases', state: 'gas', color: '#B5CCF5', colorVariance: 14, density: 0.0008, conductivity: 0.1, glow: 0.2, description: 'Iridescent floating soap sphere.' },
  { key: 'ammonia', name: 'Ammonia', symbol: 'NH₃', category: 'gases', state: 'gas', color: '#B8B09E', colorVariance: 8, density: 0.00073, boilC: -33, conductivity: 0.24, reactivity: 'base', description: 'Alkaline gas reacting with acid or bleach.' },
  { key: 'propane', name: 'Propane', symbol: 'C₃H₈', category: 'gases', state: 'gas', color: '#CFD4D9', colorVariance: 8, density: 0.0018, conductivity: 0.2, flammableTemp: 170, reactivity: 'fuel', description: 'Heavy flammable hydrocarbon gas.' },
  { key: 'methane', name: 'Methane', symbol: 'CH₄', category: 'gases', state: 'gas', color: '#9DA5AD', colorVariance: 10, density: 0.00066, conductivity: 0.2, flammableTemp: 175, reactivity: 'fuel', description: 'Light natural gas that rises and ignites explosively.' },
  { key: 'acid_gas', name: 'AcidGas', category: 'gases', state: 'gas', color: '#3F8F29', colorVariance: 14, density: 0.0015, conductivity: 0.25, reactivity: 'acid', glow: 0.25, description: 'Corrosive acidic mist dissolving metals overhead.' },
  { key: 'dioxin', name: 'Dioxin', category: 'gases', state: 'gas', color: '#C4C7C4', colorVariance: 10, density: 0.0018, conductivity: 0.16, description: 'Toxic heavy industrial vapor.' },
  { key: 'smog', name: 'Smog', category: 'gases', state: 'gas', color: '#878791', colorVariance: 14, density: 0.0015, conductivity: 0.16, description: 'Dense urban haze.' },
  { key: 'stench', name: 'Stench', category: 'gases', state: 'gas', color: '#6FB06B', colorVariance: 14, density: 0.0012, conductivity: 0.15, description: 'Noxious sulfur-organic vapor.' },
  { key: 'fragrance', name: 'Fragrance', category: 'gases', state: 'gas', color: '#9F80C4', colorVariance: 16, density: 0.0009, conductivity: 0.15, glow: 0.25, description: 'Aromatic mist neutralizing stench.' },
  { key: 'ozone', name: 'Ozone', symbol: 'O₃', category: 'gases', state: 'gas', color: '#7AA8FF', colorVariance: 10, density: 0.0021, conductivity: 0.22, reactivity: 'oxidizer', glow: 0.25, description: 'Energetic trioxygen oxidizer.' },
  { key: 'cloud', name: 'Cloud', category: 'gases', state: 'gas', color: '#D6DFEB', colorVariance: 10, density: 0.0005, conductivity: 0.15, description: 'Soft drifting cumulus vapor.' },
  { key: 'rain_cloud', name: 'RainCloud', category: 'gases', state: 'gas', color: '#6B788A', colorVariance: 10, density: 0.0006, conductivity: 0.2, description: 'Nimbus cloud steadily raining water droplets.' },
  { key: 'snow_cloud', name: 'SnowCloud', category: 'gases', state: 'gas', color: '#9EA8B5', colorVariance: 10, density: 0.0006, defaultTemp: -10, conductivity: 0.2, description: 'Freezing cloud gently precipitating snow.' },
  { key: 'hail_cloud', name: 'HailCloud', category: 'gases', state: 'gas', color: '#8591A1', colorVariance: 10, density: 0.0006, defaultTemp: -18, conductivity: 0.2, description: 'Storm cloud dropping icy hailstones.' },
  { key: 'thunder_cloud', name: 'ThunderCloud', category: 'gases', state: 'gas', color: '#4E5869', colorVariance: 10, density: 0.0006, conductivity: 0.3, electricConductivity: 0.8, description: 'Charged cumulonimbus flashing bolts of lightning.' },
  { key: 'acid_cloud', name: 'AcidCloud', category: 'gases', state: 'gas', color: '#6E8C75', colorVariance: 12, density: 0.0006, conductivity: 0.25, reactivity: 'acid', description: 'Toxic storm precipitating corrosive acid rain.' },
  { key: 'fire_cloud', name: 'FireCloud', category: 'gases', state: 'gas', color: '#6E4C42', colorVariance: 14, density: 0.0005, defaultTemp: 420, conductivity: 0.4, glow: 0.45, description: 'Pyrocumulus cloud raining glowing embers.' },
  { key: 'color_smoke', name: 'ColorSmoke', category: 'gases', state: 'gas', color: '#68B8A8', colorVariance: 45, density: 0.0009, conductivity: 0.16, description: 'Prismatic theatrical smoke plume.' },
  { key: 'spray_paint', name: 'SprayPaint', category: 'gases', state: 'gas', color: '#00E5FF', colorVariance: 48, density: 0.0012, conductivity: 0.15, description: 'Aerosol pigment mist tinting surfaces it touches.' },

  // ======================== FOOD (Image 8) ========================
  { key: 'meat', name: 'Meat', category: 'food', state: 'solid', color: '#B85D4E', colorVariance: 12, density: 1.06, conductivity: 0.3, immovable: true, reactivity: 'organic', description: 'Cooks at 120°C into savory roast.' },
  { key: 'salt', name: 'Salt', symbol: 'NaCl', category: 'food', state: 'powder', color: '#F0F2F5', colorVariance: 6, density: 2.16, meltC: 801, conductivity: 0.25, description: 'Dissolves cleanly in water to form conductive saltwater.' },
  { key: 'sugar', name: 'Sugar', category: 'food', state: 'powder', color: '#F5F2EB', colorVariance: 5, density: 1.59, meltC: 165, conductivity: 0.18, flammableTemp: 340, description: 'Caramelizes into golden caramel above 165°C.' },
  { key: 'flour', name: 'Flour', category: 'food', state: 'powder', color: '#E8DEC3', colorVariance: 8, density: 0.6, conductivity: 0.14, flammableTemp: 230, description: 'Combines with water to form kneadable Dough.' },
  { key: 'egg', name: 'Egg', category: 'food', state: 'liquid', color: '#DBCEB4', colorVariance: 8, density: 1.04, viscosity: 0.35, conductivity: 0.35, description: 'Solidifies when cooked.' },
  { key: 'yolk', name: 'Yolk', category: 'food', state: 'liquid', color: '#F5B82E', colorVariance: 10, density: 1.03, viscosity: 0.45, conductivity: 0.3, description: 'Rich golden egg yolk; emulsifies with oil into Mayo.' },
  { key: 'dough', name: 'Dough', category: 'food', state: 'powder', color: '#B3A189', colorVariance: 8, density: 1.25, conductivity: 0.24, description: 'Bakes into Bread above 140°C.' },
  { key: 'butter', name: 'Butter', category: 'food', state: 'solid', color: '#F5E06E', colorVariance: 6, density: 0.91, meltC: 35, conductivity: 0.18, immovable: true, description: 'Melts cleanly at warm room temperatures.' },
  { key: 'cheese', name: 'Cheese', category: 'food', state: 'solid', color: '#F2B81D', colorVariance: 10, density: 1.12, meltC: 65, conductivity: 0.2, immovable: true, description: 'Melts into gooey fondue when heated.' },
  { key: 'chocolate', name: 'Chocolate', category: 'food', state: 'solid', color: '#4F2816', colorVariance: 8, density: 1.32, meltC: 34, conductivity: 0.18, immovable: true, description: 'Melts smoothly just below body temperature.' },
  { key: 'grape', name: 'Grape', category: 'food', state: 'powder', color: '#A31F9E', colorVariance: 14, density: 1.08, conductivity: 0.35, description: 'Crushes or ferments with yeast into juice.' },
  { key: 'spice', name: 'Spice', category: 'food', state: 'powder', color: '#DB521E', colorVariance: 14, density: 0.85, conductivity: 0.16, description: 'Aromatic crimson seasoning.' },
  { key: 'herb', name: 'Herb', category: 'food', state: 'powder', color: '#3E7A1E', colorVariance: 12, density: 0.55, conductivity: 0.16, reactivity: 'organic', description: 'Dried culinary leaves.' },
  { key: 'lettuce', name: 'Lettuce', category: 'food', state: 'solid', color: '#78C72E', colorVariance: 14, density: 0.7, conductivity: 0.24, immovable: true, reactivity: 'organic', description: 'Crisp leafy greens.' },
  { key: 'pickle', name: 'Pickle', category: 'food', state: 'solid', color: '#8AA624', colorVariance: 12, density: 1.05, conductivity: 0.35, immovable: true, electricConductivity: 0.6, description: 'Brined cucumber; glows when electrified!' },
  { key: 'tomato', name: 'Tomato', category: 'food', state: 'powder', color: '#EB521E', colorVariance: 10, density: 1.02, conductivity: 0.38, description: 'Smashes into red tomato sauce.' },
  { key: 'sauce', name: 'Sauce', category: 'food', state: 'liquid', color: '#B81C14', colorVariance: 10, density: 1.12, viscosity: 0.52, conductivity: 0.4, description: 'Rich simmering tomato sauce.' },
  { key: 'pumpkin', name: 'Pumpkin', category: 'food', state: 'solid', color: '#EB7E24', colorVariance: 12, density: 0.9, conductivity: 0.25, immovable: true, reactivity: 'organic', description: 'Autumn gourd.' },
  { key: 'corn', name: 'Corn', category: 'food', state: 'powder', color: '#E0CF52', colorVariance: 12, density: 1.2, conductivity: 0.2, description: 'Pops explosively when heated above 180°C!' },
  { key: 'potato', name: 'Potato', category: 'food', state: 'solid', color: '#C98956', colorVariance: 10, density: 1.1, conductivity: 0.3, immovable: true, electricConductivity: 0.45, description: 'Starchy tuber; mild natural electrolyte.' },
  { key: 'yeast', name: 'Yeast', category: 'food', state: 'powder', color: '#B8A682', colorVariance: 8, density: 0.9, conductivity: 0.2, reactivity: 'organic', description: 'Ferments sugar water into Alcohol and CO₂.' },
  { key: 'bread', name: 'Bread', category: 'food', state: 'solid', color: '#D1A97A', colorVariance: 10, density: 0.45, conductivity: 0.14, immovable: true, flammableTemp: 260, description: 'Baked loaf; toasts above 180°C.' },
  { key: 'toast', name: 'Toast', category: 'food', state: 'solid', color: '#A66F47', colorVariance: 10, density: 0.42, conductivity: 0.14, immovable: true, flammableTemp: 250, description: 'Golden crisp toasted bread.' },
  { key: 'gingerbread', name: 'Gingerbread', category: 'food', state: 'solid', color: '#B87242', colorVariance: 10, density: 0.75, conductivity: 0.16, immovable: true, description: 'Spiced baked cookie masonry.' },
  { key: 'wheat', name: 'Wheat', category: 'food', state: 'powder', color: '#D69F47', colorVariance: 12, density: 0.78, conductivity: 0.15, flammableTemp: 240, description: 'Golden grain that grinds into Flour.' },
  { key: 'rice', name: 'Rice', category: 'food', state: 'powder', color: '#D9D9B8', colorVariance: 6, density: 1.15, conductivity: 0.18, description: 'Absorbent grain.' },
  { key: 'candy', name: 'Candy', category: 'food', state: 'powder', color: '#E8C5C8', colorVariance: 24, density: 1.45, meltC: 150, conductivity: 0.18, description: 'Sweet crystalline confection.' },
  { key: 'coffee_bean', name: 'CoffeeBean', category: 'food', state: 'powder', color: '#592B19', colorVariance: 10, density: 0.9, conductivity: 0.18, description: 'Roasted aromatic bean.' },
  { key: 'nut', name: 'Nut', category: 'food', state: 'powder', color: '#A37B52', colorVariance: 10, density: 1.05, conductivity: 0.18, description: 'Oil-rich edible kernel.' },
  { key: 'nut_oil', name: 'NutOil', category: 'food', state: 'liquid', color: '#DBD188', colorVariance: 8, density: 0.92, viscosity: 0.28, conductivity: 0.18, flammableTemp: 230, reactivity: 'fuel', description: 'Light culinary oil floating on water.' },
  { key: 'baking_soda', name: 'BakingSoda', symbol: 'NaHCO₃', category: 'food', state: 'powder', color: '#ECEFF4', colorVariance: 5, density: 2.2, conductivity: 0.2, reactivity: 'base', description: 'Sodium bicarbonate; erupts with CO₂ foam when mixed with vinegar or acid.' },
  { key: 'yogurt', name: 'Yogurt', category: 'food', state: 'liquid', color: '#ECEFF0', colorVariance: 5, density: 1.04, viscosity: 0.7, conductivity: 0.35, description: 'Thick cultured dairy.' },
  { key: 'ice_cream', name: 'IceCream', category: 'food', state: 'powder', color: '#EBECEE', colorVariance: 10, density: 0.65, defaultTemp: -12, meltC: 2, conductivity: 0.25, description: 'Frozen sweet cream melting into milk above 2°C.' },
  { key: 'beans', name: 'Beans', category: 'food', state: 'powder', color: '#D95E1E', colorVariance: 12, density: 1.15, conductivity: 0.2, description: 'Hearty legumes.' },

  // ======================== MACHINES (Image 9) ========================
  { key: 'wire', name: 'Wire', category: 'machines', state: 'solid', color: '#5C1A14', colorVariance: 6, density: 8.9, meltC: 1085, conductivity: 0.95, immovable: true, electricConductivity: 1.0, description: 'High-efficiency conductor for Battery and Shock circuits.' },
  { key: 'battery', name: 'Battery', category: 'machines', state: 'solid', color: '#A37033', colorVariance: 8, density: 4.5, conductivity: 0.6, immovable: true, electricConductivity: 1.0, glow: 0.45, description: 'Continuously pulses electric charge into adjacent wires and metals.' },
  { key: 'cloner', name: 'Cloner', category: 'machines', state: 'solid', color: '#D4DB18', colorVariance: 8, density: 5.0, conductivity: 0.4, immovable: true, glow: 0.45, description: 'Replicates the first movable element touching it.' },
  { key: 'sensor', name: 'Sensor', category: 'machines', state: 'solid', color: '#ABB09C', colorVariance: 6, density: 5.0, conductivity: 0.5, immovable: true, electricConductivity: 1.0, description: 'Emits electric pulse when detecting nearby moving particles.' },
  { key: 'heater', name: 'Heater', category: 'machines', state: 'solid', color: '#9C1C1C', colorVariance: 8, density: 6.0, defaultTemp: 550, conductivity: 0.92, immovable: true, glow: 0.65, description: 'Maintains a steady 550°C thermal source.' },
  { key: 'cooler', name: 'Cooler', category: 'machines', state: 'solid', color: '#1A249E', colorVariance: 8, density: 6.0, defaultTemp: -180, conductivity: 0.92, immovable: true, glow: 0.45, description: 'Maintains a -180°C cryogenic sink.' },
  { key: 'burner', name: 'Burner', category: 'machines', state: 'solid', color: '#B59B8C', colorVariance: 8, density: 6.0, defaultTemp: 620, conductivity: 0.85, immovable: true, glow: 0.55, description: 'Continuously emits open flames upward.' },
  { key: 'pipe', name: 'Pipe', category: 'machines', state: 'solid', color: '#58636B', colorVariance: 8, density: 6.5, conductivity: 0.4, immovable: true, description: 'Sturdy industrial conduit wall.' },
  { key: 'filter', name: 'Filter', category: 'machines', state: 'solid', color: '#8A5636', colorVariance: 8, density: 3.0, conductivity: 0.3, immovable: true, description: 'Semi-permeable mesh allowing liquids through while blocking solids.' },
  { key: 'gate', name: 'Gate', category: 'machines', state: 'solid', color: '#7D3B82', colorVariance: 8, density: 5.0, conductivity: 0.5, immovable: true, electricConductivity: 0.9, description: 'Logic gate relay pulsing charge forward.' },
  { key: 'mixer', name: 'Mixer', category: 'machines', state: 'solid', color: '#ABA696', colorVariance: 8, density: 6.0, conductivity: 0.4, immovable: true, description: 'Continuously swirls adjacent liquids and powders.' },
  { key: 'grinder', name: 'Grinder', category: 'machines', state: 'solid', color: '#8A8F99', colorVariance: 10, density: 7.5, conductivity: 0.5, immovable: true, description: 'Pulverizes adjacent rock, wheat, and brittle solids into fine powder.' },
  { key: 'fuse', name: 'Fuse', category: 'machines', state: 'solid', color: '#8A6B4A', colorVariance: 8, density: 1.2, conductivity: 0.3, immovable: true, flammableTemp: 150, reactivity: 'fuel', description: 'Controlled slow-burning ignition cord.' },
  { key: 'e_wall', name: 'E-Wall', category: 'machines', state: 'solid', color: '#616670', colorVariance: 8, density: 6.0, conductivity: 0.5, immovable: true, electricConductivity: 1.0, description: 'Conductive electromagnetic barrier.' },
  { key: 'e_cloner', name: 'E-Cloner', category: 'machines', state: 'solid', color: '#E8E31E', colorVariance: 8, density: 5.0, conductivity: 0.4, immovable: true, electricConductivity: 1.0, glow: 0.45, description: 'Clones adjacent material only when electrified.' },
  { key: 'pusher', name: 'Pusher', category: 'machines', state: 'solid', color: '#99D61E', colorVariance: 8, density: 6.0, conductivity: 0.4, immovable: true, description: 'Propels adjacent particles sideways with kinetic force.' },
  { key: 'portal_in', name: 'PortalIn', category: 'machines', state: 'solid', color: '#FF9400', colorVariance: 12, density: 10.0, conductivity: 0.3, immovable: true, glow: 0.85, description: 'Teleports touching particles directly out of PortalOut!' },
  { key: 'portal_out', name: 'PortalOut', category: 'machines', state: 'solid', color: '#00A6FF', colorVariance: 12, density: 10.0, conductivity: 0.3, immovable: true, glow: 0.85, description: 'Exit aperture for particles entering PortalIn!' },
  { key: 'led', name: 'LED', category: 'machines', state: 'solid', color: '#38B878', colorVariance: 36, density: 3.0, conductivity: 0.5, immovable: true, electricConductivity: 1.0, glow: 0.55, description: 'Chromatic semiconductor diode lighting up when powered.' },
  { key: 'light_bulb', name: 'LightBulb', category: 'machines', state: 'solid', color: '#C2C4B8', colorVariance: 6, density: 2.5, conductivity: 0.4, immovable: true, electricConductivity: 1.0, brittle: true, description: 'Emits bright light when energized by Battery or Wire.' },
  { key: 'pressure_plate', name: 'PressurePlate', category: 'machines', state: 'solid', color: '#999C9E', colorVariance: 6, density: 6.0, conductivity: 0.5, immovable: true, electricConductivity: 1.0, description: 'Triggers an electric pulse when weight rests above it.' },
  { key: 'slow_cloner', name: 'SlowCloner', category: 'machines', state: 'solid', color: '#8F9124', colorVariance: 8, density: 5.0, conductivity: 0.4, immovable: true, description: 'Gently replicates touching material at a measured pace.' },
  { key: 'floating_cloner', name: 'FloatingCloner', category: 'machines', state: 'solid', color: '#B8B56E', colorVariance: 8, density: 1.0, conductivity: 0.4, immovable: true, description: 'Suspended zero-gravity emitter replicating material.' },
  { key: 'fan', name: 'VortexFan', category: 'machines', state: 'solid', color: '#586A80', colorVariance: 8, density: 5.0, conductivity: 0.4, immovable: true, description: 'Generates a laminar updraft propelling gases and mist.' },

  // ======================== SPECIAL (Image 10) ========================
  { key: 'random', name: 'Random', category: 'special', state: 'powder', color: '#B85CFF', colorVariance: 48, density: 1.5, conductivity: 0.3, glow: 0.5, description: 'Spawns a surprise element from across the sandbox!' },
  { key: 'void_drain', name: 'Void', category: 'special', state: 'solid', color: '#24262E', colorVariance: 4, density: 10.0, conductivity: 0.1, immovable: true, description: 'Absorbs and deletes any particle touching its perimeter.' },
  { key: 'sun', name: 'Sun', category: 'special', state: 'solid', color: '#FFF0B8', colorVariance: 16, density: 50.0, defaultTemp: 4800, conductivity: 1.0, immovable: true, glow: 1.0, description: 'Miniature star radiating extreme blackbody heat and light.' },
  { key: 'torch', name: 'Torch', category: 'special', state: 'solid', color: '#C77A3E', colorVariance: 12, density: 2.0, defaultTemp: 480, conductivity: 0.6, immovable: true, glow: 0.72, description: 'Perpetual flame sconce emitting fire and sparks.' },
  { key: 'spout', name: 'Spout', category: 'special', state: 'solid', color: '#6E758A', colorVariance: 6, density: 5.0, conductivity: 0.5, immovable: true, description: 'Continuously emits pressurized water droplets.' },
  { key: 'filler', name: 'Filler', category: 'special', state: 'solid', color: '#A35CE6', colorVariance: 14, density: 5.0, conductivity: 0.3, immovable: true, glow: 0.4, description: 'Expands into adjacent empty cells to seal enclosures.' },
  { key: 'lattice', name: 'Lattice', category: 'special', state: 'solid', color: '#D661C9', colorVariance: 14, density: 4.0, conductivity: 0.4, immovable: true, glow: 0.4, description: 'Self-assembling crystalline matrix.' },
  { key: 'balloon', name: 'Balloon', category: 'special', state: 'gas', color: '#F05959', colorVariance: 36, density: 0.0004, conductivity: 0.1, description: 'Buoyant rising latex sphere.' },
  { key: 'udder', name: 'Udder', category: 'special', state: 'solid', color: '#E8C5DE', colorVariance: 8, density: 2.0, conductivity: 0.3, immovable: true, description: 'Continuously drips fresh milk.' },
  { key: 'antipowder', name: 'Antipowder', category: 'special', state: 'gas', color: '#D9A6B5', colorVariance: 14, density: 0.0004, conductivity: 0.2, description: 'Negative-gravity powder that piles up on the ceiling!' },
  { key: 'antifluid', name: 'Antifluid', category: 'special', state: 'gas', color: '#A6B5D9', colorVariance: 12, density: 0.0005, conductivity: 0.3, glow: 0.25, description: 'Inverted-buoyancy fluid pooling along the upper boundary.' },
  { key: 'art', name: 'Art', category: 'special', state: 'solid', color: '#F5F5F7', colorVariance: 24, density: 3.0, conductivity: 0.1, immovable: true, description: 'Non-reactive static pigment pixels.' },
  { key: 'rainbow', name: 'Rainbow', category: 'special', state: 'powder', color: '#FF6B9D', colorVariance: 55, density: 1.8, conductivity: 0.4, glow: 0.65, description: 'Iridescent shifting chromatic sand leaving vivid trails.' },
  { key: 'static', name: 'Static', category: 'special', state: 'solid', color: '#8A8F99', colorVariance: 40, density: 5.0, conductivity: 0.2, immovable: true, description: 'Shimmering monochrome noise barrier.' },
  { key: 'border', name: 'Border', category: 'special', state: 'solid', color: '#3BC7D6', colorVariance: 14, density: 99, conductivity: 0.1, immovable: true, glow: 0.35, description: 'Luminous containment frame.' },
  { key: 'gray_goo', name: 'GrayGoo', category: 'special', state: 'powder', color: '#9EA3AB', colorVariance: 10, density: 3.2, conductivity: 0.5, description: 'Self-replicating nanobots slowly converting touching matter into GrayGoo.' },
  { key: 'malware', name: 'Malware', category: 'special', state: 'energy', color: '#8C38D6', colorVariance: 22, density: 0.001, conductivity: 0.6, electricConductivity: 1.0, glow: 0.85, description: 'Corrupts electronics and wires with chaotic sparks.' },
  { key: 'virus', name: 'Virus', category: 'special', state: 'powder', color: '#E01CFF', colorVariance: 20, density: 1.0, conductivity: 0.3, glow: 0.72, description: 'Spreads rapidly across touching organic life; neutralized by Vaccine.' },
  { key: 'ice_nine', name: 'IceNine', category: 'special', state: 'solid', color: '#B8ECFF', colorVariance: 10, density: 1.1, defaultTemp: -40, conductivity: 0.7, immovable: true, brittle: true, glow: 0.45, description: 'Seed crystal that instantly freezes any liquid it touches into IceNine!' },
  { key: 'strange_matter', name: 'StrangeMatter', category: 'special', state: 'powder', color: '#A3E826', colorVariance: 22, density: 12.0, conductivity: 0.7, glow: 0.78, description: 'Exotic catalytic quark matter triggering rapid chain transformations.' },
  { key: 'antimatter', name: 'Antimatter', category: 'special', state: 'energy', color: '#C79EC4', colorVariance: 20, density: 0.5, defaultTemp: 100, conductivity: 0.9, glow: 1.0, reactivity: 'explosive', description: 'Annihilates normal matter on contact with an explosive plasma burst.' },
  { key: 'snake', name: 'Snake', category: 'special', state: 'powder', color: '#26C738', colorVariance: 14, density: 1.2, conductivity: 0.25, glow: 0.35, description: 'Wandering neon trail serpent.' },
  { key: 'loopy', name: 'Loopy', category: 'special', state: 'energy', color: '#E8479E', colorVariance: 26, density: 0.001, conductivity: 0.3, glow: 0.85, description: 'Swirling orbital energy mote.' },
  { key: 'warp', name: 'Warp', category: 'special', state: 'solid', color: '#1F1B2E', colorVariance: 12, density: 50, conductivity: 0.2, immovable: true, glow: 0.6, description: 'Spatial distortion node teleporting nearby particles randomly.' },
  { key: 'midas_touch', name: 'MidasTouch', category: 'special', state: 'powder', color: '#FFE066', colorVariance: 16, density: 19.3, conductivity: 0.95, glow: 0.82, description: 'Transmutes any solid or powder it touches into pure Gold!' },
  { key: 'black_hole', name: 'Singularity', category: 'special', state: 'solid', color: '#12081F', colorVariance: 8, density: 999, conductivity: 0.1, immovable: true, glow: 0.65, description: 'Micro-singularity pulling nearby matter inward.' },
  { key: 'superfluid', name: 'Superfluid', symbol: 'He-II', category: 'special', state: 'liquid', color: '#70E4FF', colorVariance: 12, density: 0.145, defaultTemp: -271, boilC: -268, conductivity: 0.99, viscosity: 0.0, reactivity: 'cryo', glow: 0.65, description: 'Zero-viscosity quantum liquid.' },
];

export const ELEMENTS: ElementDef[] = [];
export const ELEMENT_BY_ID: ElementDef[] = [];
export const ELEMENT_BY_KEY: Record<string, ElementDef> = {};
export const ELEMENTS_BY_CATEGORY: Record<CategoryId, ElementDef[]> = {
  land: [],
  liquids: [],
  life: [],
  powders: [],
  solids: [],
  energy: [],
  weapons: [],
  gases: [],
  food: [],
  machines: [],
  special: [],
  periodic: [],
};

const EMPTY_PLACEHOLDER: ElementDef = {
  id: 0,
  key: 'empty',
  name: 'Empty',
  category: 'special',
  state: 'gas',
  color: '#08090C',
  rgb: [8, 9, 12],
  colorVariance: 0,
  density: 0,
  defaultTemp: 20,
  conductivity: 0.05,
  description: 'Vacuum / Ambient Air',
};
ELEMENT_BY_ID[0] = EMPTY_PLACEHOLDER;
ELEMENT_BY_KEY.empty = EMPTY_PLACEHOLDER;

let nextId = 1;

for (const raw of SANDBOX_RAW) {
  const def: ElementDef = {
    id: nextId++,
    key: raw.key,
    name: raw.name,
    symbol: raw.symbol,
    category: raw.category,
    state: raw.state,
    color: raw.color,
    rgb: hexToRgb(raw.color),
    colorVariance: raw.colorVariance ?? 10,
    density: raw.density,
    defaultTemp: raw.defaultTemp ?? 20,
    meltC: raw.meltC,
    boilC: raw.boilC,
    conductivity: raw.conductivity ?? 0.3,
    viscosity: raw.viscosity,
    brittle: raw.brittle,
    immovable: raw.immovable,
    electricConductivity: raw.electricConductivity,
    flammableTemp: raw.flammableTemp,
    radioactive: raw.radioactive,
    reactivity: raw.reactivity,
    glow: raw.glow,
    description: raw.description,
  };
  ELEMENTS.push(def);
  ELEMENT_BY_ID[def.id] = def;
  ELEMENT_BY_KEY[def.key] = def;
  ELEMENTS_BY_CATEGORY[def.category].push(def);
}

// Register all 118 Periodic Table elements with authentic physical & chemical behavior
export const PERIODIC_ELEMENTS: ElementDef[] = [];

for (const p of PERIODIC_ELEMENTS_RAW) {
  const isMetal =
    p.cat === 'alkali-metal' ||
    p.cat === 'alkaline-earth' ||
    p.cat === 'transition-metal' ||
    p.cat === 'post-transition' ||
    p.cat === 'lanthanide' ||
    p.cat === 'actinide';

  const def: ElementDef = {
    id: nextId++,
    key: `el_${p.sym.toLowerCase()}`,
    name: p.name,
    symbol: p.sym,
    atomicNumber: p.z,
    atomicMass: p.mass,
    group: p.group,
    period: p.period,
    periodicCategory: p.cat,
    category: 'periodic',
    state: p.state,
    color: p.color,
    rgb: hexToRgb(p.color),
    colorVariance: p.state === 'liquid' ? 8 : p.state === 'gas' ? 10 : 12,
    density: p.density,
    defaultTemp: 20,
    meltC: p.meltC,
    boilC: p.boilC,
    conductivity: p.cond,
    viscosity: p.state === 'liquid' ? (p.sym === 'Hg' ? 0.16 : 0.12) : undefined,
    brittle: p.cat === 'metalloid' || p.state === 'powder',
    immovable: p.state === 'solid' && p.cat !== 'alkali-metal',
    electricConductivity: isMetal ? Math.min(1, p.cond + 0.12) : p.cat === 'metalloid' ? 0.35 : 0.05,
    flammableTemp: p.sym === 'H' ? 180 : p.sym === 'P' ? 60 : p.sym === 'S' ? 230 : p.sym === 'Mg' ? 470 : undefined,
    radioactive: p.radioactive,
    reactivity: p.reactivity,
    glow: p.glow,
    description: `${p.name} (${p.sym}, Z=${p.z}) · ${p.mass} u · Melt ${p.meltC}°C · Boil ${p.boilC}°C · ${p.density} g/cm³`,
  };
  ELEMENTS.push(def);
  PERIODIC_ELEMENTS.push(def);
  ELEMENT_BY_ID[def.id] = def;
  ELEMENT_BY_KEY[def.key] = def;
  ELEMENTS_BY_CATEGORY.periodic.push(def);
}

// Cross-reference Periodic elements that appear in the uploaded Sandboxels category tabs!
const crossRefs: Array<[CategoryId, string[]]> = [
  ['liquids', ['el_hg', 'el_br']],
  ['powders', ['el_na', 'el_ca', 'el_k', 'el_mg', 'el_s', 'el_u']],
  ['solids', ['el_fe', 'el_cu', 'el_au', 'el_zn', 'el_ag', 'el_sn', 'el_pb', 'el_ni', 'el_al', 'el_w', 'el_ga']],
  ['gases', ['el_h', 'el_o', 'el_n', 'el_he', 'el_cl', 'el_ne', 'el_ar', 'el_xe']],
];

for (const [cat, keys] of crossRefs) {
  for (const k of keys) {
    const el = ELEMENT_BY_KEY[k];
    if (el && !ELEMENTS_BY_CATEGORY[cat].some((existing) => existing.id === el.id)) {
      ELEMENTS_BY_CATEGORY[cat].push(el);
    }
  }
}

export function getElementId(key: string): number {
  return ELEMENT_BY_KEY[key]?.id ?? 0;
}

export interface ExperimentPreset {
  id: string;
  name: string;
  subtitle: string;
}

export const EXPERIMENT_PRESETS: ExperimentPreset[] = [
  { id: 'fluid_stratification', name: 'Density Column', subtitle: 'Oil, Water, SaltWater & Mercury layering' },
  { id: 'alkali_reaction', name: 'Alkali Water Lab', subtitle: 'Sodium & Potassium exothermic basin' },
  { id: 'orbital_gravity', name: 'Orbital Well', subtitle: 'Dual gravity wells + glowing liquid trails' },
  { id: 'thermal_crucible', name: 'Thermal Crucible', subtitle: 'Magma, Ice, Steel & Wax valve chamber' },
  { id: 'nuclear_fission', name: 'Fission Core', subtitle: 'Uranium-238 & Neutron cascade' },
  { id: 'acid_base_lab', name: 'Acid-Base & Rust Lab', subtitle: 'Neutralization, Iron oxidation & Midas crystal' },
  { id: 'living_terrarium', name: 'Living Ecosystem', subtitle: 'Soaring birds, bees, fish, frogs & growing flora' },
];
