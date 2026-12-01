import { ENEMIES, SPAWN } from "./config.js";

export function createEnemySystem(random) {
  return { random, enemies: [], nextId: 1, dayTimer: 6, nightTimer: 8, wraithTimer: 13, wasNight: false };
}

function addEnemy(system, type, x, y, night) {
  const stats = type === "wraith" ? ENEMIES.wraith : night ? ENEMIES.wolfNight : ENEMIES.wolfDay;
  system.enemies.push({ id: system.nextId++, type, x, y, health: stats.health, maxHealth: stats.health, radius: type === "wraith" ? 15 : 17, speed: stats.speed, damage: stats.damage, biteRange: stats.range, cooldownMax: stats.cooldown, sight: stats.sight, attackCooldown: system.random.next() * 0.7, hitFlash: 0, knockX: 0, knockY: 0, angle: 0, dead: false });
}

function spawnNear(system, world, player, type, night) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const angle = system.random.next() * Math.PI * 2;
    const radius = 330 + system.random.next() * 200;
    const x = player.x + Math.cos(angle) * radius;
    const y = player.y + Math.sin(angle) * radius;
    if (world.isWalkable(x, y, 18, type === "wraith" ? "wraith" : "wolf")) { addEnemy(system, type, x, y, night); return; }
  }
  const p = world.point(0.48, 0.78);
  addEnemy(system, type, p.x, p.y, night);
}

export function updateEnemies(system, world, player, dt, night) {
  const events = { hits: [], died: [] };
  if (night !== system.wasNight) {
    system.wasNight = night;
    if (night) { system.nightTimer = 5; system.wraithTimer = 10; }
    else {
      for (const enemy of system.enemies) if (enemy.type === "wraith") enemy.dead = true;
    }
  }
  if (night) {
    system.nightTimer -= dt; system.wraithTimer -= dt;
    if (system.nightTimer <= 0 && system.enemies.length < SPAWN.maxEnemies) {
      const count = system.random.int(SPAWN.packMin, SPAWN.packMax);
      for (let i = 0; i < count && system.enemies.length < SPAWN.maxEnemies; i += 1) spawnNear(system, world, player, "wolf", true);
      system.nightTimer += SPAWN.nightPackEvery;
    }
    if (system.wraithTimer <= 0 && system.enemies.length < SPAWN.maxEnemies) {
      spawnNear(system, world, player, "wraith", true);
      system.wraithTimer += SPAWN.wraithEvery;
    }
  } else {
    system.dayTimer -= dt;
    if (system.dayTimer <= 0 && system.enemies.length < 3) {
      const count = system.random.int(1, 2);
      for (let i = 0; i < count; i += 1) spawnNear(system, world, player, "wolf", false);
      system.dayTimer += SPAWN.dayWolfEvery;
    }
  }

  const live = system.enemies.filter((enemy) => !enemy.dead);
  for (const enemy of live) {
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
    enemy.knockX *= Math.max(0, 1 - dt * 7); enemy.knockY *= Math.max(0, 1 - dt * 7);
    if (enemy.health <= 0) { enemy.dead = true; events.died.push(enemy); continue; }
    const dx = player.x - enemy.x; const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    enemy.angle = Math.atan2(dy, dx);
    let ax = 0; let ay = 0;
    if (distance < enemy.sight) { ax = dx / distance; ay = dy / distance; }
    let repelX = 0; let repelY = 0;
    if (enemy.type === "wolf") {
      for (const fire of world.structures) {
        if (fire.kind !== "campfire") continue;
        const fx = enemy.x - fire.x; const fy = enemy.y - fire.y; const fd = Math.hypot(fx, fy);
        if (fd > 0 && fd < 160) { repelX += fx / fd * 2.3; repelY += fy / fd * 2.3; }
      }
    }
    let sepX = 0; let sepY = 0;
    for (const other of live) {
      if (other === enemy) continue;
      const sx = enemy.x - other.x; const sy = enemy.y - other.y; const sd = Math.hypot(sx, sy);
      if (sd > 0 && sd < 44) { sepX += sx / sd * (44 - sd) / 44; sepY += sy / sd * (44 - sd) / 44; }
    }
    let vx = ax + repelX + sepX * 0.8; let vy = ay + repelY + sepY * 0.8;
    const length = Math.hypot(vx, vy) || 1; vx /= length; vy /= length;
    if (distance > enemy.biteRange * 0.82 || (repelX !== 0 || repelY !== 0)) {
      const step = enemy.speed * dt;
      const nx = enemy.x + vx * step + enemy.knockX * dt;
      const ny = enemy.y + vy * step + enemy.knockY * dt;
      if (world.isWalkable(nx, enemy.y, enemy.radius, enemy.type === "wolf" ? "wolf" : "wraith")) enemy.x = nx;
      if (world.isWalkable(enemy.x, ny, enemy.radius, enemy.type === "wolf" ? "wolf" : "wraith")) enemy.y = ny;
    }
    if (distance <= enemy.biteRange + 7 && enemy.attackCooldown <= 0 && player.invulnerable <= 0) {
      player.health = Math.max(0, player.health - enemy.damage);
      player.hurtFlash = 0.3; player.invulnerable = 0.62;
      player.x += (dx / distance) * 10; player.y += (dy / distance) * 10;
      enemy.attackCooldown = enemy.cooldownMax;
      events.hits.push({ enemy, damage: enemy.damage });
    }
  }
  return events;
}
