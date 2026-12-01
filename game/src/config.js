// EMBER ISLE tuning lives here so the simulation and renderer share one vocabulary.
export const VIEW = { width: 1280, height: 720, tile: 48, worldWidth: 2200, worldHeight: 1600 };
export const STEP = 1 / 60;
export const DAY_SECONDS = 90;
export const NIGHT_SECONDS = 60;
export const CYCLE_SECONDS = DAY_SECONDS + NIGHT_SECONDS;
export const PLAYER = { speed: 175, sprint: 1.62, radius: 13, maxHealth: 100, hungerDrain: 0.48, sprintDrain: 0.72, regen: 1.8, attackCooldown: 0.42, attackReach: 54, attackArc: 1.45, damage: 24 };
export const GATHER = { range: 58, tree: { wood: 3, fiber: 1 }, rock: { stone: 3 }, bush: { berry: 2, fiber: 1 }, fishing: { fish: 1 } };
export const RECIPES = {
  campfire: { label: "Campfire", costs: { wood: 5, stone: 3 } },
  wall: { label: "Wooden Wall", costs: { wood: 4 } },
  torch: { label: "Torch", costs: { wood: 2, fiber: 1 } },
  spear: { label: "Spear", costs: { wood: 3, stone: 2 } },
  cookedFish: { label: "Cooked Fish", costs: { fish: 1 } },
};
export const ENEMIES = {
  wolfDay: { speed: 48, health: 44, damage: 12, range: 27, cooldown: 1.45, sight: 310 },
  wolfNight: { speed: 78, health: 54, damage: 12, range: 29, cooldown: 1.05, sight: 470 },
  wraith: { speed: 94, health: 38, damage: 18, range: 28, cooldown: 1.15, sight: 540 },
};
export const SPAWN = { dayWolfEvery: 23, nightPackEvery: 17, packMin: 3, packMax: 5, wraithEvery: 24, maxEnemies: 16 };
export const ITEMS = ["wood", "stone", "fiber", "berry", "fish", "cookedFish", "meat", "torch", "spear"];
export const ITEM_LABELS = { wood: "Wood", stone: "Stone", fiber: "Fiber", berry: "Berries", fish: "Fish", cookedFish: "Cooked Fish", meat: "Meat", torch: "Torch", spear: "Spear" };
export const COLORS = { grass: "#3f6843", grass2: "#47754a", sand: "#c5a66c", water: "#183f4c", text: "#f4e9cf", panel: "#17252b" };
export const FONT = "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
