// Emberfall Vale — tuning constants. One clear job: every number the game
// balances on lives here, so a tweak never means hunting through logic.
export const CONFIG = {
  worldWidth: 2600,
  worldHeight: 1900,
  // One full day lasts this long in real seconds; night is the dangerous half.
  dayLengthSec: 150,
  // Fraction of the day that is night (0.42 .. 0.92 of the cycle).
  nightStart: 0.55,
  nightEnd: 0.95,
  daysToWin: 5,

  playerRadius: 16,
  playerSpeed: 175,
  playerRunMultiplier: 1.45,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  // Hunger lost per second; running and night cost more.
  hungerDrainPerSec: 0.55,
  hungerRunExtra: 0.35,
  hungerNightExtra: 0.25,
  starveDamagePerSec: 3,
  campfireHealPerSec: 2.5,
  shelterHealPerSec: 4,

  axeDamage: 25,
  axeRange: 62,
  axeArc: 1.9,
  axeCooldownSec: 0.45,

  wolfHealth: 50,
  wolfSpeed: 118,
  wolfNightSpeed: 138,
  wolfDamage: 9,
  wolfBiteCooldownSec: 1.1,
  wolfSight: 520,
  wolfAttackRange: 30,
  // Wolves keep this distance from a lit campfire.
  wolfCampfireFear: 150,
  // Wolves keep this distance from a lit torch carried by the player.
  wolfTorchFear: 110,
  // How many wolves may hunt at once.
  wolfMaxAlive: 4,

  gatherRange: 74,
  treeHits: 3,
  rockHits: 4,
  bushHits: 2,
  grassHits: 1,

  // Eating restores this much hunger / health.
  berryHunger: 22,
  berryHealth: 4,
  cookedHunger: 38,
  cookedHealth: 10,
  bandageHealth: 28,

  // View size the game is designed around (screenshots are 1280x720).
  viewWidth: 1280,
  viewHeight: 720,
};

// Recipes: what gathering and crafting cost, and what they give.
export const RECIPES = {
  campfire: { name: 'Campfire', cost: { wood: 5, stone: 2 }, desc: 'Light, warmth, wolves keep away' },
  fence: { name: 'Fence', cost: { wood: 3 }, desc: 'Blocks wolves' },
  shelter: { name: 'Shelter', cost: { wood: 8, stone: 4 }, desc: 'Rest here to heal fast' },
  torch: { name: 'Torch', cost: { wood: 2, fiber: 1 }, desc: 'Carried light, scares wolves' },
  bandage: { name: 'Bandage', cost: { fiber: 2 }, desc: 'Heal 28 health' },
  cloak: { name: 'Wolfcloak', cost: { pelt: 3, fiber: 2 }, desc: 'Warm: hunger drains slower at night' },
  cooked: { name: 'Roast Berries', cost: { berry: 2 }, desc: 'Cooked at a campfire, fills you up' },
};

export const ITEMS = {
  wood: { name: 'Wood', color: '#a4713e', icon: '🪵' },
  stone: { name: 'Stone', color: '#9aa3ad', icon: '🪨' },
  berry: { name: 'Berry', color: '#d84a6b', icon: '🫐' },
  fiber: { name: 'Fiber', color: '#c9b458', icon: '🌾' },
  pelt: { name: 'Pelt', color: '#6b5a8a', icon: '🦴' },
  torch: { name: 'Torch', color: '#ff9a2a', icon: '🔥' },
  bandage: { name: 'Bandage', color: '#e8e4d8', icon: '🩹' },
  cloak: { name: 'Wolfcloak', color: '#7a6a9a', icon: '🧥' },
  cooked: { name: 'Roast', color: '#e07840', icon: '🍢' },
};
