// Emberfall Vale — the threat: Gloomwolves. They hunt at night, fear fire,
// and can be driven off with the axe. A wolf that dies leaves a pelt.
import { CONFIG } from './config.js';

export function makeWolf(x, y) {
  return {
    x, y,
    hp: CONFIG.wolfHealth,
    maxHp: CONFIG.wolfHealth,
    state: 'stalk', // stalk | chase | flee
    biteCooldown: 0,
    growl: 0,
    flash: 0,
    seed: Math.random() * Math.PI * 2,
  };
}

// Where a wolf appears: just outside the camera, on the night side.
export function spawnPointNear(player, rng, worldW, worldH) {
  const angle = rng() * Math.PI * 2;
  const dist = 620 + rng() * 160;
  const x = Math.max(40, Math.min(worldW - 40, player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(worldH - 40, player.y + Math.sin(angle) * dist));
  return { x, y };
}

function distToFire(wolf, structures) {
  let best = Infinity;
  for (const s of structures) {
    if (s.kind !== 'campfire' || !s.lit) continue;
    best = Math.min(best, Math.hypot(wolf.x - s.x, wolf.y - s.y));
  }
  return best;
}

function blockedByFence(wolf, structures, nx, ny) {
  for (const s of structures) {
    if (s.kind !== 'fence') continue;
    const dx = nx - s.x;
    const dy = ny - s.y;
    if (dx * dx + dy * dy < 34 * 34) return true;
  }
  return false;
}

export function updateWolves(wolves, player, structures, dt, night, rng) {
  for (const wolf of wolves) {
    if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.growl > 0) wolf.growl -= dt;
    const dPlayer = Math.hypot(player.x - wolf.x, player.y - wolf.y);
    const dFire = distToFire(wolf, structures);
    const torchFear = player.torchLit ? CONFIG.wolfTorchFear : 0;
    const feared = dFire < CONFIG.wolfCampfireFear || dPlayer < torchFear;

    if (wolf.hp <= 0) continue;
    if (!night && wolf.state !== 'flee') {
      // Dawn breaks the hunt: wolves melt back into the treeline.
      wolf.state = 'flee';
    }
    if (wolf.state === 'flee' || feared) {
      const away = feared && wolf.state !== 'flee'
        ? { x: wolf.x - player.x, y: wolf.y - player.y }
        : { x: wolf.x - player.x, y: wolf.y - player.y };
      const len = Math.hypot(away.x, away.y) || 1;
      const speed = CONFIG.wolfSpeed * 0.9;
      const nx = wolf.x + (away.x / len) * speed * dt;
      const ny = wolf.y + (away.y / len) * speed * dt;
      if (!blockedByFence(wolf, structures, nx, ny)) {
        wolf.x = nx;
        wolf.y = ny;
      }
      if (dPlayer > 700) wolf.gone = true;
      continue;
    }
    // Chase when the player is near, stalk (circle) otherwise.
    if (dPlayer < CONFIG.wolfSight) {
      wolf.state = 'chase';
      if (wolf.growl <= 0 && dPlayer < 260) wolf.growl = 1.6;
      const speed = night ? CONFIG.wolfNightSpeed : CONFIG.wolfSpeed;
      const nx = wolf.x + ((player.x - wolf.x) / dPlayer) * speed * dt;
      const ny = wolf.y + ((player.y - wolf.y) / dPlayer) * speed * dt;
      if (!blockedByFence(wolf, structures, nx, ny)) {
        wolf.x = nx;
        wolf.y = ny;
      }
      if (dPlayer < CONFIG.wolfAttackRange && wolf.biteCooldown <= 0 && !player.dead) {
        wolf.biteCooldown = CONFIG.wolfBiteCooldownSec;
        wolf.bite = true;
      }
    } else {
      wolf.state = 'stalk';
      const orbit = Math.sin(Date.now() / 1400 + wolf.seed) * 0.6;
      const nx = wolf.x + Math.cos(orbit) * 24 * dt;
      const ny = wolf.y + Math.sin(orbit) * 24 * dt;
      wolf.x = nx;
      wolf.y = ny;
    }
  }
  return wolves.filter((w) => !w.gone && w.hp > 0);
}

export function hurtWolf(wolf, amount) {
  wolf.hp -= amount;
  wolf.flash = 0.25;
  if (wolf.hp <= 0) return true;
  // A hurt wolf backs off a step.
  wolf.state = 'stalk';
  return false;
}
