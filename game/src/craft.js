// Emberfall Vale — gathering, building and crafting: the loop that turns
// a bare vale into a camp that survives the night.
import { CONFIG, RECIPES } from './config.js';
import { addItem, hasItems, spendItems, takeItem } from './player.js';

const NODE_YIELD = { tree: 'wood', rock: 'stone', bush: 'berry', grass: 'fiber' };

export function nearestNode(world, x, y, maxDist = CONFIG.gatherRange) {
  let best = null;
  let bestD = maxDist;
  for (const list of [world.trees, world.rocks, world.bushes, world.grass]) {
    for (const node of list) {
      if (node.hp <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
  }
  return best;
}

// One axe swing at the nearest node. Returns a message for the toast line.
export function gather(player, world) {
  const node = nearestNode(world, player.x, player.y);
  if (!node) return null;
  node.hp -= 1;
  const item = NODE_YIELD[node.kind];
  if (node.hp <= 0) {
    addItem(player, item, node.kind === 'tree' ? 3 : node.kind === 'rock' ? 3 : node.kind === 'bush' ? 2 : 2);
    return node.kind === 'tree'
      ? 'Felled a pine. +3 wood.'
      : node.kind === 'rock'
        ? 'Broke the stone. +3 stone.'
        : node.kind === 'bush'
          ? 'Picked the bush clean. +2 berries.'
          : 'Gathered dry grass. +2 fiber.';
  }
  return node.kind === 'tree' ? 'Chop… the pine shudders.' : node.kind === 'rock' ? 'Clink… a chip flies off.' : node.kind === 'bush' ? 'Pluck… one berry.' : 'Tug… a fistful of fiber.';
}

export function makeStructure(kind, x, y) {
  return { kind, x, y, lit: kind === 'campfire', hp: 100, built: 0 };
}

export function canBuildAt(structures, x, y) {
  for (const s of structures) {
    if (Math.hypot(s.x - x, s.y - y) < 70) return false;
  }
  return true;
}

export function build(player, structures, kind, x, y) {
  const recipe = RECIPES[kind];
  if (!recipe) return 'Nothing to build.';
  if (!hasItems(player, recipe.cost)) {
    const missing = Object.entries(recipe.cost)
      .filter(([item, n]) => (player.inventory[item] ?? 0) < n)
      .map(([item, n]) => `${n - (player.inventory[item] ?? 0)} more ${item}`)
      .join(', ');
    return `Need ${missing} for a ${recipe.name}.`;
  }
  if (!canBuildAt(structures, x, y)) return 'Too close to another build.';
  spendItems(player, recipe.cost);
  structures.push(makeStructure(kind, x, y));
  return kind === 'campfire'
    ? 'Campfire lit. Its ring keeps the dark — and wolves — at bay.'
    : kind === 'fence'
      ? 'Fence raised. Wolves cannot pass it.'
      : 'Shelter built. Rest beside it to heal.';
}

export function craft(player, structures, kind) {
  const recipe = RECIPES[kind];
  if (!recipe) return null;
  if (kind === 'cooked') {
    const nearFire = structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - player.x, s.y - player.y) < 170);
    if (!nearFire) return 'Roast berries need a campfire nearby.';
  }
  if (kind === 'campfire' || kind === 'fence' || kind === 'shelter') return null; // placed, not crafted
  if (!hasItems(player, recipe.cost)) return `Need ${Object.entries(recipe.cost).map(([i, n]) => `${n} ${i}`).join(' + ')} for ${recipe.name}.`;
  spendItems(player, recipe.cost);
  if (kind === 'torch') {
    addItem(player, 'torch', 1);
    player.torchLit = true;
    return 'Torch lit. Carry the light with you.';
  }
  if (kind === 'cloak') {
    addItem(player, 'cloak', 1);
    player.hasCloak = true;
    return 'Wolfcloak sewn. Cold nights bite less now.';
  }
  addItem(player, kind, 1);
  return kind === 'bandage' ? 'Bandage rolled. Press Q to use it.' : 'Roast berries ready. Press Q to eat.';
}

export function useSelected(player) {
  const order = ['berry', 'cooked', 'bandage'];
  for (const item of order) {
    if ((player.inventory[item] ?? 0) > 0) {
      if (item === 'berry') return eatBerry(player);
      if (item === 'cooked') return eatCooked(player);
      return useBandage(player);
    }
  }
  return 'Nothing to eat or use. Gather berries first.';
}

function eatBerry(player) {
  player.inventory.berry--;
  player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.berryHunger);
  player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.berryHealth);
  player.healGlow = 0.6;
  return 'Ate a berry. Sweet, a little sour.';
}

function eatCooked(player) {
  player.inventory.cooked--;
  player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.cookedHunger);
  player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.cookedHealth);
  player.healGlow = 0.8;
  return 'Roast berries, warm from the fire. Much better.';
}

function useBandage(player) {
  player.inventory.bandage--;
  player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.bandageHealth);
  player.healGlow = 0.8;
  return 'Bandaged up. +28 health.';
}

export function toggleTorch(player) {
  if ((player.inventory.torch ?? 0) <= 0 && !player.torchLit) return 'No torch. Craft one: 2 wood + 1 fiber.';
  player.torchLit = !player.torchLit;
  return player.torchLit ? 'Torch raised.' : 'Torch lowered.';
}

export { takeItem };
