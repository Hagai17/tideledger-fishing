// Three places to stand and four bands of the day. Spot and hour together
// decide the palette of the whole scene and which fish are awake, so moving
// spots (keys 1/2/3) and watching the clock are real decisions, not scenery.

export const SPOTS = [
  {
    id: 'dock', name: 'Old Dock', key: '1',
    note: 'Lantern koi drift under the planks at first light.',
    water: ['#2e7fa8', '#155e86', '#0b3d5c'], hillFar: '#7fb069', hillNear: '#4c956c',
    depth: 0.45, reedDensity: 0.25,
  },
  {
    id: 'reeds', name: 'Reed Beds', key: '2',
    note: 'Pike and ember trout hunt the reed shadows.',
    water: ['#2f9e8f', '#177a72', '#0a4f52'], hillFar: '#8fbf6f', hillNear: '#55883f',
    depth: 0.6, reedDensity: 1.0,
  },
  {
    id: 'deep', name: 'Deep Channel', key: '3',
    note: 'Sturgeon and worse things rise after dark.',
    water: ['#2b5ea7', '#173f7d', '#0a2650'], hillFar: '#6a8caf', hillNear: '#3d5a80',
    depth: 1.0, reedDensity: 0.1,
  },
];

export const spotById = (id) => SPOTS.find((s) => s.id === id);

/** The day runs 05:30 → 21:30; each cast and each fight spends minutes. */
export const DAY_START = 5.5;
export const DAY_END = 21.5;

export function timeBand(hour) {
  if (hour < 8) return 'dawn';
  if (hour < 17) return 'day';
  if (hour < 19.5) return 'dusk';
  return 'night';
}

export const BAND_LABEL = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };

/** Sky palettes per band: [top, horizon, sun/moon colour, ambient tint]. */
export const SKY = {
  dawn: { top: '#7f9fd4', horizon: '#ffd9a0', orb: '#ffb35c', tint: 'rgba(255,183,92,0.10)', stars: 0 },
  day: { top: '#4aa3df', horizon: '#cdeffb', orb: '#fff3b0', tint: 'rgba(255,255,255,0)', stars: 0 },
  dusk: { top: '#5b4b8a', horizon: '#ff9e6d', orb: '#ff7b54', tint: 'rgba(255,123,84,0.12)', stars: 0.25 },
  night: { top: '#101a3a', horizon: '#2c4470', orb: '#f4f6ff', tint: 'rgba(20,30,80,0.18)', stars: 1 },
};

/** Format an hour float as 06:40. */
export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Sun/moon position across the sky for an hour (x,y in scene units, y down). */
export function orbPosition(hour, width, horizonY) {
  const t = (hour - DAY_START) / (DAY_END - DAY_START);
  const x = width * (0.18 + 0.64 * t);
  const y = horizonY - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * horizonY * 0.72 - 26;
  return { x, y };
}
