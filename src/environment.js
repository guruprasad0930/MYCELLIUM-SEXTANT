import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

const WATER_Y = 612;

const CRYSTALS = [
  { x: 108, y: 615, count: 4, scale: 1.0, hue: "#67f0ff", glow: "rgba(103, 240, 255, 0.34)" },
  { x: 430, y: 604, count: 3, scale: 0.72, hue: "#b38cff", glow: "rgba(179, 140, 255, 0.28)" },
  { x: 870, y: 606, count: 3, scale: 0.78, hue: "#67f0ff", glow: "rgba(103, 240, 255, 0.28)" },
  { x: 1185, y: 618, count: 4, scale: 1.05, hue: "#b38cff", glow: "rgba(179, 140, 255, 0.34)" },
];

const MUSHROOMS = [
  { x: 155, y: 612, h: 165, r: 78, color: "#5ef2b6", glow: "rgba(94, 242, 182, 0.38)", p: 0.2 },
  { x: 255, y: 618, h: 102, r: 48, color: "#67f0ff", glow: "rgba(103, 240, 255, 0.34)", p: 1.4 },
  { x: 345, y: 614, h: 66, r: 33, color: "#f6c453", glow: "rgba(246, 196, 83, 0.32)", p: 2.3 },
  { x: 945, y: 614, h: 74, r: 36, color: "#f6c453", glow: "rgba(246, 196, 83, 0.32)", p: 0.9 },
  { x: 1045, y: 616, h: 128, r: 62, color: "#67f0ff", glow: "rgba(103, 240, 255, 0.34)", p: 2.0 },
  { x: 1142, y: 612, h: 175, r: 84, color: "#5ef2b6", glow: "rgba(94, 242, 182, 0.42)", p: 3.1 },
];

const ROOT_CURVES = [
  { x0: 40, y0: 0, cx1: 120, cy1: 180, cx2: 40, cy2: 360, x1: 160, y1: 620, w: 32 },
  { x0: 195, y0: 0, cx1: 230, cy1: 140, cx2: 140, cy2: 310, x1: 290, y1: 600, w: 18 },
  { x0: 1080, y0: 0, cx1: 1020, cy1: 170, cx2: 1110, cy2: 340, x1: 995, y1: 615, w: 20 },
  { x0: 1245, y0: 0, cx1: 1150, cy1: 210, cx2: 1235, cy2: 390, x1: 1110, y1: 625, w: 34 },
];

export function drawSubterraneanEnvironment(ctx, { time, spores, glow = 1, reducedMotion = false, intensity = 1 }) {
  const t = reducedMotion ? 0 : time;

  ctx.save();
  drawCavernSky(ctx);
  drawFarCavernLayers(ctx);
  drawLightShafts(ctx, t, glow * intensity);
  drawGiantRoots(ctx, t);
  drawHangingVines(ctx, t, glow * intensity);
  drawMidgroundRidges(ctx);
  drawUndergroundWater(ctx, t, glow * intensity);
  drawCrystalFormations(ctx, t, glow * intensity);
  drawMushroomClusters(ctx, t, glow * intensity);
  drawFloatingParticles(ctx, spores, t, intensity);
  drawCeilingFraming(ctx);
  ctx.restore();
}

function drawCavernSky(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  bg.addColorStop(0, "#02080a");
  bg.addColorStop(0.38, "#061816");
  bg.addColorStop(0.75, "#0a221c");
  bg.addColorStop(1, "#040d0b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
}

function drawFarCavernLayers(ctx) {
  // Distant haze mountain/pillar layer
  ctx.fillStyle = "#041010";
  ctx.beginPath();
  ctx.moveTo(0, VIRTUAL_HEIGHT);
  ctx.lineTo(0, 440);
  ctx.quadraticCurveTo(180, 320, 390, 430);
  ctx.quadraticCurveTo(640, 290, 880, 420);
  ctx.quadraticCurveTo(1090, 330, VIRTUAL_WIDTH, 435);
  ctx.lineTo(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Far subterranean pillars
  ctx.fillStyle = "#030c0c";
  for (const pillar of [
    { x: 310, w: 46 },
    { x: 640, w: 34 },
    { x: 965, w: 50 },
  ]) {
    ctx.beginPath();
    ctx.moveTo(pillar.x - pillar.w * 0.9, 0);
    ctx.quadraticCurveTo(pillar.x - pillar.w * 0.35, 310, pillar.x - pillar.w * 0.75, WATER_Y);
    ctx.lineTo(pillar.x + pillar.w * 0.75, WATER_Y);
    ctx.quadraticCurveTo(pillar.x + pillar.w * 0.35, 310, pillar.x + pillar.w * 0.9, 0);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLightShafts(ctx, t, glow) {
  for (let i = 0; i < 4; i += 1) {
    const sway = Math.sin(t * 0.25 + i * 1.6) * 28;
    const topX = 220 + i * 280 + sway;
    const beamWidth = 105 + (i % 2) * 55;
    const alpha = Math.min(0.2, (0.065 + 0.025 * Math.sin(t * 0.8 + i)) * glow);
    const shaft = ctx.createLinearGradient(topX, 0, topX + 90, VIRTUAL_HEIGHT);
    shaft.addColorStop(0, `rgba(116, 255, 206, ${alpha})`);
    shaft.addColorStop(0.55, `rgba(246, 196, 83, ${alpha * 0.4})`);
    shaft.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(topX - beamWidth * 0.45, 0);
    ctx.lineTo(topX + beamWidth * 0.45, 0);
    ctx.lineTo(topX + beamWidth * 1.35 + 80, VIRTUAL_HEIGHT);
    ctx.lineTo(topX - beamWidth * 0.75 + 80, VIRTUAL_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGiantRoots(ctx, t) {
  ctx.lineCap = "round";
  for (const r of ROOT_CURVES) {
    // Dark bark body
    ctx.strokeStyle = "#081713";
    ctx.lineWidth = r.w;
    ctx.beginPath();
    ctx.moveTo(r.x0, r.y0);
    ctx.bezierCurveTo(r.cx1, r.cy1, r.cx2, r.cy2, r.x1, r.y1);
    ctx.stroke();

    // Subtle bioluminescent moss vein running along the root
    ctx.strokeStyle = `rgba(94, 242, 182, ${0.14 + 0.06 * Math.sin(t * 1.1 + r.x0)})`;
    ctx.lineWidth = Math.max(2, r.w * 0.12);
    ctx.beginPath();
    ctx.moveTo(r.x0 + 4, r.y0);
    ctx.bezierCurveTo(r.cx1 + 4, r.cy1, r.cx2 - 3, r.cy2, r.x1, r.y1);
    ctx.stroke();
  }
}

function drawMidgroundRidges(ctx) {
  ctx.fillStyle = "#061612";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 520);
  ctx.quadraticCurveTo(190, 485, 385, 565);
  ctx.quadraticCurveTo(640, 625, 895, 560);
  ctx.quadraticCurveTo(1090, 485, VIRTUAL_WIDTH, 525);
  ctx.lineTo(VIRTUAL_WIDTH, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawUndergroundWater(ctx, t, glow) {
  const waterGrad = ctx.createLinearGradient(0, WATER_Y, 0, VIRTUAL_HEIGHT);
  waterGrad.addColorStop(0, "#0a2f2e");
  waterGrad.addColorStop(0.55, "#061e21");
  waterGrad.addColorStop(1, "#030e10");
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, WATER_Y, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - WATER_Y);

  // Soft reflections under mushrooms & crystals
  for (const m of MUSHROOMS) {
    const refl = ctx.createRadialGradient(m.x, WATER_Y + 34, 6, m.x, WATER_Y + 34, m.r * 1.15);
    refl.addColorStop(0, m.glow);
    refl.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = refl;
    ctx.globalAlpha = 0.45 * Math.min(glow, 1.4);
    ctx.beginPath();
    ctx.ellipse(m.x, WATER_Y + 38, m.r * 1.1, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Animated water shimmer ripples
  ctx.strokeStyle = "rgba(116, 255, 224, 0.2)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i += 1) {
    const y = WATER_Y + 12 + i * 14;
    const shift = Math.sin(t * 1.2 + i * 0.9) * 36;
    const width = 90 + (i % 3) * 55;
    const x = 140 + ((i * 195 + shift) % (VIRTUAL_WIDTH - 220));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    ctx.stroke();
  }
}

function drawCrystalFormations(ctx, t, glow) {
  for (const cluster of CRYSTALS) {
    const pulse = 1 + Math.sin(t * 1.7 + cluster.x * 0.02) * 0.12;
    const halo = ctx.createRadialGradient(cluster.x, cluster.y - 26, 4, cluster.x, cluster.y - 26, 78 * cluster.scale * glow * pulse);
    halo.addColorStop(0, cluster.glow);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cluster.x, cluster.y - 26, 78 * cluster.scale * glow * pulse, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < cluster.count; i += 1) {
      const spread = (i - (cluster.count - 1) * 0.5) * 18 * cluster.scale;
      const height = (34 + ((i * 19) % 34)) * cluster.scale;
      const width = (11 + (i % 2) * 5) * cluster.scale;
      const tilt = (i - (cluster.count - 1) * 0.5) * 0.22;

      ctx.save();
      ctx.translate(cluster.x + spread, cluster.y);
      ctx.rotate(tilt);

      ctx.fillStyle = cluster.hue;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(0, -height);
      ctx.lineTo(width, -height * 0.35);
      ctx.lineTo(width * 0.65, 4);
      ctx.lineTo(-width * 0.65, 4);
      ctx.lineTo(-width, -height * 0.35);
      ctx.closePath();
      ctx.fill();

      // Bright inner facet highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      ctx.beginPath();
      ctx.moveTo(0, -height);
      ctx.lineTo(width * 0.25, -height * 0.3);
      ctx.lineTo(-width * 0.2, 4);
      ctx.lineTo(-width * 0.55, -height * 0.35);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

function drawMushroomClusters(ctx, t, glow) {
  for (const m of MUSHROOMS) {
    const pulse = 1 + Math.sin(t * 1.9 + m.p) * 0.14;
    const capY = m.y - m.h;

    const halo = ctx.createRadialGradient(m.x, capY, 6, m.x, capY, m.r * 2.1 * pulse * glow);
    halo.addColorStop(0, m.glow);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(m.x, capY, m.r * 2.1 * pulse * glow, 0, Math.PI * 2);
    ctx.fill();

    // Stem
    ctx.strokeStyle = "#17362d";
    ctx.lineWidth = Math.max(8, m.r * 0.22);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.quadraticCurveTo(m.x + Math.sin(m.p) * 14, m.y - m.h * 0.5, m.x, capY + 6);
    ctx.stroke();

    // Cap
    ctx.fillStyle = m.color;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.ellipse(m.x, capY + 6, m.r, m.r * 0.5, 0, Math.PI, 0, false);
    ctx.quadraticCurveTo(m.x, capY + m.r * 0.26, m.x - m.r, capY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Glowing cap spots
    ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
    for (let s = -1; s <= 1; s += 1) {
      ctx.beginPath();
      ctx.arc(m.x + s * m.r * 0.34, capY - m.r * (0.14 + (s === 0 ? 0.08 : 0)), m.r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gills
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    ctx.beginPath();
    ctx.ellipse(m.x, capY + 8, m.r * 0.82, m.r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloatingParticles(ctx, spores, t, intensity) {
  for (const spore of spores) {
    const shimmer = (0.3 + 0.45 * Math.sin(t * 2.4 + spore.phase)) * intensity;
    const r = spore.size * 1.4;
    ctx.fillStyle =
      spore.phase > 3.2
        ? `rgba(246, 196, 83, ${shimmer})`
        : spore.phase > 1.7
          ? `rgba(103, 240, 255, ${shimmer})`
          : `rgba(116, 255, 206, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(spore.x, spore.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCeilingFraming(ctx) {
  ctx.fillStyle = "#030a09";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= VIRTUAL_WIDTH; x += 64) {
    const drop = 36 + Math.sin(x * 0.017) * 26 + Math.cos(x * 0.043) * 18;
    ctx.lineTo(x, drop);
  }
  ctx.lineTo(VIRTUAL_WIDTH, 0);
  ctx.closePath();
  ctx.fill();
}

function drawHangingVines(ctx, t, glow) {
  const vines = [140, 290, 445, 595, 740, 910, 1060, 1185];
  for (let i = 0; i < vines.length; i += 1) {
    const x = vines[i];
    const len = 78 + (i % 3) * 44;
    const sway = Math.sin(t * 0.9 + i * 1.3) * 12;

    ctx.strokeStyle = "rgba(42, 110, 88, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + sway * 0.5, len * 0.5, x + sway, len);
    ctx.stroke();

    // Glowing hanging spore pod
    const alpha = Math.min(0.9, (0.45 + 0.3 * Math.sin(t * 2 + i)) * glow);
    ctx.fillStyle = i % 2 === 0 ? `rgba(94, 242, 182, ${alpha})` : `rgba(103, 240, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x + sway, len, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
