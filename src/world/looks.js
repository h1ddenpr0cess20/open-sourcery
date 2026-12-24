/** The light: four times of day, and what each region's air does to them. Colors are mixed as paint is, by eye. */
import { lerp, mix3, rgb, smooth, unit } from '../paint/math.js';
import { REGIONS, shares } from './land.js';

const HOURS = {
  dawn: { shade: '#9a86b8', haze: '#efd9cf', top: '#7f9ccb', mid: '#d9c3cf', low: '#fbd9b0', glow: '#fff0cc', hill: '#a99fc0', water: '#8fa3b8', deep: '#55708f', night: 0.05, sunny: 0.75, cloud: 0.50, gray: 0.45 },
  day: { shade: '#8a86bb', haze: '#d9e2e4', top: '#4f8ac6', mid: '#9cc6dc', low: '#f1e6cc', glow: '#fff4d8', hill: '#8aa5bd', water: '#5b9ab0', deep: '#2a5f80', night: 0, sunny: 0.6, cloud: 0.52, gray: 0.55 },
  dusk: { shade: '#8a6aa8', haze: '#f0c9ae', top: '#6a6fb4', mid: '#dd98a4', low: '#fbbf78', glow: '#ffe2a0', hill: '#8f7aa8', water: '#a0829c', deep: '#4d4f82', night: 0.12, sunny: 1.0, cloud: 0.50, gray: 0.65 },
  night: { shade: '#4f5c98', haze: '#4a5f88', top: '#1f2f5c', mid: '#3a5384', low: '#6f86a8', glow: '#cfdcf0', hill: '#34476f', water: '#35557f', deep: '#1a2c52', night: 0.62, sunny: 0.25, cloud: 0.55, gray: 0.7 },
};
const NAMES = ['dawn', 'day', 'dusk', 'night'], KEYS = ['shade', 'haze', 'top', 'mid', 'low', 'glow', 'hill', 'water', 'deep'];
/** What a region adds: colors to lean toward and by how much, and how thick its air is. */
const MOODS = {
  readme: { clear: 26, air: 0.0042 }, corpus: { lean: 0.32, haze: '#f4dfb0', mid: '#ecd9b0', low: '#ffe6ae', top: '#6f9fc4', clear: 24, air: 0.0048 }, forkwood: { lean: 0.42, haze: '#b5cdb4', mid: '#b9d3c4', low: '#e6ecc4', shade: '#5f7fa0', clear: 14, air: 0.0085 }, tollgate: { lean: 0.2, haze: '#ead2b0', clear: 26, air: 0.0045 },
  leaderboard: { lean: 0.28, haze: '#f4dcdc', low: '#ffe4d4', mid: '#c3cfe8', clear: 28, air: 0.004 }, moat: { lean: 0.35, haze: '#c9dde2', mid: '#a9cfdb', top: '#4b87b0', water: '#4f94a6', clear: 24, air: 0.0052 }, shard: { lean: 0.42, haze: '#dbe4f0', mid: '#bcd0ea', top: '#4a74b8', low: '#f3ecf2', shade: '#7f8cc8', clear: 30, air: 0.0036 }, drycreek: { lean: 0.5, haze: '#f0cfa4', mid: '#f0d2a0', low: '#ffd894', top: '#8faeb8', shade: '#a07aa0', clear: 24, air: 0.0052 },
  capitol: { lean: 0.15, haze: '#e6e4da', clear: 30, air: 0.0038 }, cloud: { lean: 0.62, haze: '#c3ccd0', mid: '#bcc8cc', low: '#d3d9d6', top: '#8a9ca8', shade: '#6a7c98', water: '#6d8a8c', cloudy: 0.40, clear: 10, air: 0.0125 }, safehouse: { lean: 0.34, haze: '#f4ecdf', mid: '#d3dcea', low: '#fbeedb', top: '#86a6d4', clear: 28, air: 0.0042 }, openeye: { lean: 0.5, haze: '#e6c28c', mid: '#c98f80', low: '#f8c069', top: '#4f4a7c', shade: '#6d5590', clear: 24, air: 0.005 }, blank: { lean: 0.55, haze: '#ece4d6', mid: '#ded8d0', low: '#f2eadc', top: '#b9b9c0', clear: 18, air: 0.0065 },
};
const C = Object.fromEntries(Object.entries(HOURS).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, typeof b === 'string' ? rgb(b) : b]))]));
const M = REGIONS.map((r) => { const m = MOODS[r.id]; return Object.fromEntries(Object.entries(m).map(([a, b]) => [a, typeof b === 'string' ? rgb(b) : b])); });

/** The look of the air at (x, z) at `hour` (0 to 24); `drained` washes it toward bare paper. */
export function lookFor(hour, x, z, drained = 0) {
  // Dawn at 6, day from 9 to 16, dusk at 18.5, night from 21 to 4.
  const at = [[0, 3], [4, 3], [6, 0], [9, 1], [16, 1], [18.5, 2], [21, 3], [24, 3]]; let i = 0; while (i < at.length - 2 && at[i + 1][0] <= hour) i++;
  const t = smooth((hour - at[i][0]) / (at[i + 1][0] - at[i][0])), A = C[NAMES[at[i][1]]], B = C[NAMES[at[i + 1][1]]], out = {};
  for (const k of KEYS) out[k] = mix3(A[k], B[k], t); for (const k of ['night', 'sunny', 'cloud', 'gray']) out[k] = lerp(A[k], B[k], t);
  const w = shares(x, z); let clear = 0, air = 0, cloudy = 0, lean = 0;
  const day = 1 - Math.min(1, out.night * 1.3);
  const sum = {}; for (let r = 0; r < M.length; r++) { const m = M[r]; clear += w[r] * m.clear; air += w[r] * m.air; cloudy += w[r] * (m.cloudy ?? out.cloud); lean += w[r] * (m.lean ?? 0); if (w[r] > 0.02) for (const k of KEYS) if (m[k]) { const s = (sum[k] ??= [0, 0, 0, 0]), q = w[r] * m.lean; for (let a = 0; a < 3; a++) s[a] += m[k][a] * q; s[3] += q; } }
  for (const k in sum) { const s = sum[k]; if (s[3] > 0) out[k] = mix3(out[k], [s[0] / s[3], s[1] / s[3], s[2] / s[3]], s[3] * (0.25 + 0.75 * day)); }
  const a = ((hour - 6) / 12.6) * Math.PI, up = out.night > 0.4;
  out.sun = up ? unit([0.35, 0.8, 0.45]) : unit([Math.cos(a) * 0.95, 0.30 + 0.62 * Math.max(0, Math.sin(a)), 0.55]);
  out.clear = clear * 1.5; out.air = air * 0.72 * (1 + 0.35 * out.night); out.cloud = cloudy; out.most = 0.94;
  if (drained) { for (const k of ['top', 'mid', 'low', 'haze', 'hill', 'water', 'deep']) { const c = out[k], g = 0.92 * (0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2]) + 0.1; out[k] = mix3(c, [g * 1.02, g * 0.99, g * 0.93], drained * 0.75); } out.blank = drained * 0.8; }
  return out;
}
