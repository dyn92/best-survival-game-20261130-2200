// Emberfall Vale — the game itself: state, input, the loop, the rules that
// turn gathering into surviving. Played with keyboard and mouse, offline.
import { CONFIG, RECIPES } from './config.js';
import { generateWorld, isNight, updateWeather } from './world.js';
import { hashSeed, makeRng } from './random.js';
import { makePlayer, updatePlayer, addItem, hurtPlayer } from './player.js';
import { makeWolf, spawnPointNear, updateWolves, hurtWolf } from './wolves.js';
import { nearestNode, gather, build, craft, useSelected, toggleTorch } from './craft.js';
import { createRenderer } from './render.js';
import { sfx, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

function newGame() {
  const world = generateWorld(seed);
  const game = {
    state: 'title',
    world,
    rng: makeRng(hashSeed(`emberfall-${seed}`)),
    player: makePlayer(1300, 1050),
    wolves: [],
    structures: [],
    day: 1,
    dayFraction: 0.28,
    score: 0,
    wolvesSlain: 0,
    buildOpen: false,
    placing: null, // recipe key awaiting a ground click
    toast: '',
    toastT: 0,
    prompt: '',
    wolfTimer: 8,
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0 },
    shotMode: false,
    time: 0,
  };
  return game;
}

let game = newGame();

function say(text) {
  game.toast = text;
  game.toastT = 3;
  statusEl.textContent = text;
}

function startPlaying() {
  if (game.state !== 'title') return;
  game.state = 'playing';
  say('Day 1 — gather wood and stone before dusk.');
  sfx.dawn();
}

function restart() {
  game = newGame();
  game.state = 'playing';
  say('A new dawn in the Vale. Survive 5 days.');
}

function screenToWorld(sx, sy) {
  const p = game.player;
  const camX = Math.max(0, Math.min(CONFIG.worldWidth - canvas.width, p.x - canvas.width / 2));
  const camY = Math.max(0, Math.min(CONFIG.worldHeight - canvas.height, p.y - canvas.height / 2));
  return { x: sx + camX, y: sy + camY };
}

function swingAxe() {
  const p = game.player;
  if (p.axeCooldown > 0 || p.dead) return;
  p.axeCooldown = CONFIG.axeCooldownSec;
  p.axeSwing = 0.35;
  const wx = game.mouse.worldX;
  const wy = game.mouse.worldY;
  p.facing = wx >= p.x ? 1 : -1;
  // Wolves first: the axe answers the danger before the chore.
  let hitWolf = null;
  let bestD = CONFIG.axeRange + 30;
  for (const w of game.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < bestD) {
      const ang = Math.atan2(w.y - p.y, w.x - p.x);
      const aim = Math.atan2(wy - p.y, wx - p.x);
      let diff = Math.abs(ang - aim);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < CONFIG.axeArc) {
        bestD = d;
        hitWolf = w;
      }
    }
  }
  if (hitWolf) {
    const killed = hurtWolf(hitWolf, CONFIG.axeDamage);
    if (killed) {
      game.wolves = game.wolves.filter((w) => w !== hitWolf);
      addItem(p, 'pelt', 1);
      game.wolvesSlain += 1;
      game.score += 5;
      say('Wolf driven off! +1 pelt, +5 score.');
      sfx.wolfDie();
    } else {
      say('You hit the wolf! It snarls and backs off.');
      sfx.chop();
    }
    return;
  }
  const msg = gather(p, game.world);
  if (msg) {
    game.score += 1;
    say(msg);
    sfx.chop();
  } else {
    sfx.chop();
  }
}

function tryPlace(kind) {
  const { worldX, worldY } = game.mouse;
  if (worldX < 40 || worldX > CONFIG.worldWidth - 40 || worldY < 40 || worldY > CONFIG.worldHeight - 40) {
    say('Too close to the edge of the Vale.');
    return;
  }
  const msg = build(game.player, game.structures, kind, worldX, worldY);
  say(msg);
  if (msg.startsWith('Campfire') || msg.startsWith('Fence') || msg.startsWith('Shelter')) {
    game.score += 15;
    game.placing = null;
    sfx.build();
  }
}

function chooseRecipe(key) {
  const map = { 1: 'campfire', 2: 'fence', 3: 'shelter', 4: 'torch', 5: 'bandage', 6: 'cloak', 7: 'cooked' };
  const kind = map[key];
  if (!kind) return;
  if (kind === 'campfire' || kind === 'fence' || kind === 'shelter') {
    game.placing = kind;
    game.buildOpen = true;
    say(`Placing ${RECIPES[kind].name} — click the ground where it goes.`);
    return;
  }
  const msg = craft(game.player, game.structures, kind);
  if (msg) {
    say(msg);
    if (!msg.startsWith('Need') && !msg.startsWith('Roast berries need')) sfx.craft();
  }
}

// ---- input ----
const input = { left: false, right: false, up: false, down: false, run: false };

function resize() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') input.left = true;
  if (k === 'arrowright' || k === 'd') input.right = true;
  if (k === 'arrowup' || k === 'w') input.up = true;
  if (k === 'arrowdown' || k === 's') input.down = true;
  if (k === 'shift') input.run = true;
  if (k === 'enter' && game.state === 'title') startPlaying();
  if (k === 'r' && (game.state === 'over' || game.state === 'won')) restart();
  if (game.state !== 'playing') return;
  if (k === 'e' || k === ' ') { e.preventDefault(); swingAxe(); }
  if (k === 'b') game.buildOpen = !game.buildOpen;
  if (k === 'q') { const m = useSelected(game.player); if (m) { say(m); sfx.eat(); } }
  if (k === 't') { say(toggleTorch(game.player)); }
  if (k === 'm') { say(toggleMute() ? 'Sound off.' : 'Sound on.'); }
  if (['1', '2', '3', '4', '5', '6', '7'].includes(k)) chooseRecipe(k);
  if (k === 'escape') { game.placing = null; game.buildOpen = false; }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') input.left = false;
  if (k === 'arrowright' || k === 'd') input.right = false;
  if (k === 'arrowup' || k === 'w') input.up = false;
  if (k === 'arrowdown' || k === 's') input.down = false;
  if (k === 'shift') input.run = false;
});

canvas.addEventListener('mousemove', (e) => {
  game.mouse.x = e.clientX;
  game.mouse.y = e.clientY;
  const w = screenToWorld(e.clientX, e.clientY);
  game.mouse.worldX = w.x;
  game.mouse.worldY = w.y;
});

canvas.addEventListener('mousedown', (e) => {
  game.mouse.x = e.clientX;
  game.mouse.y = e.clientY;
  const w = screenToWorld(e.clientX, e.clientY);
  game.mouse.worldX = w.x;
  game.mouse.worldY = w.y;
  if (game.state === 'title') { startPlaying(); return; }
  if (game.state !== 'playing') return;
  if (game.placing) { tryPlace(game.placing); return; }
  swingAxe();
});

// ---- simulation ----
function update(dt) {
  game.time += dt;
  if (game.toastT > 0) game.toastT -= dt;
  if (game.state !== 'playing') return;

  const night = isNight(game.dayFraction);
  const p = game.player;
  const nearFire = game.structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 170);
  const nearShelter = game.structures.some((s) => s.kind === 'shelter' && Math.hypot(s.x - p.x, s.y - p.y) < 190);
  updatePlayer(p, input, dt, night, nearFire, nearShelter);
  updateWeather(game.world, dt, game.rng);

  // The clock.
  const prevFraction = game.dayFraction;
  game.dayFraction += dt / CONFIG.dayLengthSec;
  if (game.dayFraction >= 1) {
    game.dayFraction -= 1;
    game.day += 1;
    game.score += 10;
    if (game.day > CONFIG.daysToWin) {
      game.state = 'won';
      sfx.win();
      return;
    }
    say(`Day ${game.day} dawns. You survived the night. +10 score.`);
    sfx.dawn();
  }
  if (!isNight(prevFraction) && isNight(game.dayFraction)) {
    say('Night falls. The Gloomwolves are coming — get to the fire.');
    sfx.night();
  }

  // Wolves hunt at night.
  if (night) {
    game.wolfTimer -= dt;
    if (game.wolfTimer <= 0 && game.wolves.length < CONFIG.wolfMaxAlive) {
      const spot = spawnPointNear(p, game.rng, CONFIG.worldWidth, CONFIG.worldHeight);
      game.wolves.push(makeWolf(spot.x, spot.y));
      game.wolfTimer = 12 + game.rng() * 8;
    }
  }
  game.wolves = updateWolves(game.wolves, p, game.structures, dt, night, game.rng);
  for (const w of game.wolves) {
    if (w.bite) {
      w.bite = false;
      hurtPlayer(p, CONFIG.wolfDamage, w.x, w.y);
      say('A wolf bites you! −9 health.');
      sfx.hurt();
    }
    if (w.growl > 1.5) sfx.growl();
  }

  if (p.dead) {
    game.state = 'over';
    sfx.lose();
    return;
  }

  // Context prompt under the player's feet.
  const node = nearestNode(game.world, p.x, p.y);
  if (game.placing) {
    game.prompt = `Placing ${RECIPES[game.placing].name} — click the ground (Esc to cancel)`;
  } else if (node) {
    const verb = node.kind === 'tree' ? 'Chop pine' : node.kind === 'rock' ? 'Break stone' : node.kind === 'bush' ? 'Pick berries' : 'Gather fiber';
    game.prompt = `E / Click — ${verb}`;
  } else if (game.wolves.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < 260)) {
    game.prompt = 'Wolf close! Click it to swing your axe.';
  } else {
    game.prompt = '';
  }
}

// ---- loop ----
let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.shotMode) update(dt);
  renderer.render(game, now);
  drawPlacingGhost();
  frames += 1;
  if (game.shotMode && frames === 5) window.__shotReady = true;
  requestAnimationFrame(frame);
}

function drawPlacingGhost() {
  if (!game.placing || game.state !== 'playing') return;
  const ctx2 = canvas.getContext('2d');
  const p = game.player;
  const camX = Math.max(0, Math.min(CONFIG.worldWidth - canvas.width, p.x - canvas.width / 2));
  const camY = Math.max(0, Math.min(CONFIG.worldHeight - canvas.height, p.y - canvas.height / 2));
  const sx = game.mouse.worldX - camX;
  const sy = game.mouse.worldY - camY;
  ctx2.save();
  ctx2.globalAlpha = 0.6;
  ctx2.fillStyle = '#ffd23e';
  ctx2.font = 'bold 13px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText(RECIPES[game.placing].name, sx, sy - 30);
  ctx2.strokeStyle = '#ffd23e';
  ctx2.lineWidth = 2;
  ctx2.setLineDash([6, 4]);
  ctx2.beginPath();
  ctx2.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx2.stroke();
  ctx2.restore();
}

if (shotName) {
  applyShot(game, shotName);
  window.__shotReady = false;
} else {
  window.__shotReady = true;
}
// Debug handle: lets a play-tester inspect the live state from the console.
Object.defineProperty(window, '__game', { get: () => game });
requestAnimationFrame(frame);
