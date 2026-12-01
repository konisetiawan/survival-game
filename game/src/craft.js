import { RECIPES } from "./config.js";

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const hasCosts = (inventory, costs) => Object.entries(costs).every(([item, amount]) => inventory[item] >= amount);
const pay = (inventory, costs) => { for (const [item, amount] of Object.entries(costs)) inventory[item] -= amount; };

function nearbyFire(world, player, range = 90) {
  return world.structures.find((s) => s.kind === "campfire" && s.lit && distance(s, player) <= range) ?? null;
}

function placementPoint(player, world) {
  for (const offset of [42, 58, 76]) {
    const x = player.x + player.facing.x * offset;
    const y = player.y + player.facing.y * offset;
    if (world.isWalkable(x, y, 20, "player")) return { x, y };
  }
  return null;
}

export function craftRecipe(player, world, recipeKey) {
  const recipe = RECIPES[recipeKey];
  if (!recipe) return { ok: false, message: "Unknown recipe" };
  if (!hasCosts(player.inventory, recipe.costs)) return { ok: false, message: `Need ${Object.entries(recipe.costs).map(([k, n]) => `${n} ${k}`).join(" + ")}` };
  if (recipeKey === "cookedFish") {
    const fire = nearbyFire(world, player);
    if (!fire) return { ok: false, message: "Cook beside a campfire" };
    pay(player.inventory, recipe.costs);
    player.inventory.cookedFish += 1;
    fire.cooking = (fire.cooking ?? 0) + 1;
    fire.cookTimer = 0.9;
    return { ok: true, message: "Fish cooked: warm food ready", structure: fire };
  }
  if (recipeKey === "spear" && player.inventory.spear > 0) return { ok: false, message: "Spear already equipped" };
  if (recipeKey === "spear") {
    pay(player.inventory, recipe.costs);
    player.inventory.spear = 1;
    return { ok: true, message: "Spear ready: longer reach, harder hits" };
  }
  const at = placementPoint(player, world);
  if (!at) return { ok: false, message: "No room to build here" };
  if (recipeKey !== "spear") {
    const kind = recipeKey === "campfire" ? "campfire" : recipeKey === "wall" ? "wall" : "torch";
    const structure = world.place(kind, at.x, at.y, { lit: kind !== "wall", phase: 0, cooking: 0, cookTimer: 0 });
    if (!structure) return { ok: false, message: "Build on solid ground" };
    pay(player.inventory, recipe.costs);
    if (kind === "torch") player.inventory.torch += 1;
    return { ok: true, message: `${recipe.label} built`, structure };
  }
}

export function cookNearby(player, world) { return craftRecipe(player, world, "cookedFish"); }
export function isNearCampfire(player, world, range = 90) { return Boolean(nearbyFire(world, player, range)); }
