import { GAMEPLAY, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

export function createPlayer() {
  return {
    x: VIRTUAL_WIDTH * 0.5,
    y: VIRTUAL_HEIGHT * 0.5,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: GAMEPLAY.playerRadius,
    health: GAMEPLAY.playerMaxHealth,
    invulnerable: 0,
    tetherCooldown: 0,
    pulsePhase: 0,
  };
}

export function createNodes(count) {
  const nodes = [];
  const marginX = 140;
  const marginY = 120;
  const minSpacing = 155;

  for (let i = 0; i < count; i += 1) {
    let x = VIRTUAL_WIDTH * 0.5;
    let y = VIRTUAL_HEIGHT * 0.5;
    let placed = false;

    for (let attempt = 0; attempt < 60; attempt += 1) {
      x = randomBetween(marginX, VIRTUAL_WIDTH - marginX);
      y = randomBetween(marginY, VIRTUAL_HEIGHT - marginY);
      const farFromCenter = Math.hypot(x - VIRTUAL_WIDTH * 0.5, y - VIRTUAL_HEIGHT * 0.5) > 110;
      const farFromOthers = nodes.every((n) => Math.hypot(x - n.x, y - n.y) >= minSpacing);
      if (farFromCenter && farFromOthers) {
        placed = true;
        break;
      }
    }

    if (!placed) {
      const angle = (Math.PI * 2 * i) / count;
      x = VIRTUAL_WIDTH * 0.5 + Math.cos(angle) * 260;
      y = VIRTUAL_HEIGHT * 0.5 + Math.sin(angle) * 190;
    }

    nodes.push({
      id: i,
      x,
      y,
      radius: GAMEPLAY.nodeRadius,
      linked: false,
      phase: randomBetween(0, Math.PI * 2),
    });
  }

  return nodes;
}

export function createHazards(count, level) {
  const hazards = [];
  const speed = GAMEPLAY.hazardBaseSpeed + (level - 1) * 16;

  for (let i = 0; i < count; i += 1) {
    let x = 120;
    let y = 120;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      x = randomBetween(90, VIRTUAL_WIDTH - 90);
      y = randomBetween(90, VIRTUAL_HEIGHT - 90);
      if (Math.hypot(x - VIRTUAL_WIDTH * 0.5, y - VIRTUAL_HEIGHT * 0.5) > 190) {
        break;
      }
    }

    const angle = randomBetween(0, Math.PI * 2);
    hazards.push({
      x,
      y,
      vx: Math.cos(angle) * speed * randomBetween(0.8, 1.2),
      vy: Math.sin(angle) * speed * randomBetween(0.8, 1.2),
      radius: randomBetween(18, 26),
      phase: randomBetween(0, Math.PI * 2),
    });
  }

  return hazards;
}

export function createAmbientSpores(count = 42) {
  const spores = [];
  for (let i = 0; i < count; i += 1) {
    spores.push({
      x: randomBetween(0, VIRTUAL_WIDTH),
      y: randomBetween(0, VIRTUAL_HEIGHT),
      vx: randomBetween(-14, 14),
      vy: randomBetween(-10, 10),
      size: randomBetween(1.2, 3.2),
      phase: randomBetween(0, Math.PI * 2),
    });
  }
  return spores;
}

export function createBurstParticles(x, y, color, count = 14) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + randomBetween(-0.2, 0.2);
    const speed = randomBetween(50, 180);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomBetween(0.35, 0.75),
      maxLife: 0.75,
      size: randomBetween(2, 4.5),
      color,
    });
  }
  return particles;
}
