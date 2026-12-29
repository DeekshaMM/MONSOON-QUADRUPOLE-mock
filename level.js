// Level definitions using normalized coordinates (0..1) scaled to canvas size
const LEVEL_DEFS = [
  {
    name: "First Squall",
    wind: { x: 18, y: 12 },
    spawn: { x: 0.14, y: 0.5 },
    goal: { x: 0.87, y: 0.5, r: 30 },
    poles: [
      { x: 0.42, y: 0.3, polarity: 1, strength: 1900000, radius: 130 },
      { x: 0.58, y: 0.3, polarity: -1, strength: 1900000, radius: 130 },
      { x: 0.42, y: 0.7, polarity: -1, strength: 1900000, radius: 130 },
      { x: 0.58, y: 0.7, polarity: 1, strength: 1900000, radius: 130 },
    ],
    cores: [
      { x: 0.31, y: 0.5 },
      { x: 0.5, y: 0.2 },
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: 0.8 },
      { x: 0.69, y: 0.5 },
    ],
    obstacles: [],
  },
  {
    name: "Crosswind Gate",
    wind: { x: 34, y: -18 },
    spawn: { x: 0.12, y: 0.76 },
    goal: { x: 0.88, y: 0.24, r: 30 },
    poles: [
      { x: 0.32, y: 0.32, polarity: -1, strength: 2200000, radius: 140 },
      { x: 0.68, y: 0.68, polarity: 1, strength: 2200000, radius: 140 },
      { x: 0.5, y: 0.22, polarity: 1, strength: 1700000, radius: 115 },
      { x: 0.5, y: 0.78, polarity: -1, strength: 1700000, radius: 115 },
    ],
    cores: [
      { x: 0.22, y: 0.48 },
      { x: 0.42, y: 0.42 },
      { x: 0.58, y: 0.58 },
      { x: 0.5, y: 0.5 },
      { x: 0.76, y: 0.52 },
    ],
    obstacles: [
      { x: 0.36, y: 0.54, w: 0.03, h: 0.24 },
      { x: 0.61, y: 0.22, w: 0.03, h: 0.24 },
    ],
  },
  {
    name: "Quadrupole Eye",
    wind: { x: -24, y: 24 },
    spawn: { x: 0.1, y: 0.2 },
    goal: { x: 0.9, y: 0.8, r: 30 },
    poles: [
      { x: 0.33, y: 0.33, polarity: 1, strength: 2400000, radius: 135 },
      { x: 0.67, y: 0.33, polarity: -1, strength: 2400000, radius: 135 },
      { x: 0.33, y: 0.67, polarity: -1, strength: 2400000, radius: 135 },
      { x: 0.67, y: 0.67, polarity: 1, strength: 2400000, radius: 135 },
    ],
    cores: [
      { x: 0.25, y: 0.5 },
      { x: 0.5, y: 0.24 },
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: 0.76 },
      { x: 0.75, y: 0.5 },
      { x: 0.84, y: 0.25 },
    ],
    obstacles: [
      { x: 0.46, y: 0.36, w: 0.08, h: 0.025 },
      { x: 0.46, y: 0.615, w: 0.08, h: 0.025 },
    ],
  },
];

function buildLevel(index, width, height) {
  const def = LEVEL_DEFS[index % LEVEL_DEFS.length];
  return {
    index,
    name: def.name,
    wind: { x: def.wind.x, y: def.wind.y },
    spawn: { x: def.spawn.x * width, y: def.spawn.y * height },
    goal: { x: def.goal.x * width, y: def.goal.y * height, r: def.goal.r },
    poles: def.poles.map((p) => ({
      x: p.x * width,
      y: p.y * height,
      polarity: p.polarity,
      strength: p.strength,
      radius: p.radius,
    })),
    cores: def.cores.map((c) => ({
      x: c.x * width,
      y: c.y * height,
      r: 10,
      collected: false,
      phase: Math.random() * Math.PI * 2,
    })),
    obstacles: def.obstacles.map((o) => ({
      x: o.x * width,
      y: o.y * height,
      w: o.w * width,
      h: o.h * height,
    })),
  };
}

window.LEVEL_DEFS = LEVEL_DEFS;
window.buildLevel = buildLevel;
