import { VIEW } from "./config.js";
import { createRandom, hashSeed } from "./random.js";
import { createWorld } from "./world.js";
import { createPlayer } from "./player.js";
import { createEnemySystem } from "./enemies.js";
import { SCREEN_PLAY } from "./render.js";

const HINTS = {
  gather: "Gather wood and stone — build a campfire before night",
  wolves: "Stay near the fire — wolves hunt at night",
  attack: "A wolf lunges — swing your spear!",
};

function prepareStage(game, day, timeOfDay) {
  const seed = 20261130;
  const random = createRandom(hashSeed(seed));

  game.setWorld(createWorld(random, seed));
  game.setPlayer(createPlayer(VIEW.worldWidth / 2, VIEW.worldHeight / 2));
  game.setEnemies(createEnemySystem(random));
  game.day = day;
  game.timeOfDay = timeOfDay;
  game.night = timeOfDay >= 0.6;
  game.rain = 0;
  game.embers = [];
  game.floaters = [];
  game.craftOpen = false;
  game.craftMessage = "";
  game.cooking = false;
  game.screen = SCREEN_PLAY;
  game.stats = { days: day, gathered: 0, kills: 0 };
}

function placeCampfire(game, x, y) {
  return game.world.place("campfire", x, y, {
    lit: true,
    phase: 0,
    cooking: 0,
    cookTimer: 0,
  });
}

function makeWolf(id, x, y, angle = Math.PI) {
  return {
    id,
    type: "wolf",
    x,
    y,
    health: 54,
    maxHealth: 54,
    radius: 17,
    speed: 78,
    damage: 12,
    biteRange: 29,
    cooldownMax: 1.05,
    sight: 470,
    attackCooldown: 0.4,
    hitFlash: 0,
    knockX: 0,
    knockY: 0,
    angle,
    dead: false,
  };
}

function placeWolfPack(game, placements) {
  const pack = [];
  for (const placement of placements) {
    const { id, x, y, angle = Math.PI } = placement;
    pack.push(makeWolf(id, x, y, angle));
  }
  game.enemies.enemies = pack;
}

export function stageShot(number, game) {
  if (number < 1 || number > 4) {
    throw new RangeError("Unknown screenshot stage: " + number);
  }

  if (number === 1) {
    prepareStage(game, 1, 0.25);
    const centerX = VIEW.worldWidth / 2;
    const centerY = VIEW.worldHeight / 2;
    const tree = game.world.nodes.find((node) => node.kind === "tree");
    tree.x = centerX + VIEW.worldWidth * 0.43 * 0.77;
    tree.y = centerY + 78;

    game.player.x = tree.x + 46;
    game.player.y = tree.y + 18;
    game.player.facing = { x: -1, y: 0 };
    game.player.health = 100;
    game.player.hunger = 92;
    game.player.inventory = {
      ...game.player.inventory,
      wood: 8,
      stone: 5,
      fiber: 3,
      berry: 4,
    };
    game.player.resourcesGathered = 3;
    placeCampfire(game, game.player.x - 90, game.player.y + 48);
    game.floaters = [{ x: tree.x, y: tree.y - 28, text: "+3 Wood", life: 0.95 }];
    game.stats.gathered = 3;
    game.hint = HINTS.gather;
  } else if (number === 2) {
    prepareStage(game, 2, 0.8);
    game.player.health = 76;
    game.player.hunger = 54;
    game.player.inventory = { ...game.player.inventory, torch: 1 };
    placeCampfire(game, game.player.x - 42, game.player.y + 20);
    game.world.place("torch", game.player.x + 63, game.player.y - 25, {
      lit: true,
      phase: 0,
      cooking: 0,
      cookTimer: 0,
    });
    placeWolfPack(game, [
      { id: "stage-2-wolf-1", x: game.player.x + 132, y: game.player.y - 32 },
      { id: "stage-2-wolf-2", x: game.player.x + 156, y: game.player.y + 58 },
      {
        id: "stage-2-wolf-3",
        x: game.player.x - 142,
        y: game.player.y + 12,
        angle: 0,
      },
    ]);
    game.hint = HINTS.wolves;
  } else if (number === 3) {
    prepareStage(game, 1, 0.62);
    game.player.inventory = {
      ...game.player.inventory,
      wood: 6,
      stone: 4,
      fiber: 3,
      fish: 2,
      cookedFish: 1,
    };
    const fire = placeCampfire(game, game.player.x + 84, game.player.y + 6);
    if (fire) {
      fire.cooking = 1;
      fire.cookTimer = 0.9;
    }
    game.world.place("wall", game.player.x + 8, game.player.y + 68, {
      lit: false,
      phase: 0,
    });
    game.world.place("torch", game.player.x + 142, game.player.y - 48, {
      lit: true,
      phase: 0,
      cooking: 0,
      cookTimer: 0,
    });
    game.craftOpen = true;
    game.cooking = true;
    game.craftMessage = "Firelight keeps the camp alive";
    game.hint = HINTS.gather;
  } else {
    prepareStage(game, 3, 0.02);
    game.player.health = 34;
    game.player.hunger = 41;
    game.player.kills = 5;
    game.player.inventory = { ...game.player.inventory, spear: 1 };
    game.player.facing = { x: 1, y: 0 };
    game.player.swing = { time: 0.2, duration: 0.24, hitIds: new Set() };
    placeWolfPack(game, [
      {
        id: "stage-4-wolf-1",
        x: game.player.x + 96,
        y: game.player.y - 2,
        angle: Math.PI,
      },
    ]);
    const wolf = game.enemies.enemies[0];
    wolf.health = 14;
    wolf.hitFlash = 0.24;
    game.stats.kills = 5;
    game.stats.gathered = 19;
    game.hint = HINTS.attack;
  }

  return { screen: SCREEN_PLAY };
}
