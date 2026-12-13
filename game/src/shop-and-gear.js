// The tackle shop: rods, line and bait. Gear changes the cast itself — a
// longer rod reaches deeper water, stronger line forgives a heavy hand on
// the reel, richer bait shifts the bite table toward rare species. Prices
// are set so one good morning buys the first upgrade and a legendary fish
// pays for the best rod outright.

export const RODS = [
  { id: 'twig', name: 'Willow Twig', price: 0, reach: 0.55, flex: 1.0,
    note: 'Bent by hand. Casts to the shallows.' },
  { id: 'bamboo', name: 'Bamboo Rod', price: 120, reach: 0.72, flex: 0.85,
    note: 'Reaches past the reeds; kinder tension.' },
  { id: 'cedar', name: 'Cedar Pro', price: 380, reach: 0.88, flex: 0.7,
    note: 'Deep-channel casts, silky drag.' },
  { id: 'tideglass', name: 'Tideglass Rod', price: 950, reach: 1.0, flex: 0.55,
    note: 'Glass and whalebone. The whole lake is in range.' },
];

export const LINES = [
  { id: 'twine', name: 'Hemp Twine', price: 0, strength: 1.0,
    note: 'Snaps if you bully a big fish.' },
  { id: 'silk', name: 'Silk Line', price: 150, strength: 1.35,
    note: 'Forgives a longer red-zone mistake.' },
  { id: 'spider', name: 'Spider-Silk Line', price: 520, strength: 1.8,
    note: 'Nearly unbreakable. Nearly.' },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 0, tier: 0,
    note: 'Minnows approve. Nothing else does.' },
  { id: 'worm', name: 'Garden Worms', price: 90, tier: 1,
    note: 'Perch, trout and pike take notice.' },
  { id: 'shrimp', name: 'River Shrimp', price: 300, tier: 2,
    note: 'Rare fish rise for shrimp.' },
  { id: 'glowfly', name: 'Glowfly Lure', price: 700, tier: 3,
    note: 'It glows. Legends are curious.' },
];

export const GEAR_SHELVES = [
  { id: 'rod', title: 'RODS — reach & drag', items: RODS },
  { id: 'line', title: 'LINE — snap forgiveness', items: LINES },
  { id: 'bait', title: 'BAIT — who bites', items: BAITS },
];

/** Fresh gear state: index owned per shelf, and which index is equipped. */
export function freshGear() {
  return {
    owned: { rod: [true, false, false, false], line: [true, false, false], bait: [true, false, false, false] },
    equipped: { rod: 0, line: 0, bait: 0 },
  };
}

export const equippedRod = (gear) => RODS[gear.equipped.rod];
export const equippedLine = (gear) => LINES[gear.equipped.line];
export const equippedBait = (gear) => BAITS[gear.equipped.bait];
