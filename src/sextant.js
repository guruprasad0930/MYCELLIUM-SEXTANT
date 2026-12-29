import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";

const CX = VIRTUAL_WIDTH * 0.5;
const CY = VIRTUAL_HEIGHT * 0.5;

export function createSextantMechanism() {
  return {
    x: CX,
    y: CY,
    radius: 112,
    armAngle: -0.45,
    alignedCount: 0,
    selectedMirrorId: "m1",
    mirrors: [
      {
        id: "m1",
        x: CX - 220,
        y: CY - 135,
        length: 92,
        angle: 0.62,
        hit: false,
      },
      {
        id: "m2",
        x: CX + 225,
        y: CY - 125,
        length: 92,
        angle: -0.58,
        hit: false,
      },
    ],
    bumpers: [
      { x1: CX - 420, y1: CY + 195, x2: CX - 280, y2: CY + 125 },
      { x1: CX + 280, y1: CY + 125, x2: CX + 420, y2: CY + 195 },
      { x1: CX - 380, y1: CY - 235, x2: CX - 290, y2: CY - 190 },
      { x1: CX + 290, y1: CY - 190, x2: CX + 380, y2: CY - 235 },
    ],
    beamPoints: [],
    bounces: [],
    lastHitTarget: null,
  };
}

function getSegmentEndpoints(mirror) {
  const half = mirror.length * 0.5;
  const dx = Math.cos(mirror.angle) * half;
  const dy = Math.sin(mirror.angle) * half;
  return {
    x1: mirror.x - dx,
    y1: mirror.y - dy,
    x2: mirror.x + dx,
    y2: mirror.y + dy,
  };
}

function intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > 2 && u >= 0 && u <= 1) {
    const len = Math.hypot(sx, sy) || 1;
    let nx = -sy / len;
    let ny = sx / len;
    if (nx * dx + ny * dy > 0) {
      nx = -nx;
      ny = -ny;
    }
    return { t, x: ox + dx * t, y: oy + dy * t, nx, ny };
  }
  return null;
}

function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) * 0.5;
  if (t > 2) {
    return { t, x: ox + dx * t, y: oy + dy * t };
  }
  return null;
}

export function findMirrorNearPoint(mechanism, px, py, radius = 64) {
  let closest = null;
  let best = radius;
  for (const m of mechanism.mirrors) {
    const d = Math.hypot(px - m.x, py - m.y);
    if (d <= best) {
      best = d;
      closest = m;
    }
  }
  return closest;
}

export function rotateSelectedMirror(mechanism, deltaAngle) {
  const mirror = mechanism.mirrors.find((m) => m.id === mechanism.selectedMirrorId);
  if (mirror) {
    mirror.angle += deltaAngle;
  }
}

export function traceSextantBeam(mechanism, nodes) {
  for (const m of mechanism.mirrors) m.hit = false;

  let ox = mechanism.x;
  let oy = mechanism.y;
  let dx = Math.cos(mechanism.armAngle);
  let dy = Math.sin(mechanism.armAngle);

  const points = [{ x: ox, y: oy }];
  const bounces = [];
  let hitTarget = null;
  let maxBounces = 5;

  for (let bounce = 0; bounce < maxBounces; bounce += 1) {
    let best = null;
    let bestType = null;
    let bestRef = null;

    // Check horizon mirrors
    for (const mirror of mechanism.mirrors) {
      const seg = getSegmentEndpoints(mirror);
      const hit = intersectRaySegment(ox, oy, dx, dy, seg.x1, seg.y1, seg.x2, seg.y2);
      if (hit && (!best || hit.t < best.t)) {
        best = hit;
        bestType = "mirror";
        bestRef = mirror;
      }
    }

    // Check angled bumper walls
    for (const bumper of mechanism.bumpers) {
      const hit = intersectRaySegment(ox, oy, dx, dy, bumper.x1, bumper.y1, bumper.x2, bumper.y2);
      if (hit && (!best || hit.t < best.t)) {
        best = hit;
        bestType = "bumper";
        bestRef = bumper;
      }
    }

    // Check target nodes
    for (const node of nodes) {
      const hit = intersectRayCircle(ox, oy, dx, dy, node.x, node.y, node.radius + 6);
      if (hit && (!best || hit.t < best.t)) {
        best = hit;
        bestType = "node";
        bestRef = node;
      }
    }

    if (!best) {
      points.push({ x: ox + dx * 680, y: oy + dy * 680 });
      break;
    }

    points.push({ x: best.x, y: best.y });

    if (bestType === "node") {
      // Signals must reach the target only through valid indirect rebounds (at least 1 bounce)
      if (bounce > 0) {
        hitTarget = bestRef;
      }
      break;
    }

    if (bestType === "mirror") {
      bestRef.hit = true;
    }

    bounces.push({ x: best.x, y: best.y, nx: best.nx, ny: best.ny });

    // Reflect ray off mirror or bumper normal (r = d - 2(d·n)n)
    const dot = dx * best.nx + dy * best.ny;
    dx = dx - 2 * dot * best.nx;
    dy = dy - 2 * dot * best.ny;
    ox = best.x;
    oy = best.y;
  }

  mechanism.beamPoints = points;
  mechanism.bounces = bounces;
  mechanism.lastHitTarget = hitTarget;
  return hitTarget;
}

export function drawSextantMechanism(ctx, mechanism, time) {
  const { x, y, radius, armAngle, mirrors, bumpers, beamPoints } = mechanism;

  ctx.save();

  // Central hyphae-network sextant ring
  ctx.strokeStyle = "rgba(246, 196, 83, 0.34)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(94, 242, 182, 0.2)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, radius - 14, 0, Math.PI * 2);
  ctx.stroke();

  // Degree tick marks
  ctx.strokeStyle = "rgba(246, 196, 83, 0.42)";
  for (let i = 0; i < 24; i += 1) {
    const a = (Math.PI * 2 * i) / 24;
    const inner = i % 3 === 0 ? radius - 12 : radius - 6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    ctx.stroke();
  }

  // Rotatable brass sextant arm
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(armAngle);
  ctx.strokeStyle = "#f6c453";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(radius + 8, 0);
  ctx.stroke();

  // Lens crystal at center
  ctx.fillStyle = "#5ef2b6";
  ctx.beginPath();
  ctx.arc(0, 0, 7 + Math.sin(time * 3) * 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Angled bumper walls
  for (const b of bumpers) {
    ctx.strokeStyle = "rgba(103, 240, 255, 0.22)";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    ctx.strokeStyle = "#7ed9ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  }

  // Horizon mirrors
  for (const m of mirrors) {
    const seg = getSegmentEndpoints(m);
    const isSelected = m.id === mechanism.selectedMirrorId;
    const glow = m.hit
      ? "rgba(94, 242, 182, 0.72)"
      : isSelected
        ? "rgba(246, 196, 83, 0.58)"
        : "rgba(246, 196, 83, 0.3)";

    if (isSelected) {
      ctx.strokeStyle = "rgba(246, 196, 83, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.length * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = glow;
    ctx.lineWidth = m.hit ? 14 : 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    ctx.strokeStyle = m.hit ? "#d9fff0" : "#f6d57a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }

  // Bounce normal indicators & reflection sparks
  for (const bounce of mechanism.bounces || []) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(bounce.x, bounce.y);
    ctx.lineTo(bounce.x + bounce.nx * 26, bounce.y + bounce.ny * 26);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#fff6cc";
    ctx.beginPath();
    ctx.arc(bounce.x, bounce.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Active reflected hyphae beam
  if (beamPoints.length > 1) {
    ctx.strokeStyle = "rgba(94, 242, 182, 0.26)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(beamPoints[0].x, beamPoints[0].y);
    for (let i = 1; i < beamPoints.length; i += 1) {
      ctx.lineTo(beamPoints[i].x, beamPoints[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(235, 255, 245, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(beamPoints[0].x, beamPoints[0].y);
    for (let i = 1; i < beamPoints.length; i += 1) {
      ctx.lineTo(beamPoints[i].x, beamPoints[i].y);
    }
    ctx.stroke();
  }

  ctx.restore();
}
