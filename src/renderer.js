import { COLORS, GAMEPLAY, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";
import { drawSubterraneanEnvironment } from "./environment.js";

export class Renderer {
  constructor(viewport) {
    this.viewport = viewport;
    this.ctx = viewport.ctx;
  }

  render(world) {
    const ctx = this.ctx;

    this.viewport.resetTransform();
    ctx.fillStyle = COLORS.bgDeep;
    ctx.fillRect(0, 0, this.viewport.cssWidth, this.viewport.cssHeight);

    this.viewport.applyTransform();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.clip();

    if (world.isMenu) {
      drawSubterraneanEnvironment(ctx, {
        time: world.time,
        spores: world.spores,
        glow: world.settings.glow,
        reducedMotion: world.settings.reducedMotion,
        intensity: 1,
      });
      this.drawFrameBorder();
      ctx.restore();
      return;
    }

    drawSubterraneanEnvironment(ctx, {
      time: world.time,
      spores: world.spores,
      glow: world.settings.glow,
      reducedMotion: world.settings.reducedMotion,
      intensity: 0.45,
    });
    this.drawBackground(world.time);
    this.drawAmbientSpores(world.spores, world.time);
    this.drawLinks(world.links, world.time);
    this.drawSextantOverlay(world.player, world.targetNode, world.time);
    this.drawNodes(world.nodes, world.targetNode, world.time);
    this.drawHazards(world.hazards, world.time);
    this.drawParticles(world.particles);
    this.drawPlayer(world.player, world.time);
    this.drawFrameBorder();

    ctx.restore();
  }

  drawBackground(time) {
    const ctx = this.ctx;
    // Subtle sextant coordinate grid
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    const step = 80;
    ctx.beginPath();
    for (let x = step; x < VIRTUAL_WIDTH; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIRTUAL_HEIGHT);
    }
    for (let y = step; y < VIRTUAL_HEIGHT; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(VIRTUAL_WIDTH, y);
    }
    ctx.stroke();

    // Faint compass rings centered on the arena
    const pulse = 1 + Math.sin(time * 0.6) * 0.01;
    ctx.strokeStyle = "rgba(246, 196, 83, 0.05)";
    ctx.lineWidth = 1.5;
    for (const r of [160, 300, 440]) {
      ctx.beginPath();
      ctx.arc(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.5, r * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawAmbientSpores(spores, time) {
    const ctx = this.ctx;
    ctx.fillStyle = COLORS.spore;
    for (const spore of spores) {
      const alpha = 0.25 + 0.2 * Math.sin(time * 1.5 + spore.phase);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(spore.x, spore.y, spore.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawLinks(links, time) {
    const ctx = this.ctx;
    for (const link of links) {
      const midX = (link.ax + link.bx) * 0.5;
      const midY = (link.ay + link.by) * 0.5 + Math.sin(time * 2 + link.phase) * 14;

      ctx.strokeStyle = COLORS.hyphaGlow;
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(link.ax, link.ay);
      ctx.quadraticCurveTo(midX, midY, link.bx, link.by);
      ctx.stroke();

      ctx.strokeStyle = COLORS.hypha;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(link.ax, link.ay);
      ctx.quadraticCurveTo(midX, midY, link.bx, link.by);
      ctx.stroke();
    }
  }

  drawSextantOverlay(player, targetNode, time) {
    const ctx = this.ctx;
    const range = GAMEPLAY.tetherRange;

    // Sextant arc
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    ctx.strokeStyle = COLORS.sextantArc;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 54, -0.75, 0.75);
    ctx.stroke();

    // Tick marks along the sextant arc
    for (let i = -3; i <= 3; i += 1) {
      const a = i * 0.22;
      const r1 = i === 0 ? 44 : 49;
      const r2 = i === 0 ? 64 : 58;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }

    // Soft aiming beam
    const beamGrad = ctx.createLinearGradient(0, 0, range, 0);
    beamGrad.addColorStop(0, COLORS.sextantBeam);
    beamGrad.addColorStop(1, "rgba(94, 242, 182, 0)");
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(player.radius + 6, 0);
    ctx.lineTo(range, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Highlight lock-on tether preview when a node is in range
    if (targetNode) {
      ctx.strokeStyle = `rgba(246, 196, 83, ${0.45 + 0.25 * Math.sin(time * 8)})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(targetNode.x, targetNode.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawNodes(nodes, targetNode, time) {
    const ctx = this.ctx;
    for (const node of nodes) {
      const isTarget = targetNode && targetNode.id === node.id;
      const pulse = 1 + Math.sin(time * 3 + node.phase) * 0.1;
      const baseColor = node.linked ? COLORS.nodeLinked : COLORS.nodeIdle;

      ctx.fillStyle = node.linked
        ? "rgba(94, 242, 182, 0.16)"
        : "rgba(246, 196, 83, 0.16)";
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * (isTarget ? 2.05 : 1.6) * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = baseColor;
      ctx.lineWidth = isTarget ? 3 : 2;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHazards(hazards, time) {
    const ctx = this.ctx;
    for (const hazard of hazards) {
      const wobble = 1 + Math.sin(time * 4 + hazard.phase) * 0.08;
      const r = hazard.radius * wobble;

      ctx.fillStyle = COLORS.hazardGlow;
      ctx.beginPath();
      ctx.arc(hazard.x, hazard.y, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.hazard;
      ctx.beginPath();
      const spikes = 7;
      for (let i = 0; i <= spikes * 2; i += 1) {
        const angle = (Math.PI * i) / spikes + time * 0.9 + hazard.phase;
        const rad = i % 2 === 0 ? r : r * 0.62;
        const px = hazard.x + Math.cos(angle) * rad;
        const py = hazard.y + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPlayer(player, time) {
    const ctx = this.ctx;
    if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) {
      ctx.globalAlpha = 0.42;
    }

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Outer glow
    ctx.fillStyle = "rgba(94, 242, 182, 0.2)";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Craft body (sextant pointer silhouette)
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.moveTo(player.radius + 5, 0);
    ctx.lineTo(-player.radius * 0.85, -player.radius * 0.78);
    ctx.lineTo(-player.radius * 0.4, 0);
    ctx.lineTo(-player.radius * 0.85, player.radius * 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.playerCore;
    ctx.beginPath();
    ctx.arc(2, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawFrameBorder() {
    const ctx = this.ctx;
    ctx.strokeStyle = "rgba(94, 242, 182, 0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, VIRTUAL_WIDTH - 2, VIRTUAL_HEIGHT - 2);
  }

  drawMenuForest(time, spores, settings) {
    const ctx = this.ctx;
    const t = settings.reducedMotion ? 0 : time;
    const glow = settings.glow;

    // Deep underground cavern sky gradient
    const bg = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    bg.addColorStop(0, "#03090c");
    bg.addColorStop(0.45, "#071a18");
    bg.addColorStop(0.82, "#0b241d");
    bg.addColorStop(1, "#05100c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Animated magical light shafts from above
    ctx.save();
    for (let i = 0; i < 4; i += 1) {
      const sway = Math.sin(t * 0.28 + i * 1.7) * 32;
      const topX = 240 + i * 270 + sway;
      const beamWidth = 110 + (i % 2) * 55;
      const shaft = ctx.createLinearGradient(topX, 0, topX + 90, VIRTUAL_HEIGHT);
      const alpha = Math.min(0.22, (0.075 + 0.03 * Math.sin(t * 0.9 + i)) * glow);
      shaft.addColorStop(0, `rgba(116, 255, 206, ${alpha})`);
      shaft.addColorStop(0.55, `rgba(246, 196, 83, ${alpha * 0.45})`);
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
    ctx.restore();

    // Distant stalactites & hanging root silhouettes
    ctx.fillStyle = "#040c0a";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= VIRTUAL_WIDTH; x += 64) {
      const drop = 42 + Math.sin(x * 0.017) * 28 + Math.cos(x * 0.043) * 18;
      ctx.lineTo(x, drop);
    }
    ctx.lineTo(VIRTUAL_WIDTH, 0);
    ctx.closePath();
    ctx.fill();

    // Underground forest silhouettes (giant subterranean trunks)
    ctx.fillStyle = "#05120f";
    const trunks = [
      { x: 90, w: 68 },
      { x: 245, w: 42 },
      { x: 1015, w: 48 },
      { x: 1175, w: 78 },
    ];
    for (const trunk of trunks) {
      ctx.beginPath();
      ctx.moveTo(trunk.x - trunk.w * 0.7, VIRTUAL_HEIGHT);
      ctx.quadraticCurveTo(trunk.x - trunk.w * 0.2, VIRTUAL_HEIGHT * 0.5, trunk.x - trunk.w * 0.35, 0);
      ctx.lineTo(trunk.x + trunk.w * 0.35, 0);
      ctx.quadraticCurveTo(trunk.x + trunk.w * 0.25, VIRTUAL_HEIGHT * 0.5, trunk.x + trunk.w * 0.85, VIRTUAL_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }

    // Distant forest hills / mossy ridges
    ctx.fillStyle = "#071813";
    ctx.beginPath();
    ctx.moveTo(0, VIRTUAL_HEIGHT);
    ctx.lineTo(0, 560);
    ctx.quadraticCurveTo(260, 490, 560, 550);
    ctx.quadraticCurveTo(920, 610, VIRTUAL_WIDTH, 520);
    ctx.lineTo(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Glowing mushroom clusters
    const mushrooms = [
      { x: 165, y: 638, h: 135, r: 72, color: "#5ef2b6", glow: "rgba(94, 242, 182, 0.38)", p: 0.2 },
      { x: 265, y: 660, h: 86, r: 44, color: "#6be8ff", glow: "rgba(107, 232, 255, 0.32)", p: 1.4 },
      { x: 350, y: 678, h: 52, r: 28, color: "#f6c453", glow: "rgba(246, 196, 83, 0.32)", p: 2.3 },
      { x: 960, y: 674, h: 64, r: 34, color: "#f6c453", glow: "rgba(246, 196, 83, 0.3)", p: 0.9 },
      { x: 1055, y: 654, h: 112, r: 58, color: "#6be8ff", glow: "rgba(107, 232, 255, 0.34)", p: 2.0 },
      { x: 1150, y: 632, h: 150, r: 78, color: "#5ef2b6", glow: "rgba(94, 242, 182, 0.4)", p: 3.1 },
    ];

    for (const m of mushrooms) {
      const pulse = 1 + Math.sin(t * 1.9 + m.p) * 0.14;
      const capY = m.y - m.h;

      // Ambient halo
      const halo = ctx.createRadialGradient(m.x, capY, 6, m.x, capY, m.r * 2.1 * pulse * glow);
      halo.addColorStop(0, m.glow);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(m.x, capY, m.r * 2.1 * pulse * glow, 0, Math.PI * 2);
      ctx.fill();

      // Stem
      ctx.strokeStyle = "#18392f";
      ctx.lineWidth = Math.max(8, m.r * 0.22);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.quadraticCurveTo(m.x + Math.sin(m.p) * 14, m.y - m.h * 0.5, m.x, capY + 6);
      ctx.stroke();

      // Glowing cap
      ctx.fillStyle = m.color;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.ellipse(m.x, capY + 6, m.r, m.r * 0.5, 0, Math.PI, 0, false);
      ctx.quadraticCurveTo(m.x, capY + m.r * 0.26, m.x - m.r, capY + 6);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // Bright underside gills
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.beginPath();
      ctx.ellipse(m.x, capY + 8, m.r * 0.82, m.r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating bioluminescent spores
    for (const spore of spores) {
      const shimmer = 0.35 + 0.45 * Math.sin(t * 2.4 + spore.phase);
      const r = spore.size * 1.45;
      ctx.fillStyle = spore.phase > 3.2
        ? `rgba(246, 196, 83, ${shimmer})`
        : `rgba(116, 255, 206, ${shimmer})`;
      ctx.beginPath();
      ctx.arc(spore.x, spore.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft foreground floor mist
    const mist = ctx.createLinearGradient(0, VIRTUAL_HEIGHT - 120, 0, VIRTUAL_HEIGHT);
    mist.addColorStop(0, "rgba(10, 40, 30, 0)");
    mist.addColorStop(1, "rgba(6, 22, 16, 0.82)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, VIRTUAL_HEIGHT - 120, VIRTUAL_WIDTH, 120);
  }
}
