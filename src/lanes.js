import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

export function createSeaLanes() {
  return {
    safeLanes: [
      { x: 180, y: 180, w: 920, h: 68, label: "SAFE LANE" },
      { x: 180, y: 472, w: 920, h: 68, label: "SAFE LANE" },
    ],
    shoals: [
      { x: 320, y: 318, w: 148, h: 64, vx: 88, minX: 110, maxX: VIRTUAL_WIDTH - 258, label: "BLOCKED" },
      { x: 820, y: 200, w: 120, h: 52, vx: -72, minX: 130, maxX: VIRTUAL_WIDTH - 250, label: "BLOCKED" },
    ],
    dangerZones: [
      { x: 540, y: 150, w: 200, h: 128, phase: 0, period: 5.5, active: false },
      { x: 540, y: 442, w: 200, h: 128, phase: 2.75, period: 5.5, active: false },
    ],
  };
}

export function updateSeaLanes(lanes, dt, time) {
  for (const shoal of lanes.shoals) {
    shoal.x += shoal.vx * dt;
    if (shoal.x <= shoal.minX) {
      shoal.x = shoal.minX;
      shoal.vx = Math.abs(shoal.vx);
    } else if (shoal.x >= shoal.maxX) {
      shoal.x = shoal.maxX;
      shoal.vx = -Math.abs(shoal.vx);
    }
  }

  for (const zone of lanes.dangerZones) {
    const cycle = ((time + zone.phase) % zone.period) / zone.period;
    zone.active = cycle > 0.58;
    zone.warning = cycle > 0.4 && cycle <= 0.58;
  }
}

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function applyLaneGameplay(lanes, player, onDangerHit) {
  // Safe lanes provide a gentle current glide boost
  player.inSafeLane = lanes.safeLanes.some((lane) => pointInRect(player.x, player.y, lane));

  // Moving shoals physically block the player
  for (const s of lanes.shoals) {
    const nearestX = Math.max(s.x, Math.min(player.x, s.x + s.w));
    const nearestY = Math.max(s.y, Math.min(player.y, s.y + s.h));
    const dx = player.x - nearestX;
    const dy = player.y - nearestY;
    const dist = Math.hypot(dx, dy);

    if (dist < player.radius) {
      const nx = dist > 1e-4 ? dx / dist : 0;
      const ny = dist > 1e-4 ? dy / dist : -1;
      const overlap = player.radius - dist;
      player.x += nx * overlap;
      player.y += ny * overlap;
      player.vx += nx * 120;
      player.vy += ny * 120;
    }
  }

  // Temporarily dangerous zones damage when active
  if (player.invulnerable <= 0) {
    for (const z of lanes.dangerZones) {
      if (z.active && pointInRect(player.x, player.y, z)) {
        onDangerHit(z);
        break;
      }
    }
  }
}

export function drawSeaLanes(ctx, lanes, time) {
  ctx.save();

  // Safe sea lanes (emerald/teal navigable corridors)
  for (const lane of lanes.safeLanes) {
    ctx.fillStyle = "rgba(47, 212, 160, 0.08)";
    ctx.strokeStyle = "rgba(94, 242, 182, 0.34)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.roundRect(lane.x, lane.y, lane.w, lane.h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated directional chevron flow
    const offset = (time * 48) % 60;
    ctx.strokeStyle = "rgba(94, 242, 182, 0.24)";
    ctx.lineWidth = 2;
    for (let x = lane.x + offset; x < lane.x + lane.w - 20; x += 60) {
      const cy = lane.y + lane.h * 0.5;
      ctx.beginPath();
      ctx.moveTo(x - 7, cy - 8);
      ctx.lineTo(x + 3, cy);
      ctx.lineTo(x - 7, cy + 8);
      ctx.stroke();
    }
  }

  // Temporarily dangerous zones (amber warning -> crimson surge)
  for (const z of lanes.dangerZones) {
    const fill = z.active
      ? "rgba(255, 92, 122, 0.22)"
      : z.warning
        ? `rgba(246, 196, 83, ${0.14 + 0.08 * Math.sin(time * 16)})`
        : "rgba(246, 196, 83, 0.04)";
    const stroke = z.active
      ? "rgba(255, 92, 122, 0.72)"
      : z.warning
        ? "rgba(246, 196, 83, 0.65)"
        : "rgba(246, 196, 83, 0.2)";

    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.setLineDash(z.active ? [] : [8, 6]);
    ctx.beginPath();
    ctx.roundRect(z.x, z.y, z.w, z.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = z.active ? "#ff9fb0" : z.warning ? "#f6d57a" : "rgba(246, 196, 83, 0.55)";
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(z.active ? "DANGER" : z.warning ? "SURGING" : "TEMP ZONE", z.x + z.w * 0.5, z.y + 18);
  }

  // Moving blocked shoals
  for (const s of lanes.shoals) {
    ctx.fillStyle = "rgba(18, 12, 20, 0.88)";
    ctx.strokeStyle = "rgba(255, 92, 122, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(s.x, s.y, s.w, s.h, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 130, 152, 0.82)";
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SHOAL", s.x + s.w * 0.5, s.y + s.h * 0.5 + 4);
  }

  ctx.restore();
}
