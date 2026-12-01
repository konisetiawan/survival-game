import { GATHER, VIEW } from "./config.js";

const CX = VIEW.worldWidth / 2;
const CY = VIEW.worldHeight / 2;
const RX = VIEW.worldWidth * 0.43;
const RY = VIEW.worldHeight * 0.43;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createWorld(random, seed = 1) {
  const nodes = [];
  const structures = [];
  let nextId = 1;
  const surfaceAt = (x, y) => {
    const ellipse = Math.hypot((x - CX) / RX, (y - CY) / RY);
    if (ellipse > 1.065) return "water";
    if (ellipse > 0.88) return "sand";
    return "grass";
  };
  const point = (minR = 0.1, maxR = 0.82) => {
    for (let tries = 0; tries < 100; tries += 1) {
      const angle = random.next() * Math.PI * 2;
      const radius = minR + random.next() * (maxR - minR);
      const x = CX + Math.cos(angle) * RX * radius;
      const y = CY + Math.sin(angle) * RY * radius;
      if (surfaceAt(x, y) === "grass") return { x, y };
    }
    return { x: CX, y: CY };
  };
  const add = (kind, count, max, radius) => {
    for (let i = 0; i < count; i += 1) {
      const p = point(kind === "fishing" ? 0.78 : 0.12, kind === "fishing" ? 0.86 : 0.8);
      nodes.push({ id: nextId++, kind, x: p.x, y: p.y, amount: max, max, radius, regrowDay: 0, phase: random.next() * 6.28 });
    }
  };
  add("tree", 48, 3, 20);
  add("rock", 25, 3, 17);
  add("bush", 22, 2, 13);
  for (let i = 0; i < 8; i += 1) {
    const p = point(0.79, 0.87);
    nodes.push({ id: nextId++, kind: "fishing", x: p.x, y: p.y, amount: 1, max: 1, radius: 19, regrowDay: 0, phase: random.next() * 6.28 });
  }
  const place = (kind, x, y, extra = {}) => {
    if (surfaceAt(x, y) !== "grass") return null;
    const structure = { id: nextId++, kind, x, y, ...extra };
    structures.push(structure);
    return structure;
  };
  const nearestNode = (x, y, range = GATHER.range) => {
    let found = null;
    let best = range;
    for (const node of nodes) {
      if (node.amount <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < best) { best = d; found = node; }
    }
    return found;
  };
  const structureAt = (x, y, radius = 0) => structures.find((s) => {
    const r = s.kind === "wall" ? 27 : s.kind === "campfire" ? 21 : 12;
    return Math.hypot(x - s.x, y - s.y) < r + radius;
  }) ?? null;
  const isWalkable = (x, y, radius = 12, actor = "player") => {
    const edge = Math.hypot((x - CX) / (RX * 0.88), (y - CY) / (RY * 0.88));
    if (edge > 0.985 || x < radius || y < radius || x > VIEW.worldWidth - radius || y > VIEW.worldHeight - radius) return false;
    for (const node of nodes) {
      if (node.amount <= 0 || (node.kind !== "tree" && node.kind !== "rock")) continue;
      if (Math.hypot(x - node.x, y - node.y) < node.radius + radius * 0.72) return false;
    }
    for (const s of structures) {
      if (s.kind === "campfire" || s.kind === "torch") continue;
      if (actor === "wolf" || actor === "player" || actor === "wraith") {
        if (Math.hypot(x - s.x, y - s.y) < (s.kind === "wall" ? 28 : 14) + radius) return false;
      }
    }
    return true;
  };
  const regrowAtDawn = (day) => {
    for (const node of nodes) {
      if (node.amount === 0 && day >= node.regrowDay) node.amount = node.max;
    }
  };
  return { seed, nodes, structures, surfaceAt, point, place, nearestNode, structureAt, isWalkable, regrowAtDawn, distance };
}
