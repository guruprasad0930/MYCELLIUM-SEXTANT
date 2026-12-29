import { COLORS, GAMEPLAY, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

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
    const gradient = ctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.45,
      80,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      VIRTUAL_WIDTH * 0.7
    );
    gradient.addColorStop(0, COLORS.bgGlow);
    gradient.addColorStop(1, COLORS.bgDeep);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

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
}
