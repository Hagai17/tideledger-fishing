// The ledger itself: every catch written down with species, weight and what
// it was worth, the running total of the day, personal bests per species,
// and the market orders pinned to the board each morning (catch 2 ember
// trout before dusk, earn a bonus). This is the "what was the day worth"
// panel the whole game is named after.

import { SPECIES, speciesById } from './species-catalog.js';

export function freshLedger() {
  return {
    entries: [],          // {speciesId, kg, coins, trophy, hour, spotId}
    totalCoins: 0,
    totalKg: 0,
    bestBySpecies: {},    // speciesId -> heaviest kg
    seenSpecies: {},      // speciesId -> count
    escaped: 0,
    snapped: 0,
  };
}

/** Write a catch into the ledger; returns whether it is a new personal best. */
export function recordCatch(ledger, entry) {
  ledger.entries.push(entry);
  ledger.totalCoins += entry.coins;
  ledger.totalKg += entry.kg;
  ledger.seenSpecies[entry.speciesId] = (ledger.seenSpecies[entry.speciesId] ?? 0) + 1;
  const best = ledger.bestBySpecies[entry.speciesId] ?? 0;
  const isBest = entry.kg > best;
  if (isBest) ledger.bestBySpecies[entry.speciesId] = entry.kg;
  return isBest;
}

/** The heaviest catch in the ledger, or null. */
export function heaviestCatch(ledger) {
  let best = null;
  for (const e of ledger.entries) if (!best || e.kg > best.kg) best = e;
  return best;
}

/** Species completion: how many of the twelve have been caught at least once. */
export function speciesCompletion(ledger) {
  return { caught: Object.keys(ledger.seenSpecies).length, total: SPECIES.length };
}

/**
 * Three market orders for a day, rolled from the seed: a species, a count,
 * and a bonus. Orders check against catches made that day only.
 */
export function rollOrders(rng, day) {
  const pool = SPECIES.filter((s) => s.rarity !== 'legendary');
  const orders = [];
  const used = new Set();
  while (orders.length < 3) {
    const s = rng.pick(pool);
    if (used.has(s.id)) continue;
    used.add(s.id);
    const count = s.rarity === 'rare' ? 1 : rng.int(2, 3);
    const bonus = Math.round(count * s.pricePerKg * (s.kg[0] + s.kg[1]) / 2 * 0.9);
    orders.push({ speciesId: s.id, count, bonus, done: false, day });
  }
  return orders;
}

/** After a catch, settle any order it completes. Returns bonuses earned. */
export function settleOrders(orders, dayEntries) {
  let earned = 0;
  for (const order of orders) {
    if (order.done) continue;
    const have = dayEntries.filter((e) => e.speciesId === order.speciesId).length;
    if (have >= order.count) { order.done = true; earned += order.bonus; }
  }
  return earned;
}

export const orderLabel = (order) =>
  `${order.count}× ${speciesById(order.speciesId).name} → +${order.bonus}c`;
