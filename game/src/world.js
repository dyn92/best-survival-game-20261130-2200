// Emberfall Vale — the world itself: terrain, resource nodes, weather.
// Generation is seeded, so the same seed always grows the same vale.
import { CONFIG } from './config.js';
import { makeRng, range, pick } from './random.js';

const NODE_COLORS = {
  tree: ['#2e6b34', '#357a3b', '#2a5f30'],
  rock: ['#8d939c', '#7d838d', '#9aa0a8'],
  bush: ['#3f7d44', '#4a8a4f'],
};

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    grass: [],
    flowers: [],
    pond: { x: 2050, y: 420, rx: 230, ry: 150 },
    // A ruined stone circle at the vale's heart: the landmark.
    circle: { x: 1300, y: 950, r: 120 },
    rain: 0,
    rainTarget: 0,
    rainTimer: range(rng, 25, 60),
  };
  const clearOf = (x, y, r) => {
    const dx = x - 1300;
    const dy = y - 950;
    if (dx * dx + dy * dy < (260 + r) * (260 + r)) return false;
    const px = x - world.pond.x;
    const py = y - world.pond.y;
    if ((px * px) / (260 * 260) + (py * py) / (180 * 180) < 1) return false;
    return true;
  };
  const scatter = (list, count, minR, maxR, kind) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard++;
      const x = range(rng, 80, CONFIG.worldWidth - 80);
      const y = range(rng, 80, CONFIG.worldHeight - 80);
      const r = range(rng, minR, maxR);
      if (!clearOf(x, y, r)) continue;
      let clash = false;
      for (const other of [...world.trees, ...world.rocks, ...world.bushes]) {
        const dx = x - other.x;
        const dy = y - other.y;
        if (dx * dx + dy * dy < (r + other.r + 26) * (r + other.r + 26)) {
          clash = true;
          break;
        }
      }
      if (clash) continue;
      list.push({ kind, x, y, r, hp: kind === 'tree' ? CONFIG.treeHits : kind === 'rock' ? CONFIG.rockHits : CONFIG.bushHits, maxHp: kind === 'tree' ? CONFIG.treeHits : kind === 'rock' ? CONFIG.rockHits : CONFIG.bushHits, color: pick(rng, NODE_COLORS[kind]), sway: rng() * Math.PI * 2 });
      placed++;
    }
  };
  scatter(world.trees, 64, 20, 30, 'tree');
  scatter(world.rocks, 34, 14, 24, 'rock');
  scatter(world.bushes, 30, 16, 22, 'bush');
  for (let i = 0; i < 260; i++) {
    const x = range(rng, 40, CONFIG.worldWidth - 40);
    const y = range(rng, 40, CONFIG.worldHeight - 40);
    if (!clearOf(x, y, 6)) continue;
    world.grass.push({ x, y, h: range(rng, 7, 14), sway: rng() * Math.PI * 2, tone: rng() });
  }
  for (let i = 0; i < 90; i++) {
    const x = range(rng, 60, CONFIG.worldWidth - 60);
    const y = range(rng, 60, CONFIG.worldHeight - 60);
    if (!clearOf(x, y, 6)) continue;
    world.flowers.push({ x, y, color: pick(rng, ['#e86a8a', '#f2c14e', '#c9a7e8', '#f5f0e1']) });
  }
  return world;
}

// The clock: day fraction 0..1. 0 is dawn, 0.5 midday, 0.55 dusk, 0.95 dawn again.
export function isNight(dayFraction) {
  return dayFraction >= CONFIG.nightStart && dayFraction < CONFIG.nightEnd;
}

export function daylight(dayFraction) {
  // 1 at noon, 0 in deep night, smooth at the edges.
  const { nightStart, nightEnd } = CONFIG;
  if (dayFraction < nightStart) {
    const t = dayFraction / nightStart;
    return 0.55 + 0.45 * Math.sin(t * Math.PI * 0.5);
  }
  if (dayFraction < nightEnd) return 0;
  const t = (dayFraction - nightEnd) / (1 - nightEnd);
  return 0.55 * Math.sin(t * Math.PI * 0.5);
}

export function timeLabel(day, dayFraction) {
  const hours = (dayFraction * 24 + 6) % 24;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const phase = isNight(dayFraction) ? 'Night' : dayFraction < 0.12 || dayFraction >= 0.95 ? 'Dawn' : dayFraction < 0.45 ? 'Morning' : dayFraction < 0.55 ? 'Dusk' : 'Day';
  return { day, label: `Day ${day} · ${hh}:${mm}`, phase };
}

// Weather: rain drifts in and out on its own timer.
export function updateWeather(world, dt, rng) {
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.rainTarget = world.rainTarget > 0.5 ? 0 : 1;
    world.rainTimer = range(rng, 30, 75);
  }
  const speed = world.rainTarget > world.rain ? 0.25 : 0.12;
  world.rain += Math.sign(world.rainTarget - world.rain) * Math.min(Math.abs(world.rainTarget - world.rain), speed * dt);
}
