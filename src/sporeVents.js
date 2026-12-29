import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

export function createSporeDeadEnds() {
  return [
    { x: 112, y: 120, radius: 52, period: 6.2, phase: 0.4, state: "dormant", pulse: 0 },
    { x: VIRTUAL_WIDTH - 112, y: 120, radius: 52, period: 6.2, phase: 2.1, state: "dormant", pulse: 0 },
    { x: 112, y: VIRTUAL_HEIGHT - 120, radius: 52, period: 6.8, phase: 3.6, state: "dormant", pulse: 0 },
    { x: VIRTUAL_WIDTH - 112, y: VIRTUAL_HEIGHT - 120, radius: 52, period: 6.8, phase: 5.0, state: "dormant", pulse: 0 },
  ];
}

export function updateSporeDeadEnds(vents, dt, time, level = 1) {
  const speedScale = 1 + Math.min(level - 1, 5) * 0.14;
  for (const vent of vents) {
    const period = Math.max(3.6, vent.period / speedScale);
    const cycle = ((time + vent.phase) % period) / period;
    if (cycle < 0.48) {
      vent.state = "dormant";
      vent.pulse = 0;
    } else if (cycle < 0.72) {
      vent.state = "warning";
      vent.pulse = (cycle - 0.48) / 0.24;
    } else {
      vent.state = "active";
      vent.pulse = Math.sin(time * 12 + vent.phase) * 0.5 + 0.5;
    }
  }
}

export function checkSporeDeadEndCollisions(vents, player, onHit) {
  if (player.invulnerable > 0) return;

  for (const vent of vents) {
    if (vent.state !== "active") continue;
    const dx = player.x - vent.x;
    const dy = player.y - vent.y;
    const dist = Math.hypot(dx, dy);

    if (dist < vent.radius + player.radius * 0.75) {
      const nx = dist > 1e-4 ? dx / dist : 1;
      const ny = dist > 1e-4 ? dy / dist : 0;
      onHit(vent, nx, ny);
      break;
    }
  }
}

export function drawSporeDeadEnds(ctx, vents, time) {
  ctx.save();
  for (const vent of vents) {
    if (vent.state === "dormant") {
      ctx.fillStyle = "rgba(42, 62, 54, 0.35)";
      ctx.strokeStyle = "rgba(114, 152, 136, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(vent.x, vent.y, vent.radius * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(160, 200, 184, 0.45)";
      ctx.font = "700 9px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("DORMANT", vent.x, vent.y + 3);
    } else if (vent.state === "warning") {
      const expand = vent.radius * (0.7 + vent.pulse * 0.38);
      ctx.fillStyle = `rgba(246, 196, 83, ${0.12 + vent.pulse * 0.16})`;
      ctx.strokeStyle = `rgba(246, 196, 83, ${0.45 + vent.pulse * 0.45})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(vent.x, vent.y, expand, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#f6d57a";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SPORE SURGE!", vent.x, vent.y + 4);
    } else {
      const grad = ctx.createRadialGradient(vent.x, vent.y, 8, vent.x, vent.y, vent.radius * 1.15);
      grad.addColorStop(0, "rgba(255, 92, 122, 0.72)");
      grad.addColorStop(0.6, "rgba(196, 48, 122, 0.42)");
      grad.addColorStop(1, "rgba(255, 92, 122, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(vent.x, vent.y, vent.radius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ff5c7a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(vent.x, vent.y, vent.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting toxic spore motes
      ctx.fillStyle = "#ff9fb0";
      for (let i = 0; i < 6; i += 1) {
        const a = time * 2.8 + (Math.PI * 2 * i) / 6;
        const r = vent.radius * (0.45 + 0.35 * Math.sin(time * 5 + i));
        ctx.beginPath();
        ctx.arc(vent.x + Math.cos(a) * r, vent.y + Math.sin(a) * r, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
