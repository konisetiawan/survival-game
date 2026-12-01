import { GATHER, ITEM_LABELS, ITEMS, PLAYER } from "./config.js";

export function createPlayer(x, y) {
  const inventory = Object.fromEntries(ITEMS.map((name) => [name, 0]));
  return { x, y, facing: { x: 1, y: 0 }, health: 100, hunger: 100, inventory,
    attackCooldown: 0, swing: null, hurtFlash: 0, invulnerable: 0, resourcesGathered: 0, kills: 0,
    moveSpeed: PLAYER.speed, footsteps: 0 };
}

export function movePlayer(player, held, world, dt) {
  let dx = Number(held.right) - Number(held.left);
  let dy = Number(held.down) - Number(held.up);
  const magnitude = Math.hypot(dx, dy);
  if (magnitude > 0) {
    dx /= magnitude; dy /= magnitude;
    player.facing = { x: dx, y: dy };
    const speed = player.moveSpeed * (held.sprint ? PLAYER.sprint : 1);
    const nx = player.x + dx * speed * dt;
    const ny = player.y + dy * speed * dt;
    if (world.isWalkable(nx, player.y, PLAYER.radius, "player")) player.x = nx;
    if (world.isWalkable(player.x, ny, PLAYER.radius, "player")) player.y = ny;
    player.footsteps += dt * (held.sprint ? 1.8 : 1);
    return held.sprint;
  }
  return false;
}

export function updatePlayer(player, dt, sprinting) {
  player.hunger = Math.max(0, player.hunger - (PLAYER.hungerDrain + (sprinting ? PLAYER.sprintDrain : 0)) * dt);
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  if (player.swing) {
    player.swing.time -= dt;
    if (player.swing.time <= 0) player.swing = null;
  }
  if (player.hunger > 60 && player.health < 100) player.health = Math.min(100, player.health + PLAYER.regen * dt);
  if (player.hunger <= 0) player.health = Math.max(0, player.health - 2.2 * dt);
}

export function gatherAt(player, world, day) {
  const node = world.nearestNode(player.x, player.y, GATHER.range);
  if (!node) return { ok: false, message: "Move closer to gather" };
  const yields = GATHER[node.kind];
  if (!yields) return { ok: false, message: "Nothing to gather here" };
  for (const [item, amount] of Object.entries(yields)) {
    const take = Math.min(amount, node.amount);
    player.inventory[item] += take;
    player.resourcesGathered += take;
  }
  node.amount = Math.max(0, node.amount - 1);
  if (node.amount === 0) node.regrowDay = day + 1;
  const item = Object.keys(yields)[0];
  const amount = yields[item];
  return { ok: true, item, amount, node, message: `+${amount} ${ITEM_LABELS[item]}` };
}

export function eatFood(player, item) {
  if (!player.inventory[item]) return { ok: false, message: "None in pack" };
  player.inventory[item] -= 1;
  if (item === "berry") { player.hunger = Math.min(100, player.hunger + 10); return { ok: true, message: "Berry +10 hunger" }; }
  if (item === "cookedFish") { player.hunger = Math.min(100, player.hunger + 35); player.health = Math.min(100, player.health + 5); return { ok: true, message: "Warm meal +35 hunger, +5 health" }; }
  if (item === "meat") { player.hunger = Math.min(100, player.hunger + 14); return { ok: true, message: "Meat +14 hunger" }; }
  player.inventory[item] += 1;
  return { ok: false, message: "That cannot be eaten" };
}

export function beginAttack(player) {
  if (player.attackCooldown > 0) return false;
  player.attackCooldown = PLAYER.attackCooldown;
  player.swing = { time: 0.24, duration: 0.24, hitIds: new Set() };
  return true;
}

export function resolveAttack(player, enemies) {
  if (!player.swing) return [];
  const reach = PLAYER.attackReach + (player.inventory.spear > 0 ? 22 : 0);
  const damage = PLAYER.damage + (player.inventory.spear > 0 ? 24 : 0);
  const hits = [];
  for (const enemy of enemies) {
    if (enemy.dead || player.swing.hitIds.has(enemy.id)) continue;
    const dx = enemy.x - player.x; const dy = enemy.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > reach + enemy.radius || d < 0.001) continue;
    const facingDot = (dx / d) * player.facing.x + (dy / d) * player.facing.y;
    if (facingDot < Math.cos(PLAYER.attackArc / 2)) continue;
    enemy.health -= damage;
    enemy.hitFlash = 0.24;
    enemy.knockX = (dx / d) * (player.inventory.spear > 0 ? 205 : 150);
    enemy.knockY = (dy / d) * (player.inventory.spear > 0 ? 205 : 150);
    player.swing.hitIds.add(enemy.id);
    hits.push({ enemy, killed: enemy.health <= 0, damage });
  }
  return hits;
}
