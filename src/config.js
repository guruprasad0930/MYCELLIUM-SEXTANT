export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const COLORS = {
  bgDeep: "#07110d",
  bgGlow: "#112b20",
  grid: "rgba(94, 242, 182, 0.055)",
  sextantArc: "rgba(246, 196, 83, 0.34)",
  sextantBeam: "rgba(94, 242, 182, 0.26)",
  hypha: "#5ef2b6",
  hyphaGlow: "rgba(94, 242, 182, 0.38)",
  nodeIdle: "#f6c453",
  nodeLinked: "#5ef2b6",
  hazard: "#ff5c7a",
  hazardGlow: "rgba(255, 92, 122, 0.3)",
  player: "#e8fff5",
  playerCore: "#5ef2b6",
  spore: "rgba(182, 255, 224, 0.35)",
};

export const GAMEPLAY = {
  playerSpeed: 290,
  playerDrag: 6.5,
  playerRadius: 16,
  playerMaxHealth: 3,
  invulnerableTime: 1.4,
  tetherRange: 250,
  tetherCooldown: 0.25,
  nodeRadius: 18,
  baseNodesPerLevel: 5,
  baseHazardsPerLevel: 4,
  hazardBaseSpeed: 72,
  scorePerLink: 100,
  scorePerSector: 250,
};
