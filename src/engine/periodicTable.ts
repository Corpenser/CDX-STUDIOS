import { MatterState, PeriodicCategory } from './types';

export interface PeriodicRawEntry {
  z: number;
  sym: string;
  name: string;
  mass: number;
  group: number;
  period: number;
  cat: PeriodicCategory;
  state: MatterState;
  meltC: number;
  boilC: number;
  density: number;
  color: string;
  cond: number;
  radioactive?: number;
  reactivity?: 'alkali' | 'alkaline' | 'acid' | 'base' | 'oxidizer' | 'fuel' | 'explosive' | 'noble' | 'cryo' | 'water' | 'metal' | 'organic';
  glow?: number;
}

// Complete, scientifically curated 118-element Periodic Table (Z = 1..118)
export const PERIODIC_ELEMENTS_RAW: PeriodicRawEntry[] = [
  { z: 1, sym: 'H', name: 'Hydrogen', mass: 1.008, group: 1, period: 1, cat: 'reactive-nonmetal', state: 'gas', meltC: -259.2, boilC: -252.9, density: 0.00009, color: '#9BD6FF', cond: 0.45, reactivity: 'fuel' },
  { z: 2, sym: 'He', name: 'Helium', mass: 4.0026, group: 18, period: 1, cat: 'noble-gas', state: 'gas', meltC: -272.2, boilC: -268.9, density: 0.00018, color: '#E8D5FF', cond: 0.35, reactivity: 'noble' },

  { z: 3, sym: 'Li', name: 'Lithium', mass: 6.94, group: 1, period: 2, cat: 'alkali-metal', state: 'solid', meltC: 180.5, boilC: 1342, density: 0.534, color: '#C9CDD6', cond: 0.72, reactivity: 'alkali' },
  { z: 4, sym: 'Be', name: 'Beryllium', mass: 9.0122, group: 2, period: 2, cat: 'alkaline-earth', state: 'solid', meltC: 1287, boilC: 2470, density: 1.85, color: '#9BA8A5', cond: 0.78, reactivity: 'metal' },
  { z: 5, sym: 'B', name: 'Boron', mass: 10.81, group: 13, period: 2, cat: 'metalloid', state: 'powder', meltC: 2076, boilC: 3927, density: 2.34, color: '#615B58', cond: 0.32, reactivity: 'metal' },
  { z: 6, sym: 'C', name: 'Carbon', mass: 12.011, group: 14, period: 2, cat: 'reactive-nonmetal', state: 'powder', meltC: 3550, boilC: 4027, density: 2.26, color: '#2F3238', cond: 0.55, reactivity: 'fuel' },
  { z: 7, sym: 'N', name: 'Nitrogen', mass: 14.007, group: 15, period: 2, cat: 'reactive-nonmetal', state: 'gas', meltC: -210, boilC: -195.8, density: 0.00125, color: '#8DB8E8', cond: 0.18 },
  { z: 8, sym: 'O', name: 'Oxygen', mass: 15.999, group: 16, period: 2, cat: 'reactive-nonmetal', state: 'gas', meltC: -218.8, boilC: -183, density: 0.00143, color: '#78C7FF', cond: 0.2, reactivity: 'oxidizer' },
  { z: 9, sym: 'F', name: 'Fluorine', mass: 18.998, group: 17, period: 2, cat: 'halogen', state: 'gas', meltC: -219.7, boilC: -188.1, density: 0.0017, color: '#D8F279', cond: 0.22, reactivity: 'oxidizer' },
  { z: 10, sym: 'Ne', name: 'Neon', mass: 20.18, group: 18, period: 2, cat: 'noble-gas', state: 'gas', meltC: -248.6, boilC: -246.1, density: 0.0009, color: '#FF7C5C', cond: 0.25, reactivity: 'noble', glow: 0.4 },

  { z: 11, sym: 'Na', name: 'Sodium', mass: 22.99, group: 1, period: 3, cat: 'alkali-metal', state: 'solid', meltC: 97.8, boilC: 883, density: 0.968, color: '#D6DBE2', cond: 0.82, reactivity: 'alkali' },
  { z: 12, sym: 'Mg', name: 'Magnesium', mass: 24.305, group: 2, period: 3, cat: 'alkaline-earth', state: 'solid', meltC: 650, boilC: 1091, density: 1.738, color: '#CBD3DB', cond: 0.8, reactivity: 'alkaline' },
  { z: 13, sym: 'Al', name: 'Aluminum', mass: 26.982, group: 13, period: 3, cat: 'post-transition', state: 'solid', meltC: 660.3, boilC: 2470, density: 2.7, color: '#BFC6CE', cond: 0.88, reactivity: 'metal' },
  { z: 14, sym: 'Si', name: 'Silicon', mass: 28.085, group: 14, period: 3, cat: 'metalloid', state: 'solid', meltC: 1414, boilC: 3265, density: 2.33, color: '#7D8794', cond: 0.65, reactivity: 'metal' },
  { z: 15, sym: 'P', name: 'Phosphorus', mass: 30.974, group: 15, period: 3, cat: 'reactive-nonmetal', state: 'powder', meltC: 44.2, boilC: 280.5, density: 1.82, color: '#D66447', cond: 0.25, reactivity: 'fuel' },
  { z: 16, sym: 'S', name: 'Sulfur', mass: 32.06, group: 16, period: 3, cat: 'reactive-nonmetal', state: 'powder', meltC: 115.2, boilC: 444.6, density: 2.07, color: '#E8D24C', cond: 0.16, reactivity: 'fuel' },
  { z: 17, sym: 'Cl', name: 'Chlorine', mass: 35.45, group: 17, period: 3, cat: 'halogen', state: 'gas', meltC: -101.5, boilC: -34.04, density: 0.0032, color: '#B9E36B', cond: 0.18, reactivity: 'oxidizer' },
  { z: 18, sym: 'Ar', name: 'Argon', mass: 39.948, group: 18, period: 3, cat: 'noble-gas', state: 'gas', meltC: -189.4, boilC: -185.8, density: 0.00178, color: '#A59EFF', cond: 0.2, reactivity: 'noble' },

  { z: 19, sym: 'K', name: 'Potassium', mass: 39.098, group: 1, period: 4, cat: 'alkali-metal', state: 'solid', meltC: 63.5, boilC: 759, density: 0.862, color: '#C5C8D4', cond: 0.78, reactivity: 'alkali' },
  { z: 20, sym: 'Ca', name: 'Calcium', mass: 40.078, group: 2, period: 4, cat: 'alkaline-earth', state: 'solid', meltC: 842, boilC: 1484, density: 1.55, color: '#B7BDB9', cond: 0.74, reactivity: 'alkaline' },
  { z: 21, sym: 'Sc', name: 'Scandium', mass: 44.956, group: 3, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1541, boilC: 2836, density: 2.985, color: '#B5BCC4', cond: 0.52, reactivity: 'metal' },
  { z: 22, sym: 'Ti', name: 'Titanium', mass: 47.867, group: 4, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1668, boilC: 3287, density: 4.506, color: '#9DA5B0', cond: 0.56, reactivity: 'metal' },
  { z: 23, sym: 'V', name: 'Vanadium', mass: 50.942, group: 5, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1910, boilC: 3407, density: 6.11, color: '#8F96A2', cond: 0.58, reactivity: 'metal' },
  { z: 24, sym: 'Cr', name: 'Chromium', mass: 51.996, group: 6, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1907, boilC: 2671, density: 7.19, color: '#C4CCD6', cond: 0.76, reactivity: 'metal' },
  { z: 25, sym: 'Mn', name: 'Manganese', mass: 54.938, group: 7, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1246, boilC: 2061, density: 7.21, color: '#9C969E', cond: 0.45, reactivity: 'metal' },
  { z: 26, sym: 'Fe', name: 'Iron', mass: 55.845, group: 8, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1538, boilC: 2862, density: 7.874, color: '#7D848D', cond: 0.72, reactivity: 'metal' },
  { z: 27, sym: 'Co', name: 'Cobalt', mass: 58.933, group: 9, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1495, boilC: 2927, density: 8.9, color: '#6F84A8', cond: 0.74, reactivity: 'metal' },
  { z: 28, sym: 'Ni', name: 'Nickel', mass: 58.693, group: 10, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1455, boilC: 2913, density: 8.908, color: '#A9B0A6', cond: 0.75, reactivity: 'metal' },
  { z: 29, sym: 'Cu', name: 'Copper', mass: 63.546, group: 11, period: 4, cat: 'transition-metal', state: 'solid', meltC: 1085, boilC: 2562, density: 8.96, color: '#D47B52', cond: 0.96, reactivity: 'metal' },
  { z: 30, sym: 'Zn', name: 'Zinc', mass: 65.38, group: 12, period: 4, cat: 'transition-metal', state: 'solid', meltC: 419.5, boilC: 907, density: 7.14, color: '#97A5B5', cond: 0.78, reactivity: 'metal' },
  { z: 31, sym: 'Ga', name: 'Gallium', mass: 69.723, group: 13, period: 4, cat: 'post-transition', state: 'solid', meltC: 29.76, boilC: 2400, density: 5.91, color: '#A9B7C7', cond: 0.62, reactivity: 'metal' },
  { z: 32, sym: 'Ge', name: 'Germanium', mass: 72.63, group: 14, period: 4, cat: 'metalloid', state: 'solid', meltC: 938.3, boilC: 2833, density: 5.323, color: '#868F91', cond: 0.6, reactivity: 'metal' },
  { z: 33, sym: 'As', name: 'Arsenic', mass: 74.922, group: 15, period: 4, cat: 'metalloid', state: 'powder', meltC: 817, boilC: 614, density: 5.727, color: '#777985', cond: 0.5 },
  { z: 34, sym: 'Se', name: 'Selenium', mass: 78.971, group: 16, period: 4, cat: 'reactive-nonmetal', state: 'powder', meltC: 221, boilC: 685, density: 4.81, color: '#87575F', cond: 0.3 },
  { z: 35, sym: 'Br', name: 'Bromine', mass: 79.904, group: 17, period: 4, cat: 'halogen', state: 'liquid', meltC: -7.2, boilC: 58.8, density: 3.103, color: '#9E3824', cond: 0.22, reactivity: 'oxidizer' },
  { z: 36, sym: 'Kr', name: 'Krypton', mass: 83.798, group: 18, period: 4, cat: 'noble-gas', state: 'gas', meltC: -157.4, boilC: -153.2, density: 0.00375, color: '#B0E0F2', cond: 0.16, reactivity: 'noble' },

  { z: 37, sym: 'Rb', name: 'Rubidium', mass: 85.468, group: 1, period: 5, cat: 'alkali-metal', state: 'solid', meltC: 39.3, boilC: 688, density: 1.532, color: '#B8BDC9', cond: 0.68, reactivity: 'alkali' },
  { z: 38, sym: 'Sr', name: 'Strontium', mass: 87.62, group: 2, period: 5, cat: 'alkaline-earth', state: 'solid', meltC: 777, boilC: 1382, density: 2.64, color: '#C5C2B4', cond: 0.62, reactivity: 'alkaline' },
  { z: 39, sym: 'Y', name: 'Yttrium', mass: 88.906, group: 3, period: 5, cat: 'transition-metal', state: 'solid', meltC: 1526, boilC: 3336, density: 4.472, color: '#A5B2B8', cond: 0.52, reactivity: 'metal' },
  { z: 40, sym: 'Zr', name: 'Zirconium', mass: 91.224, group: 4, period: 5, cat: 'transition-metal', state: 'solid', meltC: 1855, boilC: 4409, density: 6.52, color: '#9CA6AD', cond: 0.56, reactivity: 'metal' },
  { z: 41, sym: 'Nb', name: 'Niobium', mass: 92.906, group: 5, period: 5, cat: 'transition-metal', state: 'solid', meltC: 2477, boilC: 4744, density: 8.57, color: '#8F9AA8', cond: 0.64, reactivity: 'metal' },
  { z: 42, sym: 'Mo', name: 'Molybdenum', mass: 95.95, group: 6, period: 5, cat: 'transition-metal', state: 'solid', meltC: 2623, boilC: 4639, density: 10.28, color: '#87939F', cond: 0.82, reactivity: 'metal' },
  { z: 43, sym: 'Tc', name: 'Technetium', mass: 98, group: 7, period: 5, cat: 'transition-metal', state: 'solid', meltC: 2157, boilC: 4265, density: 11, color: '#849FA0', cond: 0.62, radioactive: 0.35, reactivity: 'metal' },
  { z: 44, sym: 'Ru', name: 'Ruthenium', mass: 101.07, group: 8, period: 5, cat: 'transition-metal', state: 'solid', meltC: 2334, boilC: 4150, density: 12.45, color: '#99A0A6', cond: 0.78, reactivity: 'metal' },
  { z: 45, sym: 'Rh', name: 'Rhodium', mass: 102.91, group: 9, period: 5, cat: 'transition-metal', state: 'solid', meltC: 1964, boilC: 3695, density: 12.41, color: '#CFD6DC', cond: 0.84, reactivity: 'metal' },
  { z: 46, sym: 'Pd', name: 'Palladium', mass: 106.42, group: 10, period: 5, cat: 'transition-metal', state: 'solid', meltC: 1555, boilC: 2963, density: 12.02, color: '#BFC5CC', cond: 0.76, reactivity: 'metal' },
  { z: 47, sym: 'Ag', name: 'Silver', mass: 107.87, group: 11, period: 5, cat: 'transition-metal', state: 'solid', meltC: 961.8, boilC: 2162, density: 10.49, color: '#DFE4EA', cond: 0.98, reactivity: 'metal' },
  { z: 48, sym: 'Cd', name: 'Cadmium', mass: 112.41, group: 12, period: 5, cat: 'transition-metal', state: 'solid', meltC: 321.1, boilC: 767, density: 8.65, color: '#9DA7B4', cond: 0.72, reactivity: 'metal' },
  { z: 49, sym: 'In', name: 'Indium', mass: 114.82, group: 13, period: 5, cat: 'post-transition', state: 'solid', meltC: 156.6, boilC: 2072, density: 7.31, color: '#ABB4BE', cond: 0.7, reactivity: 'metal' },
  { z: 50, sym: 'Sn', name: 'Tin', mass: 118.71, group: 14, period: 5, cat: 'post-transition', state: 'solid', meltC: 231.9, boilC: 2602, density: 7.265, color: '#B8C0C5', cond: 0.68, reactivity: 'metal' },
  { z: 51, sym: 'Sb', name: 'Antimony', mass: 121.76, group: 15, period: 5, cat: 'metalloid', state: 'solid', meltC: 630.6, boilC: 1587, density: 6.697, color: '#939BA6', cond: 0.48, reactivity: 'metal' },
  { z: 52, sym: 'Te', name: 'Tellurium', mass: 127.6, group: 16, period: 5, cat: 'metalloid', state: 'solid', meltC: 449.5, boilC: 988, density: 6.24, color: '#8A8996', cond: 0.35 },
  { z: 53, sym: 'I', name: 'Iodine', mass: 126.9, group: 17, period: 5, cat: 'halogen', state: 'powder', meltC: 113.7, boilC: 184.3, density: 4.933, color: '#5E3C73', cond: 0.18, reactivity: 'oxidizer' },
  { z: 54, sym: 'Xe', name: 'Xenon', mass: 131.29, group: 18, period: 5, cat: 'noble-gas', state: 'gas', meltC: -111.8, boilC: -108.1, density: 0.00589, color: '#89C5FF', cond: 0.14, reactivity: 'noble', glow: 0.35 },

  { z: 55, sym: 'Cs', name: 'Cesium', mass: 132.91, group: 1, period: 6, cat: 'alkali-metal', state: 'solid', meltC: 28.5, boilC: 671, density: 1.93, color: '#D9C896', cond: 0.62, reactivity: 'alkali' },
  { z: 56, sym: 'Ba', name: 'Barium', mass: 137.33, group: 2, period: 6, cat: 'alkaline-earth', state: 'solid', meltC: 727, boilC: 1897, density: 3.51, color: '#AEB3AC', cond: 0.54, reactivity: 'alkaline' },
  // Lanthanides (57-71)
  { z: 57, sym: 'La', name: 'Lanthanum', mass: 138.91, group: 3, period: 6, cat: 'lanthanide', state: 'solid', meltC: 920, boilC: 3464, density: 6.162, color: '#A9B2B8', cond: 0.45, reactivity: 'metal' },
  { z: 58, sym: 'Ce', name: 'Cerium', mass: 140.12, group: 4, period: 9, cat: 'lanthanide', state: 'solid', meltC: 795, boilC: 3443, density: 6.77, color: '#B4B5AE', cond: 0.42, reactivity: 'metal' },
  { z: 59, sym: 'Pr', name: 'Praseodymium', mass: 140.91, group: 5, period: 9, cat: 'lanthanide', state: 'solid', meltC: 935, boilC: 3520, density: 6.77, color: '#9DB8A5', cond: 0.42, reactivity: 'metal' },
  { z: 60, sym: 'Nd', name: 'Neodymium', mass: 144.24, group: 6, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1024, boilC: 3074, density: 7.01, color: '#A3A8BC', cond: 0.45, reactivity: 'metal' },
  { z: 61, sym: 'Pm', name: 'Promethium', mass: 145, group: 7, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1042, boilC: 3000, density: 7.26, color: '#7DC2A5', cond: 0.44, radioactive: 0.45, glow: 0.25, reactivity: 'metal' },
  { z: 62, sym: 'Sm', name: 'Samarium', mass: 150.36, group: 8, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1072, boilC: 1900, density: 7.52, color: '#AEB0A8', cond: 0.42, reactivity: 'metal' },
  { z: 63, sym: 'Eu', name: 'Europium', mass: 151.96, group: 9, period: 9, cat: 'lanthanide', state: 'solid', meltC: 826, boilC: 1529, density: 5.244, color: '#B9B5AB', cond: 0.42, reactivity: 'alkaline' },
  { z: 64, sym: 'Gd', name: 'Gadolinium', mass: 157.25, group: 10, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1312, boilC: 3273, density: 7.9, color: '#B2B9BE', cond: 0.44, reactivity: 'metal' },
  { z: 65, sym: 'Tb', name: 'Terbium', mass: 158.93, group: 11, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1356, boilC: 3230, density: 8.23, color: '#A8B1B3', cond: 0.44, reactivity: 'metal' },
  { z: 66, sym: 'Dy', name: 'Dysprosium', mass: 162.5, group: 12, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1407, boilC: 2567, density: 8.54, color: '#A3ACB3', cond: 0.44, reactivity: 'metal' },
  { z: 67, sym: 'Ho', name: 'Holmium', mass: 164.93, group: 13, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1461, boilC: 2720, density: 8.79, color: '#ABB2B5', cond: 0.45, reactivity: 'metal' },
  { z: 68, sym: 'Er', name: 'Erbium', mass: 167.26, group: 14, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1529, boilC: 2868, density: 9.066, color: '#B8AAB2', cond: 0.45, reactivity: 'metal' },
  { z: 69, sym: 'Tm', name: 'Thulium', mass: 168.93, group: 15, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1545, boilC: 1950, density: 9.32, color: '#A5B3B5', cond: 0.45, reactivity: 'metal' },
  { z: 70, sym: 'Yb', name: 'Ytterbium', mass: 173.05, group: 16, period: 9, cat: 'lanthanide', state: 'solid', meltC: 824, boilC: 1196, density: 6.9, color: '#B4B7B0', cond: 0.5, reactivity: 'metal' },
  { z: 71, sym: 'Lu', name: 'Lutetium', mass: 174.97, group: 17, period: 9, cat: 'lanthanide', state: 'solid', meltC: 1652, boilC: 3402, density: 9.841, color: '#AEB6BE', cond: 0.48, reactivity: 'metal' },

  { z: 72, sym: 'Hf', name: 'Hafnium', mass: 178.49, group: 4, period: 6, cat: 'transition-metal', state: 'solid', meltC: 2233, boilC: 4603, density: 13.31, color: '#8F9AA6', cond: 0.56, reactivity: 'metal' },
  { z: 73, sym: 'Ta', name: 'Tantalum', mass: 180.95, group: 5, period: 6, cat: 'transition-metal', state: 'solid', meltC: 3017, boilC: 5458, density: 16.69, color: '#7D8999', cond: 0.68, reactivity: 'metal' },
  { z: 74, sym: 'W', name: 'Tungsten', mass: 183.84, group: 6, period: 6, cat: 'transition-metal', state: 'solid', meltC: 3422, boilC: 5555, density: 19.25, color: '#6E7782', cond: 0.85, reactivity: 'metal' },
  { z: 75, sym: 'Re', name: 'Rhenium', mass: 186.21, group: 7, period: 6, cat: 'transition-metal', state: 'solid', meltC: 3186, boilC: 5596, density: 21.02, color: '#8E97A0', cond: 0.66, reactivity: 'metal' },
  { z: 76, sym: 'Os', name: 'Osmium', mass: 190.23, group: 8, period: 6, cat: 'transition-metal', state: 'solid', meltC: 3033, boilC: 5012, density: 22.59, color: '#6E7F94', cond: 0.74, reactivity: 'metal' },
  { z: 77, sym: 'Ir', name: 'Iridium', mass: 192.22, group: 9, period: 6, cat: 'transition-metal', state: 'solid', meltC: 2446, boilC: 4428, density: 22.56, color: '#BCC4CC', cond: 0.82, reactivity: 'metal' },
  { z: 78, sym: 'Pt', name: 'Platinum', mass: 195.08, group: 10, period: 6, cat: 'transition-metal', state: 'solid', meltC: 1768, boilC: 3825, density: 21.45, color: '#CFD4DA', cond: 0.78, reactivity: 'metal' },
  { z: 79, sym: 'Au', name: 'Gold', mass: 196.97, group: 11, period: 6, cat: 'transition-metal', state: 'solid', meltC: 1064, boilC: 2970, density: 19.3, color: '#F2C14E', cond: 0.95, reactivity: 'metal' },
  { z: 80, sym: 'Hg', name: 'Mercury', mass: 200.59, group: 12, period: 6, cat: 'transition-metal', state: 'liquid', meltC: -38.8, boilC: 356.7, density: 13.534, color: '#C2CBD4', cond: 0.62, reactivity: 'metal' },
  { z: 81, sym: 'Tl', name: 'Thallium', mass: 204.38, group: 13, period: 6, cat: 'post-transition', state: 'solid', meltC: 304, boilC: 1473, density: 11.85, color: '#8A939C', cond: 0.62, reactivity: 'metal' },
  { z: 82, sym: 'Pb', name: 'Lead', mass: 207.2, group: 14, period: 6, cat: 'post-transition', state: 'solid', meltC: 327.5, boilC: 1749, density: 11.34, color: '#69727D', cond: 0.58, reactivity: 'metal' },
  { z: 83, sym: 'Bi', name: 'Bismuth', mass: 208.98, group: 15, period: 6, cat: 'post-transition', state: 'solid', meltC: 271.4, boilC: 1564, density: 9.78, color: '#B49EC2', cond: 0.42, reactivity: 'metal' },
  { z: 84, sym: 'Po', name: 'Polonium', mass: 209, group: 16, period: 6, cat: 'post-transition', state: 'solid', meltC: 254, boilC: 962, density: 9.196, color: '#8C9B8A', cond: 0.48, radioactive: 0.72, glow: 0.35, reactivity: 'metal' },
  { z: 85, sym: 'At', name: 'Astatine', mass: 210, group: 17, period: 6, cat: 'halogen', state: 'powder', meltC: 302, boilC: 337, density: 7, color: '#584863', cond: 0.25, radioactive: 0.78, reactivity: 'oxidizer' },
  { z: 86, sym: 'Rn', name: 'Radon', mass: 222, group: 18, period: 6, cat: 'noble-gas', state: 'gas', meltC: -71, boilC: -61.7, density: 0.00973, color: '#99B8CC', cond: 0.14, radioactive: 0.65, reactivity: 'noble' },

  { z: 87, sym: 'Fr', name: 'Francium', mass: 223, group: 1, period: 7, cat: 'alkali-metal', state: 'solid', meltC: 27, boilC: 677, density: 1.87, color: '#B5B0A4', cond: 0.5, radioactive: 0.9, glow: 0.4, reactivity: 'alkali' },
  { z: 88, sym: 'Ra', name: 'Radium', mass: 226, group: 2, period: 7, cat: 'alkaline-earth', state: 'solid', meltC: 700, boilC: 1737, density: 5.5, color: '#9BE3A8', cond: 0.54, radioactive: 0.7, glow: 0.55, reactivity: 'alkaline' },
  // Actinides (89-103)
  { z: 89, sym: 'Ac', name: 'Actinium', mass: 227, group: 3, period: 7, cat: 'actinide', state: 'solid', meltC: 1050, boilC: 3198, density: 10.07, color: '#88C8E8', cond: 0.45, radioactive: 0.75, glow: 0.45, reactivity: 'metal' },
  { z: 90, sym: 'Th', name: 'Thorium', mass: 232.04, group: 4, period: 10, cat: 'actinide', state: 'solid', meltC: 1750, boilC: 4788, density: 11.72, color: '#8D999E', cond: 0.6, radioactive: 0.4, reactivity: 'metal' },
  { z: 91, sym: 'Pa', name: 'Protactinium', mass: 231.04, group: 5, period: 10, cat: 'actinide', state: 'solid', meltC: 1568, boilC: 4027, density: 15.37, color: '#95A2A8', cond: 0.56, radioactive: 0.6, reactivity: 'metal' },
  { z: 92, sym: 'U', name: 'Uranium', mass: 238.03, group: 6, period: 10, cat: 'actinide', state: 'solid', meltC: 1132, boilC: 4131, density: 19.1, color: '#5DA668', cond: 0.58, radioactive: 0.75, glow: 0.45, reactivity: 'metal' },
  { z: 93, sym: 'Np', name: 'Neptunium', mass: 237, group: 7, period: 10, cat: 'actinide', state: 'solid', meltC: 644, boilC: 3902, density: 20.45, color: '#789A8C', cond: 0.52, radioactive: 0.8, glow: 0.4, reactivity: 'metal' },
  { z: 94, sym: 'Pu', name: 'Plutonium', mass: 244, group: 8, period: 10, cat: 'actinide', state: 'solid', meltC: 639.4, boilC: 3228, density: 19.816, color: '#61B585', cond: 0.52, radioactive: 0.92, glow: 0.6, reactivity: 'metal' },
  { z: 95, sym: 'Am', name: 'Americium', mass: 243, group: 9, period: 10, cat: 'actinide', state: 'solid', meltC: 1176, boilC: 2607, density: 12, color: '#9EB3A9', cond: 0.48, radioactive: 0.85, glow: 0.35, reactivity: 'metal' },
  { z: 96, sym: 'Cm', name: 'Curium', mass: 247, group: 10, period: 10, cat: 'actinide', state: 'solid', meltC: 1340, boilC: 3110, density: 13.51, color: '#A39BB5', cond: 0.48, radioactive: 0.88, glow: 0.45, reactivity: 'metal' },
  { z: 97, sym: 'Bk', name: 'Berkelium', mass: 247, group: 11, period: 10, cat: 'actinide', state: 'solid', meltC: 986, boilC: 2627, density: 14.78, color: '#9A97B0', cond: 0.46, radioactive: 0.88, reactivity: 'metal' },
  { z: 98, sym: 'Cf', name: 'Californium', mass: 251, group: 12, period: 10, cat: 'actinide', state: 'solid', meltC: 900, boilC: 1470, density: 15.1, color: '#7CB89B', cond: 0.46, radioactive: 0.95, glow: 0.55, reactivity: 'metal' },
  { z: 99, sym: 'Es', name: 'Einsteinium', mass: 252, group: 13, period: 10, cat: 'actinide', state: 'solid', meltC: 860, boilC: 996, density: 8.84, color: '#77C2CC', cond: 0.45, radioactive: 0.96, glow: 0.6, reactivity: 'metal' },
  { z: 100, sym: 'Fm', name: 'Fermium', mass: 257, group: 14, period: 10, cat: 'actinide', state: 'solid', meltC: 1527, boilC: 2500, density: 9.7, color: '#8CA3BA', cond: 0.45, radioactive: 0.96, reactivity: 'metal' },
  { z: 101, sym: 'Md', name: 'Mendelevium', mass: 258, group: 15, period: 10, cat: 'actinide', state: 'solid', meltC: 827, boilC: 1800, density: 10.3, color: '#8A9BB5', cond: 0.44, radioactive: 0.96, reactivity: 'metal' },
  { z: 102, sym: 'No', name: 'Nobelium', mass: 259, group: 16, period: 10, cat: 'actinide', state: 'solid', meltC: 827, boilC: 1700, density: 9.9, color: '#919DB0', cond: 0.44, radioactive: 0.97, reactivity: 'metal' },
  { z: 103, sym: 'Lr', name: 'Lawrencium', mass: 266, group: 17, period: 10, cat: 'actinide', state: 'solid', meltC: 1627, boilC: 2800, density: 14.4, color: '#98A4B3', cond: 0.46, radioactive: 0.97, reactivity: 'metal' },

  // Transactinides (104-118)
  { z: 104, sym: 'Rf', name: 'Rutherfordium', mass: 267, group: 4, period: 7, cat: 'transition-metal', state: 'solid', meltC: 2100, boilC: 5500, density: 23.2, color: '#8C94A8', cond: 0.52, radioactive: 0.97, reactivity: 'metal' },
  { z: 105, sym: 'Db', name: 'Dubnium', mass: 268, group: 5, period: 7, cat: 'transition-metal', state: 'solid', meltC: 2400, boilC: 5200, density: 29.3, color: '#8992A6', cond: 0.52, radioactive: 0.97, reactivity: 'metal' },
  { z: 106, sym: 'Sg', name: 'Seaborgium', mass: 269, group: 6, period: 7, cat: 'transition-metal', state: 'solid', meltC: 2600, boilC: 5000, density: 35, color: '#8490A4', cond: 0.54, radioactive: 0.98, reactivity: 'metal' },
  { z: 107, sym: 'Bh', name: 'Bohrium', mass: 270, group: 7, period: 7, cat: 'transition-metal', state: 'solid', meltC: 2500, boilC: 4800, density: 37.1, color: '#7F8DA3', cond: 0.54, radioactive: 0.98, reactivity: 'metal' },
  { z: 108, sym: 'Hs', name: 'Hassium', mass: 277, group: 8, period: 7, cat: 'transition-metal', state: 'solid', meltC: 2400, boilC: 4700, density: 40.7, color: '#7B8CA3', cond: 0.55, radioactive: 0.98, reactivity: 'metal' },
  { z: 109, sym: 'Mt', name: 'Meitnerium', mass: 278, group: 9, period: 7, cat: 'transition-metal', state: 'solid', meltC: 2200, boilC: 4400, density: 37.4, color: '#8B8EA6', cond: 0.55, radioactive: 0.98, reactivity: 'metal' },
  { z: 110, sym: 'Ds', name: 'Darmstadtium', mass: 281, group: 10, period: 7, cat: 'transition-metal', state: 'solid', meltC: 1900, boilC: 4000, density: 34.8, color: '#9693AB', cond: 0.56, radioactive: 0.98, reactivity: 'metal' },
  { z: 111, sym: 'Rg', name: 'Roentgenium', mass: 282, group: 11, period: 7, cat: 'transition-metal', state: 'solid', meltC: 1500, boilC: 3500, density: 28.7, color: '#B3A196', cond: 0.6, radioactive: 0.99, reactivity: 'metal' },
  { z: 112, sym: 'Cn', name: 'Copernicium', mass: 285, group: 12, period: 7, cat: 'transition-metal', state: 'liquid', meltC: 10, boilC: 67, density: 14, color: '#9BA9BA', cond: 0.5, radioactive: 0.99, reactivity: 'metal' },
  { z: 113, sym: 'Nh', name: 'Nihonium', mass: 286, group: 13, period: 7, cat: 'post-transition', state: 'solid', meltC: 430, boilC: 1130, density: 16, color: '#95A2AD', cond: 0.48, radioactive: 0.99, reactivity: 'metal' },
  { z: 114, sym: 'Fl', name: 'Flerovium', mass: 289, group: 14, period: 7, cat: 'post-transition', state: 'liquid', meltC: -73, boilC: 107, density: 11.4, color: '#8C9BA8', cond: 0.44, radioactive: 0.99, reactivity: 'metal' },
  { z: 115, sym: 'Mc', name: 'Moscovium', mass: 290, group: 15, period: 7, cat: 'post-transition', state: 'solid', meltC: 400, boilC: 1100, density: 13.5, color: '#9890A6', cond: 0.44, radioactive: 0.99, reactivity: 'metal' },
  { z: 116, sym: 'Lv', name: 'Livermorium', mass: 293, group: 16, period: 7, cat: 'post-transition', state: 'solid', meltC: 437, boilC: 812, density: 12.9, color: '#9C8EA3', cond: 0.42, radioactive: 0.99, reactivity: 'metal' },
  { z: 117, sym: 'Ts', name: 'Tennessine', mass: 294, group: 17, period: 7, cat: 'halogen', state: 'solid', meltC: 450, boilC: 610, density: 7.2, color: '#7D6D8F', cond: 0.32, radioactive: 0.99, reactivity: 'oxidizer' },
  { z: 118, sym: 'Og', name: 'Oganesson', mass: 294, group: 18, period: 7, cat: 'noble-gas', state: 'solid', meltC: 52, boilC: 177, density: 7.2, color: '#9487C2', cond: 0.28, radioactive: 1.0, glow: 0.5, reactivity: 'noble' },
];

export const PERIODIC_CATEGORY_META: Record<PeriodicCategory, { label: string; color: string }> = {
  'alkali-metal': { label: 'Alkali Metal', color: '#FF6B6B' },
  'alkaline-earth': { label: 'Alkaline Earth', color: '#FFA94D' },
  'transition-metal': { label: 'Transition Metal', color: '#5AA9FF' },
  'post-transition': { label: 'Post-Transition', color: '#4DD0E1' },
  'metalloid': { label: 'Metalloid', color: '#69DB7C' },
  'reactive-nonmetal': { label: 'Nonmetal', color: '#94D82D' },
  'halogen': { label: 'Halogen', color: '#FFD43B' },
  'noble-gas': { label: 'Noble Gas', color: '#B197FC' },
  'lanthanide': { label: 'Lanthanide', color: '#F783AC' },
  'actinide': { label: 'Actinide', color: '#FF8787' },
};
