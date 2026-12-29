export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function circlesOverlap(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const radiusSum = a.radius + b.radius;
  return dx * dx + dy * dy <= radiusSum * radiusSum;
}

export function pointInCircle(px, py, circle) {
  const dx = px - circle.x;
  const dy = py - circle.y;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

export function clampCircleToBounds(entity, width, height, padding = 0) {
  const minX = entity.radius + padding;
  const maxX = width - entity.radius - padding;
  const minY = entity.radius + padding;
  const maxY = height - entity.radius - padding;
  entity.x = Math.max(minX, Math.min(maxX, entity.x));
  entity.y = Math.max(minY, Math.min(maxY, entity.y));
}

export function bounceCircleOffBounds(entity, width, height, padding = 0) {
  const minX = entity.radius + padding;
  const maxX = width - entity.radius - padding;
  const minY = entity.radius + padding;
  const maxY = height - entity.radius - padding;

  if (entity.x < minX) {
    entity.x = minX;
    entity.vx = Math.abs(entity.vx);
  } else if (entity.x > maxX) {
    entity.x = maxX;
    entity.vx = -Math.abs(entity.vx);
  }

  if (entity.y < minY) {
    entity.y = minY;
    entity.vy = Math.abs(entity.vy);
  } else if (entity.y > maxY) {
    entity.y = maxY;
    entity.vy = -Math.abs(entity.vy);
  }
}

export function segmentIntersectsCircle(x1, y1, x2, y2, circle) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return pointInCircle(x1, y1, circle);

  let t = ((circle.x - x1) * dx + (circle.y - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  const distX = circle.x - closestX;
  const distY = circle.y - closestY;
  return distX * distX + distY * distY <= circle.radius * circle.radius;
}
