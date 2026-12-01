import { CYCLE_SECONDS, DAY_SECONDS, STEP, VIEW } from "./config.js";
import { createRandom, hashSeed } from "./random.js";
import { createWorld } from "./world.js";
import { createPlayer, movePlayer, updatePlayer, gatherAt, eatFood, beginAttack, resolveAttack } from "./player.js";
import { createEnemySystem, updateEnemies } from "./enemies.js";
import { craftRecipe, cookNearby } from "./craft.js";
import { createAudio } from "./audio.js";
import { createInput } from "./input.js";
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_PAUSE } from "./render.js";
import { stageShot } from "./shots.js";

const canvas = document.querySelector("#game");
const status = document.querySelector("#status");
const renderer = createRenderer(canvas); const input = createInput(canvas); const audio = createAudio();
const params = new URLSearchParams(location.search);
const seedValue = params.get("seed") ?? 20261130;
const shot = Number(params.get("shot") || 0);
const manual = { berry: false, fish: false, craft: false };
let state; let lastStatus = "";

function bestDays() { try { return Number(localStorage.getItem("ember-isle-best") || 0); } catch { return 0; } }
function makeState(screen = SCREEN_TITLE, best = bestDays()) {
  const random = createRandom(hashSeed(seedValue)); const world = createWorld(random, seedValue);
  const player = createPlayer(VIEW.worldWidth / 2, VIEW.worldHeight / 2);
  return { world, player, enemies: createEnemySystem(random), day: 1, timeOfDay: 0, night: false, rain: 0, embers: [], floaters: [], hint: "Gather wood and stone — build a campfire before night", screen, craftOpen: false, craftMessage: "", cooking: false, muted: audio.muted, best, stats: { days: 1, gathered: 0, kills: 0 }, random, rainTimer: random.int(35, 58), rainLeft: 0, rainTarget: 0, emberTimer: 0.2,
    setWorld(value) { this.world = value; }, setPlayer(value) { this.player = value; }, setEnemies(value) { this.enemies = value; } };
}
state = makeState();

window.addEventListener("keydown", (event) => {
  if (event.code === "KeyQ" && !event.repeat) { manual.berry = true; event.preventDefault(); }
  if (event.code === "KeyF" && !event.repeat) { manual.fish = true; event.preventDefault(); }
  if (event.code === "Tab" && !event.repeat) { manual.craft = true; event.preventDefault(); }
});
canvas.addEventListener("pointerdown", () => audio.unlock());
window.addEventListener("resize", () => { renderer.resize(); renderer.render(state); });
renderer.resize();

function floater(text, x = state.player.x, y = state.player.y - 24) { state.floaters.push({ text, x, y, life: 1.1 }); }
function tell(text) { state.craftMessage = text; state.messageTime = 2.2; }
function startRun() { const best = state.best; state = makeState(SCREEN_PLAY, best); input.clear(); audio.unlock(); lastStatus = ""; }
function eat(item) { const result = eatFood(state.player, item); tell(result.message); if (result.ok) audio.pickup(); }
function doCraft(key) { const result = key === "cookedFish" ? cookNearby(state.player, state.world) : craftRecipe(state.player, state.world, key); tell(result.message); if (result.ok) { audio.craft(); state.craftOpen = true; } }

function update(dt) {
  const pressed = input.takePressed(); const pointerAttack = input.takePointerAttack();
  if (manual.craft) { state.craftOpen = !state.craftOpen; manual.craft = false; }
  if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) { if (pressed.start) startRun(); return; }
  if (state.screen === SCREEN_PAUSE) { if (pressed.pause || pressed.start) { state.screen = SCREEN_PLAY; input.clear(); } return; }
  if (pressed.pause) { state.screen = SCREEN_PAUSE; input.clear(); return; }
  if (pressed.mute) state.muted = audio.toggleMute();

  const wasNight = state.night;
  const sprinting = movePlayer(state.player, input.held, state.world, dt);
  updatePlayer(state.player, dt, sprinting);
  if (pressed.gather) {
    const result = gatherAt(state.player, state.world, state.day); tell(result.message);
    if (result.ok) { floater(result.message, result.node.x, result.node.y - 22); audio.pickup(); if (result.node.kind === "tree") audio.chop(); }
  }
  if (pressed.craft1) doCraft("campfire"); if (pressed.craft2) doCraft("wall");
  if (pressed.craft3) doCraft("torch"); if (pressed.craft4) doCraft("spear");
  if (pressed.cook) doCraft("cookedFish");
  if (manual.berry) { eat("berry"); manual.berry = false; }
  if (manual.fish) { eat("cookedFish"); manual.fish = false; }
  if ((pressed.attack || pointerAttack) && beginAttack(state.player)) audio.chop();
  resolveAttack(state.player, state.enemies.enemies);

  state.timeOfDay += dt / CYCLE_SECONDS;
  if (state.timeOfDay >= 1) { state.timeOfDay -= 1; state.day += 1; state.world.regrowAtDawn(state.day); }
  state.night = state.timeOfDay >= DAY_SECONDS / CYCLE_SECONDS;
  if (!wasNight && state.night) audio.howl();
  const enemyEvents = updateEnemies(state.enemies, state.world, state.player, dt, state.night);
  for (const enemy of enemyEvents.died) {
    if (enemy.type === "wolf") { state.player.inventory.meat += 1; state.player.kills += 1; floater("+1 Meat", enemy.x, enemy.y - 18); audio.pickup(); }
    else floater("Wraith fades", enemy.x, enemy.y - 18);
  }
  state.enemies.enemies = state.enemies.enemies.filter((enemy) => !enemy.dead);
  if (enemyEvents.hits.length) audio.hurt();

  state.rainTimer -= dt;
  if (state.rainTimer <= 0 && state.rainLeft <= 0) { state.rainLeft = 6 + state.random.next() * 12; state.rainTarget = 0.35 + state.random.next() * 0.65; state.rainTimer = 42 + state.random.next() * 68; }
  if (state.rainLeft > 0) state.rainLeft -= dt;
  const targetRain = state.rainLeft > 0 ? state.rainTarget : 0;
  state.rain += Math.sign(targetRain - state.rain) * Math.min(Math.abs(targetRain - state.rain), dt * 0.55);
  for (const s of state.world.structures) if (s.kind === "campfire" && s.cookTimer > 0) s.cookTimer = Math.max(0, s.cookTimer - dt);
  state.cooking = state.world.structures.some((s) => s.kind === "campfire" && s.cookTimer > 0);

  state.emberTimer -= dt;
  if (state.night && state.emberTimer <= 0) { state.embers.push({ x: state.random.next() * VIEW.width, y: VIEW.height * 0.4 + state.random.next() * VIEW.height * 0.6, life: 0.7 + state.random.next() * 0.6 }); state.emberTimer = 0.16 + state.random.next() * 0.25; }
  for (const e of state.embers) { e.y -= dt * 17; e.x += Math.sin(e.y * 0.04) * dt * 7; e.life -= dt * 0.45; }
  state.embers = state.embers.filter((e) => e.life > 0);
  for (const f of state.floaters) { f.life -= dt; f.y -= dt * 10; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.messageTime = Math.max(0, (state.messageTime || 0) - dt); if (!state.messageTime) state.craftMessage = "";
  state.hint = state.player.hunger < 25 ? "Eat berries (Q) or cook fish (C) at a campfire" : state.night ? "Stay near the fire — wolves hunt at night" : state.day === 1 ? "Gather wood and stone — build a campfire before night" : "Gather, build, and prepare before darkness returns";
  state.stats = { days: state.day, gathered: state.player.resourcesGathered, kills: state.player.kills };
  audio.update(dt, state.world, state.player);
  if (state.player.health <= 0) {
    state.screen = SCREEN_OVER; state.best = Math.max(state.best, state.day);
    try { localStorage.setItem("ember-isle-best", String(state.best)); } catch { /* storage may be disabled */ }
  }
}

function frame(now) {
  const elapsed = Math.min(0.25, Math.max(0, (now - (frame.last || now)) / 1000)); frame.last = now; frame.accumulator = (frame.accumulator || 0) + elapsed;
  while (frame.accumulator >= STEP) { update(STEP); frame.accumulator -= STEP; }
  state.muted = audio.muted;
  const announcement = state.screen === SCREEN_PLAY ? state.hint : state.screen === SCREEN_TITLE ? "Ember Isle. Press Enter to start." : state.screen === SCREEN_OVER ? "Game over. Press Enter to restart." : "Paused.";
  if (status && announcement !== lastStatus) { status.textContent = announcement; lastStatus = announcement; }
  renderer.render(state); requestAnimationFrame(frame);
}

if (shot >= 1 && shot <= 4) { stageShot(shot, state); renderer.render(state); }
else requestAnimationFrame(frame);
