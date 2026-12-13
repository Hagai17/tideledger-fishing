// The fish of Tideledger: twelve species, each with its own silhouette, colours,
// weight range, price per kilo, favourite water and favourite hours. Rarity
// drives both the bite table and the fight: a legendary fish pulls harder,
// surges more often, and pays for a whole rod upgrade in one catch.
//
// shape: body proportions for the painter (length, depth, tail fork, fin size)
// pattern: 'plain' | 'stripes' | 'spots' | 'bands' | 'glow'
// spots/times: where and when the species is common; elsewhere it is rare.

export const RARITY_TIERS = [
  { id: 'common', label: 'Common', colour: '#9fd8c9' },
  { id: 'uncommon', label: 'Uncommon', colour: '#7ec8f7' },
  { id: 'rare', label: 'Rare', colour: '#c39bf7' },
  { id: 'legendary', label: 'Legendary', colour: '#ffd166' },
];

export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', rarity: 'common', kg: [0.05, 0.3], pricePerKg: 14,
    body: '#bfe3ea', belly: '#eef9fb', fin: '#7fb6c4', pattern: 'plain',
    shape: { depth: 0.30, tail: 0.5, fin: 0.5 }, spots: ['dock', 'reeds', 'deep'], times: ['dawn', 'day', 'dusk', 'night'],
    fight: 0.25, blurb: 'Barely a mouthful, but it always shows up.' },
  { id: 'perch', name: 'Sun Perch', rarity: 'common', kg: [0.2, 0.9], pricePerKg: 22,
    body: '#f2b04e', belly: '#fdeec9', fin: '#d97b2f', pattern: 'bands',
    shape: { depth: 0.44, tail: 0.6, fin: 0.9 }, spots: ['dock', 'reeds'], times: ['dawn', 'day'],
    fight: 0.4, blurb: 'Striped like a tiny tiger, brave as one too.' },
  { id: 'dace', name: 'Reed Dace', rarity: 'common', kg: [0.15, 0.7], pricePerKg: 18,
    body: '#8fc97e', belly: '#e6f4d8', fin: '#5d9c52', pattern: 'plain',
    shape: { depth: 0.34, tail: 0.55, fin: 0.6 }, spots: ['reeds'], times: ['day', 'dusk'],
    fight: 0.35, blurb: 'Lives in the reed shadows, darts at shadows.' },
  { id: 'bream', name: 'Mud Bream', rarity: 'common', kg: [0.4, 1.6], pricePerKg: 16,
    body: '#a98a5f', belly: '#e8dcc0', fin: '#7d6440', pattern: 'spots',
    shape: { depth: 0.52, tail: 0.5, fin: 0.7 }, spots: ['dock', 'deep'], times: ['day', 'night'],
    fight: 0.45, blurb: 'Slow, heavy, and worth more than it looks.' },
  { id: 'trout', name: 'Ember Trout', rarity: 'uncommon', kg: [0.5, 2.2], pricePerKg: 46,
    body: '#e07a4a', belly: '#fbe3cf', fin: '#b34a2e', pattern: 'spots',
    shape: { depth: 0.36, tail: 0.7, fin: 0.7 }, spots: ['reeds', 'deep'], times: ['dawn', 'dusk'],
    fight: 0.65, blurb: 'Freckled with embers. Leaps when hooked.' },
  { id: 'pike', name: 'Reed Pike', rarity: 'uncommon', kg: [0.8, 3.4], pricePerKg: 40,
    body: '#5f8f5a', belly: '#dfeccf', fin: '#3f6b3c', pattern: 'stripes',
    shape: { depth: 0.28, tail: 0.65, fin: 0.55 }, spots: ['reeds'], times: ['dawn', 'day'],
    fight: 0.75, blurb: 'A green torpedo with teeth like pins.' },
  { id: 'catfish', name: 'Dusk Catfish', rarity: 'uncommon', kg: [1.2, 5.0], pricePerKg: 34,
    body: '#5a6b8a', belly: '#c9d4e6', fin: '#3d4c66', pattern: 'plain',
    shape: { depth: 0.40, tail: 0.45, fin: 0.8 }, spots: ['deep', 'dock'], times: ['dusk', 'night'],
    fight: 0.8, blurb: 'Whiskers first, questions later. Pulls like a cart.' },
  { id: 'koi', name: 'Lantern Koi', rarity: 'rare', kg: [0.6, 2.4], pricePerKg: 120,
    body: '#f6f0e6', belly: '#ffffff', fin: '#e4572e', pattern: 'bands',
    shape: { depth: 0.42, tail: 0.9, fin: 1.1 }, spots: ['dock'], times: ['dawn', 'dusk'],
    fight: 0.7, blurb: 'White and vermilion, lit like a paper lantern.' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 'rare', kg: [3.0, 9.0], pricePerKg: 85,
    body: '#7a7f8c', belly: '#d8dbe2', fin: '#565b68', pattern: 'stripes',
    shape: { depth: 0.34, tail: 0.8, fin: 0.6 }, spots: ['deep'], times: ['night', 'dawn'],
    fight: 1.0, blurb: 'Older than the dock. Armour-plated and patient.' },
  { id: 'moonfish', name: 'Moonfish', rarity: 'rare', kg: [0.4, 1.8], pricePerKg: 140,
    body: '#cfd8ff', belly: '#f4f6ff', fin: '#8fa3e8', pattern: 'glow',
    shape: { depth: 0.55, tail: 0.6, fin: 1.0 }, spots: ['deep', 'reeds'], times: ['night'],
    fight: 0.85, blurb: 'It glows faintly, as if it swallowed the moon.' },
  { id: 'golden', name: 'Golden Carp', rarity: 'legendary', kg: [1.0, 3.5], pricePerKg: 320,
    body: '#f7c948', belly: '#fff3c4', fin: '#de911d', pattern: 'spots',
    shape: { depth: 0.46, tail: 0.85, fin: 1.0 }, spots: ['dock', 'reeds', 'deep'], times: ['dawn'],
    fight: 1.1, blurb: 'One glimpse at dawn is a story for a year.' },
  { id: 'levi', name: 'Tideledger Leviathan', rarity: 'legendary', kg: [6.0, 14.0], pricePerKg: 260,
    body: '#2e6f7e', belly: '#bfe6dd', fin: '#1d4a56', pattern: 'glow',
    shape: { depth: 0.38, tail: 1.0, fin: 1.2 }, spots: ['deep'], times: ['night', 'dusk'],
    fight: 1.35, blurb: 'The lake keeps its accounts. This is the balance.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const rarityOf = (species) => RARITY_TIERS.find((r) => r.id === species.rarity);

/** Coin value of one catch: weight × price, rounded, with a trophy bonus over 80% of max weight. */
export function catchValue(species, kg) {
  const base = Math.round(kg * species.pricePerKg);
  const trophy = kg > species.kg[0] + 0.8 * (species.kg[1] - species.kg[0]);
  return { coins: trophy ? Math.round(base * 1.5) : base, trophy };
}

/**
 * The bite table for a cast: species weights from spot, time of day, bait tier
 * and how far out the bobber landed (deep water favours heavy fish).
 */
export function biteTable({ spotId, timeBand, baitTier, castDepth }) {
  const rarityBase = { common: 100, uncommon: 34, rare: 10, legendary: 2.2 };
  return SPECIES.map((s) => {
    let w = rarityBase[s.rarity];
    if (s.spots.includes(spotId)) w *= 2.6; else w *= 0.12;
    if (s.times.includes(timeBand)) w *= 2.2; else w *= 0.25;
    // Better bait shifts the table toward rarer fish.
    if (s.rarity !== 'common') w *= 1 + baitTier * 0.55;
    if (s.rarity === 'legendary') w *= 1 + baitTier * 0.8;
    // Long casts into deep water meet heavier species.
    w *= 0.6 + castDepth * (s.kg[1] > 2 ? 1.1 : 0.25);
    return [s, w];
  });
}
