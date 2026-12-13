// Persistence: coins, gear, the lifetime ledger and the day count survive a
// page reload via localStorage. Screenshot scenes and ?fresh=1 skip saving
// entirely, so staged frames never leak into a real save (or vice versa).

const KEY = 'tideledger-save-v1';

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return null;
    return data;
  } catch {
    return null;
  }
}

export function storeSave(state) {
  if (state.noSave) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({
      coins: state.coins,
      day: state.day,
      gear: state.gear,
      ledger: state.ledger,
    }));
  } catch {
    // Private mode or a full store: the game simply plays session-only.
  }
}

export function clearSave() {
  try { window.localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}
