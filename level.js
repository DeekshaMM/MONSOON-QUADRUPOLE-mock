// Level definitions using normalized coordinates (0..1) scaled to canvas size
const LEVEL_DEFS = [
  {
    name: "Calm Terrace",
    wind: { x: 14, y: 0 },
    spawn: { x: 0.14, y: 0.5 },
    goal: { x: 0.87, y: 0.5, r: 34 },
    poles: [
      { x: 0.42, y: 0.34, polarity: 1, strength: 1550000, radius: 135 },
      { x: 0.58, y: 0.66, polarity: -1, strength: 1550000, radius: 135 },
    ],
    cores: [
      { x: 0.32, y: 0.5 },
      { x: 0.5, y: 0.5 },
      { x: 0.68, y: 0.5 },
    ],
    obstacles: [],
    channels: [
      {
        x1: -0.02, y1: 0.52,
        cx: 0.5, cy: 0.48,
        x2: 1.02, y2: 0.5,
        width: 42,
        bottleneck: { t: 0.5, width: 28 },
      },
    ],
    movers: [
      { x: 0.5, y: 0.36, baseX: 0.5, baseY: 0.5, ampX: 0.24, ampY: 0.08, speed: 1.15, r: 16, phase: 0 },
    ],
  },
  {
    name: "Split Lane Monsoon",
    wind: { x: 38, y: -16 },
    spawn: { x: 0.12, y: 0.5 },
    goal: { x: 0.88, y: 0.5, r: 28 },
    poles: [
      { x: 0.34, y: 0.5, polarity: 1, strength: 2150000, radius: 130 },
      { x: 0.6, y: 0.28, polarity: -1, strength: 2300000, radius: 135 },
      { x: 0.6, y: 0.72, polarity: 1, strength: 2300000, radius: 135 },
    ],
    cores: [
      { x: 0.24, y: 0.5 },
      { x: 0.48, y: 0.28 },
      { x: 0.48, y: 0.72 },
      { x: 0.73, y: 0.32 },
      { x: 0.73, y: 0.68 },
    ],
    obstacles: [
      // Central splitter stone island separating upper and lower lanes
      { x: 0.43, y: 0.45, w: 0.055, h: 0.1 },
    ],
    hazards: [
      { x: 0.56, y: 0.5, r: 34, label: "RUNOFF" },
      { x: 0.78, y: 0.18, r: 28, label: "MUD" },
    ],
    channels: [
      {
        x1: -0.02, y1: 0.48,
        cx: 0.5, cy: 0.2,
        x2: 1.02, y2: 0.42,
        width: 32,
        bottleneck: { t: 0.52, width: 16 },
      },
      {
        x1: -0.02, y1: 0.52,
        cx: 0.5, cy: 0.8,
        x2: 1.02, y2: 0.58,
        width: 32,
        bottleneck: { t: 0.52, width: 15 },
      },
    ],
    movers: [
      { x: 0.5, y: 0.28, baseX: 0.5, baseY: 0.28, ampX: 0.22, ampY: 0.05, speed: 1.35, r: 16, phase: 0 },
      { x: 0.5, y: 0.72, baseX: 0.5, baseY: 0.72, ampX: 0.22, ampY: 0.05, speed: 1.35, r: 16, phase: Math.PI },
    ],
  },
  {
    name: "Horseshoe Bend Monsoon",
    wind: { x: -28, y: 26 },
    spawn: { x: 0.12, y: 0.22 },
    goal: { x: 0.14, y: 0.78, r: 28 },
    poles: [
      { x: 0.42, y: 0.26, polarity: 1, strength: 2450000, radius: 135 },
      { x: 0.78, y: 0.5, polarity: -1, strength: 2600000, radius: 145 },
      { x: 0.42, y: 0.74, polarity: 1, strength: 2450000, radius: 135 },
    ],
    cores: [
      { x: 0.28, y: 0.22 },
      { x: 0.62, y: 0.26 },
      { x: 0.86, y: 0.5 },
      { x: 0.62, y: 0.74 },
      { x: 0.34, y: 0.78 },
    ],
    obstacles: [
      // Inner rock peninsula forming the horseshoe bend
      { x: 0.22, y: 0.43, w: 0.4, h: 0.14 },
    ],
    hazards: [
      { x: 0.52, y: 0.34, r: 26, label: "RUNOFF" },
      { x: 0.72, y: 0.34, r: 28, label: "SURGE" },
      { x: 0.52, y: 0.66, r: 26, label: "MUD" },
    ],
    channels: [
      { x1: -0.02, y1: 0.22, cx: 0.55, cy: 0.14, x2: 0.86, y2: 0.5, width: 30, bottleneck: { t: 0.6, width: 16 } },
      { x1: 0.86, y1: 0.5, cx: 0.55, cy: 0.86, x2: -0.02, y2: 0.78, width: 30, bottleneck: { t: 0.4, width: 15 } },
    ],
    movers: [
      { x: 0.55, y: 0.22, baseX: 0.52, baseY: 0.5, ampX: 0.3, ampY: 0.28, speed: 1.25, r: 16, phase: 0 },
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
    channels: (def.channels || []).map((ch) => ({
      x1: ch.x1 * width,
      y1: ch.y1 * height,
      cx: ch.cx * width,
      cy: ch.cy * height,
      x2: ch.x2 * width,
      y2: ch.y2 * height,
      width: ch.width,
      bottleneck: ch.bottleneck ? { ...ch.bottleneck } : null,
    })),
    hazards: (def.hazards || []).map((h) => ({
      x: h.x * width,
      y: h.y * height,
      r: h.r,
      label: h.label || "RUNOFF",
    })),
    movers: (def.movers || []).map((m) => ({
      x: m.x * width,
      y: m.y * height,
      baseX: m.baseX * width,
      baseY: m.baseY * height,
      ampX: m.ampX * width,
      ampY: m.ampY * height,
      speed: m.speed,
      r: m.r,
      phase: m.phase || 0,
      trail: [],
    })),
  };
}

window.LEVEL_DEFS = LEVEL_DEFS;
window.buildLevel = buildLevel;
