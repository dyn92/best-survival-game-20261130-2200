// Emberfall Vale — staged scenes for screenshots. A shot sets the clock,
// the player, the camp and the wolves to fixed values, so the picture is
// the game itself, framed at its best, and renders the same every time.
// ?shot=start|gather|night|dawn&seed=7
import { CONFIG } from './config.js';
import { makeStructure } from './craft.js';
import { makeWolf } from './wolves.js';

function placeCamp(game, withShelter) {
  const p = game.player;
  const fire = makeStructure('campfire', p.x + 150, p.y + 60);
  game.structures.push(fire);
  game.structures.push(makeStructure('fence', p.x + 90, p.y + 150));
  game.structures.push(makeStructure('fence', p.x + 210, p.y + 150));
  game.structures.push(makeStructure('fence', p.x + 90, p.y - 40));
  game.structures.push(makeStructure('fence', p.x + 210, p.y - 40));
  if (withShelter) game.structures.push(makeStructure('shelter', p.x - 170, p.y + 90));
  return fire;
}

function stock(game, items) {
  for (const [item, n] of Object.entries(items)) game.player.inventory[item] = n;
}

export function applyShot(game, name) {
  const p = game.player;
  game.state = 'playing';
  game.shotMode = true;
  if (name === 'start') {
    // Cover: bright morning, axe mid-swing at a pine, camp already lit,
    // a wolf watching from the treeline — everything the game is, at once.
    game.day = 1;
    game.dayFraction = 0.32;
    game.score = 12;
    p.x = 950;
    p.y = 700;
    p.facing = 1;
    p.axeSwing = 0.2;
    stock(game, { wood: 6, stone: 4, berry: 3, fiber: 2, pelt: 0, torch: 1, bandage: 1, cloak: 0, cooked: 0 });
    p.torchLit = false;
    placeCamp(game, false);
    const w = makeWolf(1560, 760);
    w.state = 'stalk';
    game.wolves.push(w);
    game.toast = 'Day 1 — gather wood and stone before dusk';
    game.toastT = 99;
  } else if (name === 'gather') {
    // Morning forage: berry bush, full pack, shelter standing.
    game.day = 1;
    game.dayFraction = 0.14;
    game.score = 24;
    p.x = 900;
    p.y = 1150;
    p.facing = -1;
    stock(game, { wood: 11, stone: 7, berry: 6, fiber: 5, pelt: 1, torch: 1, bandage: 2, cloak: 0, cooked: 1 });
    placeCamp(game, true);
    game.toast = 'Berries gathered — hunger is a number you can beat';
    game.toastT = 99;
  } else if (name === 'night') {
    // Night hunt: firelight, torch up, two wolves closing in.
    game.day = 1;
    game.dayFraction = 0.72;
    game.score = 31;
    game.wolvesSlain = 1;
    p.x = 1000;
    p.y = 800;
    p.facing = 1;
    p.health = 78;
    p.hunger = 61;
    p.torchLit = true;
    stock(game, { wood: 4, stone: 2, berry: 2, fiber: 3, pelt: 2, torch: 1, bandage: 1, cloak: 0, cooked: 0 });
    placeCamp(game, true);
    const w1 = makeWolf(1250, 690);
    w1.state = 'chase';
    w1.growl = 99;
    const w2 = makeWolf(830, 950);
    w2.state = 'chase';
    game.wolves.push(w1, w2);
    game.toast = 'Night — stay in the firelight!';
    game.toastT = 99;
  } else if (name === 'dawn') {
    // Dawn of day 2: the hunt is over, the camp stands, the sun returns.
    game.day = 2;
    game.dayFraction = 0.985;
    game.score = 48;
    game.wolvesSlain = 2;
    p.x = 950;
    p.y = 750;
    p.facing = 1;
    p.health = 92;
    p.hunger = 74;
    stock(game, { wood: 9, stone: 5, berry: 4, fiber: 4, pelt: 3, torch: 1, bandage: 1, cloak: 1, cooked: 2 });
    p.hasCloak = true;
    placeCamp(game, true);
    game.toast = 'You survived the night — Day 2 begins';
    game.toastT = 99;
  }
  // Face the camera: keep the player near the middle of the world so the
  // view is full of vale, not border.
  p.x = Math.max(700, Math.min(1900, p.x));
  p.y = Math.max(500, Math.min(1400, p.y));
}

export const SHOT_NAMES = ['start', 'gather', 'night', 'dawn'];
