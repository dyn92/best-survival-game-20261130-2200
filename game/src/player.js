// Emberfall Vale — the forager: movement, health, hunger, inventory.
import { CONFIG, ITEMS } from './config.js';

export function makePlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: 1, // -1 left, 1 right
    moving: false,
    running: false,
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    dead: false,
    axeSwing: 0, // seconds left of the swing animation
    axeCooldown: 0,
    hurtFlash: 0,
    healGlow: 0,
    // Eight small slots; the whole inventory is meant to be read at a glance.
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0, pelt: 0, torch: 0, bandage: 0, cloak: 0, cooked: 0 },
    selected: 'wood',
    torchLit: false,
    hasCloak: false,
  };
}

export function inventoryCount(player) {
  return Object.values(player.inventory).reduce((a, b) => a + b, 0);
}

export function addItem(player, item, n = 1) {
  if (!(item in player.inventory)) return;
  player.inventory[item] += n;
}

export function takeItem(player, item, n = 1) {
  if ((player.inventory[item] ?? 0) < n) return false;
  player.inventory[item] -= n;
  return true;
}

export function hasItems(player, cost) {
  return Object.entries(cost).every(([item, n]) => (player.inventory[item] ?? 0) >= n);
}

export function spendItems(player, cost) {
  if (!hasItems(player, cost)) return false;
  for (const [item, n] of Object.entries(cost)) player.inventory[item] -= n;
  return true;
}

export function eat(player, item) {
  if (item === 'berry' && player.inventory.berry > 0) {
    player.inventory.berry--;
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.berryHunger);
    player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.berryHealth);
    player.healGlow = 0.6;
    return 'Ate a berry. Sweet, a little sour.';
  }
  if (item === 'cooked' && player.inventory.cooked > 0) {
    player.inventory.cooked--;
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.cookedHunger);
    player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.cookedHealth);
    player.healGlow = 0.8;
    return 'Roast berries, warm from the fire. Much better.';
  }
  if (item === 'bandage' && player.inventory.bandage > 0) {
    player.inventory.bandage--;
    player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.bandageHealth);
    player.healGlow = 0.8;
    return 'Bandaged up. +28 health.';
  }
  return null;
}

export function hurtPlayer(player, amount, fromX, fromY) {
  if (player.dead) return;
  player.health -= amount;
  player.hurtFlash = 0.5;
  // Knockback away from the bite.
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  player.x += (dx / len) * 26;
  player.y += (dy / len) * 26;
  if (player.health <= 0) {
    player.health = 0;
    player.dead = true;
  }
}

// Per-frame needs: movement, hunger, starvation, healing near shelter/fire.
export function updatePlayer(player, input, dt, night, nearFire, nearShelter) {
  if (player.dead) return;
  const speed = CONFIG.playerSpeed * (input.run ? CONFIG.playerRunMultiplier : 1);
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  player.running = input.run && len > 0;
  if (len > 0) {
    player.x += (mx / len) * speed * dt;
    player.y += (my / len) * speed * dt;
    if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
  }
  player.x = Math.max(30, Math.min(CONFIG.worldWidth - 30, player.x));
  player.y = Math.max(30, Math.min(CONFIG.worldHeight - 30, player.y));

  let drain = CONFIG.hungerDrainPerSec;
  if (player.running) drain += CONFIG.hungerRunExtra;
  if (night) drain += CONFIG.hungerNightExtra * (player.hasCloak ? 0.4 : 1);
  player.hunger -= drain * dt;
  if (player.hunger <= 0) {
    player.hunger = 0;
    player.health -= CONFIG.starveDamagePerSec * dt;
    if (player.health <= 0) {
      player.health = 0;
      player.dead = true;
    }
  }
  if (nearFire) player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.campfireHealPerSec * dt);
  if (nearShelter) player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.shelterHealPerSec * dt);

  if (player.axeCooldown > 0) player.axeCooldown -= dt;
  if (player.axeSwing > 0) player.axeSwing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.healGlow > 0) player.healGlow -= dt;
}

export function itemName(item) {
  return ITEMS[item]?.name ?? item;
}
