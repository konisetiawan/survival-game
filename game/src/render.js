import { COLORS, FONT, ITEM_LABELS, ITEMS, VIEW } from "./config.js";

export const SCREEN_TITLE = "title";
export const SCREEN_PLAY = "play";
export const SCREEN_OVER = "over";
export const SCREEN_PAUSE = "paused";

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const round = (ctx, x, y, w, h, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const label = (ctx, value, x, y, size = 14, color = COLORS.text, align = "left") => { ctx.font = `600 ${size}px ${FONT}`; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(value, x, y); };

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  let width = VIEW.width; let height = VIEW.height; let dpr = 1;
  function resize() {
    const box = canvas.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    width = box.width || window.innerWidth; height = box.height || window.innerHeight;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  }
  function render(state) {
    ctx.setTransform(dpr * width / VIEW.width, 0, 0, dpr * height / VIEW.height, 0, 0);
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    const cam = { x: clamp(state.player.x - VIEW.width / 2, 0, VIEW.worldWidth - VIEW.width), y: clamp(state.player.y - VIEW.height / 2, 0, VIEW.worldHeight - VIEW.height) };
    drawGround(ctx, state.world, cam);
    drawStructures(ctx, state.world, cam, state.timeOfDay);
    drawNodes(ctx, state.world, cam, state.timeOfDay);
    drawEnemies(ctx, state.enemies.enemies, cam, state.night);
    drawPlayer(ctx, state.player, cam);
    drawAtmosphere(ctx, state, cam);
    for (const f of state.floaters) { ctx.globalAlpha = clamp(f.life / 1.1, 0, 1); label(ctx, f.text, f.x - cam.x, f.y - cam.y - (1.1 - f.life) * 24, 15, "#ffe6a6", "center"); }
    ctx.globalAlpha = 1;
    drawHud(ctx, state, cam);
    drawScreen(ctx, state);
  }
  return { resize, render };
}

function drawGround(ctx, world, cam) {
  const tile = VIEW.tile;
  const x0 = Math.floor(cam.x / tile) * tile; const y0 = Math.floor(cam.y / tile) * tile;
  for (let y = y0; y < cam.y + VIEW.height + tile; y += tile) for (let x = x0; x < cam.x + VIEW.width + tile; x += tile) {
    const kind = world.surfaceAt(x + tile / 2, y + tile / 2);
    const checker = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0;
    ctx.fillStyle = kind === "water" ? (checker ? COLORS.water : "#204c58") : kind === "sand" ? (checker ? COLORS.sand : "#d2b77d") : (checker ? COLORS.grass : COLORS.grass2);
    ctx.fillRect(x - cam.x, y - cam.y, tile + 1, tile + 1);
    if (kind === "water" && checker) { ctx.strokeStyle = "#6b9b9a55"; ctx.beginPath(); ctx.moveTo(x - cam.x + 8, y - cam.y + 30); ctx.lineTo(x - cam.x + 30, y - cam.y + 30); ctx.stroke(); }
  }
}

function drawNodes(ctx, world, cam, time) {
  for (const n of world.nodes) {
    const x = n.x - cam.x; const y = n.y - cam.y;
    if (x < -50 || y < -50 || x > VIEW.width + 50 || y > VIEW.height + 50) continue;
    if (n.amount <= 0) { if (n.kind === "tree") { ctx.fillStyle = "#72543a"; ctx.fillRect(x - 8, y + 2, 16, 8); ctx.fillStyle = "#796b45"; ctx.beginPath(); ctx.ellipse(x, y + 7, 17, 5, 0, 0, 7); ctx.fill(); } continue; }
    if (n.kind === "tree") {
      ctx.fillStyle = "#58422f"; ctx.fillRect(x - 5, y + 1, 10, 20);
      ctx.fillStyle = "#234533"; ctx.beginPath(); ctx.moveTo(x, y - 35); ctx.lineTo(x - 22, y + 5); ctx.lineTo(x + 22, y + 5); ctx.fill();
      ctx.fillStyle = "#315b3d"; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x - 27, y + 15); ctx.lineTo(x + 27, y + 15); ctx.fill();
    } else if (n.kind === "rock") {
      ctx.fillStyle = "#777b70"; ctx.beginPath(); ctx.moveTo(x - 16, y + 8); ctx.lineTo(x - 11, y - 9); ctx.lineTo(x + 1, y - 17); ctx.lineTo(x + 16, y - 7); ctx.lineTo(x + 19, y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#a8aa96"; ctx.beginPath(); ctx.moveTo(x - 8, y - 7); ctx.lineTo(x + 1, y - 15); ctx.lineTo(x + 8, y - 8); ctx.fill();
    } else if (n.kind === "bush") {
      ctx.fillStyle = "#28563b"; ctx.beginPath(); ctx.arc(x - 6, y, 10, 0, 7); ctx.arc(x + 5, y - 3, 11, 0, 7); ctx.fill();
      ctx.fillStyle = "#d35245"; for (let i = 0; i < 4; i++) { const a = n.phase + i * 1.7; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 8, y + Math.sin(a) * 6, 2.4, 0, 7); ctx.fill(); }
    } else {
      ctx.strokeStyle = "#a3d2cf"; ctx.lineWidth = 2; for (let r = 5; r < 17; r += 6) { ctx.beginPath(); ctx.ellipse(x, y + Math.sin(time * 9 + n.phase) * 2, r, r * 0.42, 0, 0, 7); ctx.stroke(); }
      ctx.fillStyle = "#d4efe0"; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
    }
  }
}

function drawStructures(ctx, world, cam, time) {
  for (const s of world.structures) { const x = s.x - cam.x; const y = s.y - cam.y;
    if (s.kind === "wall") { round(ctx, x - 27, y - 9, 54, 19, 4, "#68472f"); ctx.strokeStyle = "#b07b4b"; ctx.lineWidth = 3; for (let i = -18; i <= 18; i += 12) { ctx.beginPath(); ctx.moveTo(x + i, y - 8); ctx.lineTo(x + i, y + 8); ctx.stroke(); } }
    else if (s.kind === "campfire") {
      ctx.fillStyle = "#71695a"; ctx.beginPath(); ctx.ellipse(x, y + 5, 23, 13, 0, 0, 7); ctx.fill();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.fillStyle = i % 2 ? "#99917c" : "#c2b69a"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 17, y + 5 + Math.sin(a) * 8, 4, 0, 7); ctx.fill(); }
      ctx.strokeStyle = "#553a29"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 10, y + 4); ctx.lineTo(x + 10, y - 1); ctx.moveTo(x - 9, y - 2); ctx.lineTo(x + 9, y + 4); ctx.stroke();
      const flick = Math.sin(time * 35 + s.id) * 3; ctx.fillStyle = "#f5a638"; ctx.beginPath(); ctx.moveTo(x - 8, y + 2); ctx.quadraticCurveTo(x - 13, y - 13 - flick, x, y - 21 - flick); ctx.quadraticCurveTo(x + 12, y - 10, x + 7, y + 2); ctx.fill();
      ctx.fillStyle = "#ffe18a"; ctx.beginPath(); ctx.moveTo(x - 4, y + 1); ctx.quadraticCurveTo(x - 3, y - 10 - flick, x + 2, y - 15); ctx.quadraticCurveTo(x + 8, y - 4, x + 4, y + 1); ctx.fill();
    } else { ctx.fillStyle = "#654b35"; ctx.fillRect(x - 3, y - 7, 6, 16); ctx.fillStyle = "#ff9b38"; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.quadraticCurveTo(x - 10, y - 8, x, y - 7); ctx.quadraticCurveTo(x + 9, y - 13, x, y - 20); ctx.fill(); ctx.fillStyle = "#ffe58c"; ctx.beginPath(); ctx.arc(x, y - 11, 3, 0, 7); ctx.fill(); }
  }
}

function drawPlayer(ctx, p, cam) {
  const x = p.x - cam.x; const y = p.y - cam.y;
  ctx.fillStyle = "#26352c66"; ctx.beginPath(); ctx.ellipse(x, y + 12, 13, 6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(p.facing.y, p.facing.x));
  ctx.fillStyle = "#d9c5a0"; ctx.fillRect(-12, -7, 24, 15); ctx.fillStyle = "#345d68"; ctx.fillRect(-9, -9, 18, 17);
  ctx.fillStyle = "#d8b08c"; ctx.beginPath(); ctx.arc(2, -1, 6, 0, 7); ctx.fill();
  ctx.fillStyle = "#e0c68d"; ctx.beginPath(); ctx.ellipse(1, -8, 10, 4, 0, Math.PI, 7); ctx.fill(); ctx.fillRect(-8, -11, 18, 3);
  ctx.fillStyle = "#243337"; ctx.fillRect(4, -3, 2, 2);
  if (p.swing) { ctx.strokeStyle = "#fff1b0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 35, -0.9, 0.9); ctx.stroke(); ctx.strokeStyle = "#d7d2c2"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(37, 0); ctx.stroke(); }
  ctx.restore();
  if (p.hurtFlash > 0) { ctx.globalAlpha = Math.min(0.72, p.hurtFlash * 2.4); ctx.fillStyle = "white"; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
}

function drawEnemies(ctx, enemies, cam, night) {
  for (const e of enemies) { if (e.dead) continue; const x = e.x - cam.x; const y = e.y - cam.y; if (x < -50 || y < -50 || x > VIEW.width + 50 || y > VIEW.height + 50) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(e.angle || 0);
    if (e.type === "wolf") {
      ctx.fillStyle = "#333b3d"; ctx.beginPath(); ctx.ellipse(0, 0, 19, 11, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#596367"; ctx.beginPath(); ctx.ellipse(13, -2, 9, 7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#41494b"; ctx.beginPath(); ctx.moveTo(9, -7); ctx.lineTo(12, -17); ctx.lineTo(17, -7); ctx.moveTo(18, -7); ctx.lineTo(23, -15); ctx.lineTo(24, -4); ctx.fill();
      ctx.strokeStyle = "#323839"; ctx.lineWidth = 4; for (const lx of [-10, 8]) { ctx.beginPath(); ctx.moveTo(lx, 5); ctx.lineTo(lx - 2, 13); ctx.stroke(); }
      ctx.strokeStyle = "#4b5355"; ctx.beginPath(); ctx.moveTo(-16, -1); ctx.quadraticCurveTo(-27, -13, -25, -18); ctx.stroke();
      ctx.fillStyle = "#ff2d20"; ctx.beginPath(); ctx.arc(16, -5, 2.2, 0, 7); ctx.arc(16, 1, 2.2, 0, 7); ctx.fill();
    } else {
      ctx.globalAlpha = 0.82; ctx.fillStyle = "#c8d8d0"; ctx.beginPath(); ctx.moveTo(-15, 13); ctx.quadraticCurveTo(-18, -3, -11, -15); ctx.quadraticCurveTo(0, -29, 12, -14); ctx.quadraticCurveTo(20, 2, 14, 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#718d91"; ctx.beginPath(); ctx.ellipse(1, -12, 10, 9, 0, Math.PI, 7); ctx.fill();
      ctx.fillStyle = "#a8ffff"; ctx.shadowColor = "#8ffcff"; ctx.shadowBlur = 9; ctx.beginPath(); ctx.arc(-3, -10, 2, 0, 7); ctx.arc(5, -10, 2, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    if (e.hitFlash > 0) { ctx.globalAlpha = e.type === "wolf" ? Math.min(0.45, e.hitFlash * 1.8) : Math.min(0.8, e.hitFlash * 3); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, 0, e.type === "wolf" ? 19 : 21, e.type === "wolf" ? 12 : 14, 0, 0, 7); ctx.fill(); if (e.type === "wolf") { ctx.globalAlpha = 1; ctx.fillStyle = "#ff2d20"; ctx.beginPath(); ctx.arc(16, -5, 2.2, 0, 7); ctx.arc(16, 1, 2.2, 0, 7); ctx.fill(); } }
    ctx.restore();
  }
}

function drawAtmosphere(ctx, state, cam) {
  const t = state.timeOfDay;
  const night = state.night;
  if (!night) { const dusk = Math.max(0, 1 - Math.abs(t - 0.62) / 0.15); const dawn = Math.max(0, 1 - Math.abs(t - 0.02) / 0.09); ctx.fillStyle = `rgba(230,120,57,${Math.max(dusk * 0.17, dawn * 0.13)})`; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  if (night) {
    const twilight = clamp((t - 0.6) / 0.08, 0, 1);
    ctx.fillStyle = "rgba(6,13,35," + (0.08 + twilight * 0.61) + ")"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (twilight < 1) { ctx.fillStyle = "rgba(231,108,52," + (0.28 * (1 - twilight)) + ")"; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
    for (let i = 0; i < 48; i++) { const sx = (i * 173 + 31) % VIEW.width; const sy = (i * 89 + 19) % 280; ctx.fillStyle = `rgba(235,241,215,${0.3 + (i % 4) * 0.14})`; ctx.fillRect(sx, sy, 2, 2); }
    ctx.fillStyle = "#e9e3c5"; ctx.beginPath(); ctx.arc(1070, 96, 29, 0, 7); ctx.fill(); ctx.fillStyle = "#172740"; ctx.beginPath(); ctx.arc(1083, 87, 26, 0, 7); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = "screen";
    for (const s of state.world.structures) if (s.kind === "campfire" || s.kind === "torch") { const x = s.x - cam.x; const y = s.y - cam.y; const radius = (s.kind === "campfire" ? 205 : 115) * (1 - state.rain * 0.36); const g = ctx.createRadialGradient(x, y, 4, x, y, radius); g.addColorStop(0, s.kind === "campfire" ? "rgba(255,157,66,0.55)" : "rgba(255,172,89,0.32)"); g.addColorStop(1, "rgba(255,153,65,0)"); ctx.fillStyle = g; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2); }
    ctx.restore();
  }
  if (state.rain > 0) { ctx.strokeStyle = `rgba(183,215,227,${state.rain * 0.42})`; ctx.lineWidth = 1; for (let i = 0; i < 75 * state.rain; i++) { const x = (i * 97 + state.player.x * 0.3) % VIEW.width; const y = (i * 53 + state.player.y * 0.4) % VIEW.height; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 13); ctx.stroke(); } }
  if (night) for (const e of state.embers) { ctx.globalAlpha = clamp(e.life, 0, 1); ctx.fillStyle = "#ffad58"; ctx.beginPath(); ctx.arc(e.x, e.y, 2, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  round(ctx, x, y, w, h, 12, "rgba(17,31,35,0.88)");
  ctx.strokeStyle = "#cfb98666"; ctx.lineWidth = 1; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function drawHud(ctx, state) {
  panel(ctx, 18, 16, 268, 92);
  label(ctx, "HEALTH", 31, 39, 11, "#e8c6b7");
  round(ctx, 93, 27, 178, 15, 7, "#3b302f"); round(ctx, 94, 28, 176 * clamp(state.player.health / 100, 0, 1), 13, 6, "#c64d45");
  label(ctx, `${Math.ceil(state.player.health)} / 100`, 273, 40, 11, "#f7e7d3", "right");
  label(ctx, "HUNGER", 31, 68, 11, "#ead4a6");
  round(ctx, 93, 56, 178, 15, 7, "#3b302f"); round(ctx, 94, 57, 176 * clamp(state.player.hunger / 100, 0, 1), 13, 6, "#e19a3e");
  label(ctx, `${Math.ceil(state.player.hunger)} / 100`, 273, 69, 11, "#f7e7d3", "right");
  label(ctx, `KILLS ${state.player.kills}`, 31, 94, 12, "#dfd3b6");

  panel(ctx, 1080, 16, 182, 76);
  const cx = 1117; const cy = 53; ctx.strokeStyle = "#d1bb83"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 23, 0, Math.PI * 2); ctx.stroke();
  const a = state.timeOfDay * Math.PI * 2 - Math.PI / 2; ctx.strokeStyle = state.night ? "#b6d1e7" : "#f3c765"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17); ctx.stroke();
  ctx.fillStyle = state.night ? "#cbd9e8" : "#f6c554"; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
  label(ctx, `DAY ${state.day}`, 1154, 47, 17); label(ctx, state.night ? "NIGHT" : "DAYLIGHT", 1154, 68, 11, state.night ? "#b6cee5" : "#efcc81");

  const slotW = 132; const total = slotW * ITEMS.length; const left = (VIEW.width - total) / 2;
  for (let i = 0; i < ITEMS.length; i++) {
    const item = ITEMS[i]; const x = left + i * slotW; const count = state.player.inventory[item] || 0;
    round(ctx, x + 2, 638, slotW - 5, 61, 7, item === "torch" || item === "spear" ? "#574732" : "rgba(19,34,38,0.9)");
    ctx.strokeStyle = item === "torch" || item === "spear" ? "#e7b35f" : "#8e9b8066"; ctx.lineWidth = 1; ctx.strokeRect(x + 2, 638, slotW - 5, 61);
    ctx.fillStyle = ["#9b6940", "#9ca297", "#c5c19a", "#bd5045", "#68a9ad", "#dfb96f", "#9c5141", "#f69b42", "#c4c8c0"][i];
    ctx.beginPath(); ctx.arc(x + 22, 661, 8, 0, 7); ctx.fill();
    label(ctx, ITEM_LABELS[item], x + 36, 657, 11, "#dfd8c5"); label(ctx, String(count), x + slotW - 14, 684, 17, count ? "#fff0c4" : "#92958a", "right");
  }
  round(ctx, 250, 608, 780, 23, 8, "rgba(14,27,31,0.78)");
  label(ctx, state.hint || "WASD move · E gather · Space attack · 1–4 craft · Q berry · F fish · P pause", 640, 625, 13, "#f1e5c8", "center");
  if (state.craftMessage) label(ctx, state.craftMessage, 640, 602, 13, "#ffe09a", "center");
  if (state.cooking) label(ctx, "Fish warming over the fire…", 640, 584, 12, "#ffc66a", "center");
  if (state.craftOpen) drawCraft(ctx, state);
}

function drawCraft(ctx, state) {
  panel(ctx, 400, 132, 480, 390);
  label(ctx, "MAKE CAMP", 640, 169, 24, "#f3d18d", "center");
  const entries = [["1", "Campfire", { wood: 5, stone: 3 }], ["2", "Wooden Wall", { wood: 4 }], ["3", "Torch", { wood: 2, fiber: 1 }], ["4", "Spear", { wood: 3, stone: 2 }], ["C", "Cook Fish", { fish: 1 }]];
  entries.forEach(([key, name, costs], i) => {
    const enough = Object.entries(costs).every(([k, n]) => (state.player.inventory[k] || 0) >= n);
    const cost = Object.entries(costs).map(([k, n]) => `${n} ${ITEM_LABELS[k]}`).join(" · ");
    label(ctx, key, 435, 218 + i * 52, 17, "#efbd65"); label(ctx, name, 474, 218 + i * 52, 16, enough ? "#f4e9cf" : "#a4a59a"); label(ctx, cost, 830, 218 + i * 52, 13, enough ? "#c8d7a6" : "#b27468", "right");
  });
  label(ctx, "Press a number or C · Tab to close", 640, 484, 13, "#c9c5b2", "center");
}

function drawScreen(ctx, state) {
  if (state.screen === SCREEN_PLAY) return;
  ctx.fillStyle = "rgba(8,17,22,0.76)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === SCREEN_TITLE) {
    label(ctx, "EMBER ISLE", 640, 216, 58, "#f4d18e", "center");
    label(ctx, "A sailor, a wild island, and the long dark between fires.", 640, 258, 18, "#d8e0c8", "center");
    panel(ctx, 330, 300, 620, 198);
    label(ctx, "Gather wood, stone, berries and fish by day.", 640, 341, 17, "#f1e5c8", "center");
    label(ctx, "Build light and walls before wolves come at night.", 640, 374, 17, "#f1e5c8", "center");
    label(ctx, "WASD move · Shift sprint · E gather · Space / click attack", 640, 414, 14, "#cbd5c1", "center");
    label(ctx, "1–4 craft · C cook · Q berry · F fish · M mute · P pause", 640, 442, 14, "#cbd5c1", "center");
    label(ctx, "PRESS ENTER TO SET SAIL", 640, 546, 20, "#ffd077", "center");
    label(ctx, `BEST: ${state.best} DAYS`, 640, 584, 13, "#d8c7a3", "center");
  } else if (state.screen === SCREEN_PAUSE) {
    label(ctx, "PAUSED", 640, 318, 48, "#f4d18e", "center"); label(ctx, "Press P or Enter to return to the island", 640, 367, 18, "#e4e0d0", "center");
  } else {
    label(ctx, "LOST TO THE ISLAND", 640, 260, 42, "#e99a76", "center");
    label(ctx, `Days survived: ${state.stats.days}`, 640, 321, 20, "#f1e5c8", "center");
    label(ctx, `Resources gathered: ${state.stats.gathered}    ·    Wolves defeated: ${state.stats.kills}`, 640, 360, 17, "#d9d4c3", "center");
    label(ctx, "PRESS ENTER TO TRY AGAIN", 640, 428, 19, "#ffd077", "center");
  }
}
