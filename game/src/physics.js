// Stone physics: sliding friction, the curl of a turning stone,
// granite-on-granite collisions, and what sweeping does to both.
import { SHEET, ICE } from "./config.js";

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: Math.random() * Math.PI * 2,
    moving: false, out: false, touched: false, trail: [],
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function anyMoving(stones) {
  return stones.some((s) => !s.out && stoneSpeed(s) > ICE.stopSpeed);
}

// Advance every stone one step. `sweeping` is true while the delivering
// team brushes in front of the moving stone: less friction, less curl,
// so the stone runs farther and straighter — sweeping bends the line.
export function stepStones(stones, dt, sweeping, activeId) {
  for (const s of stones) {
    if (s.out) continue;
    const speed = stoneSpeed(s);
    if (speed <= 0) continue;
    const swept = sweeping && s.id === activeId;
    const friction = ICE.friction * (swept ? ICE.sweptFriction : 1);
    // Curl grows as the stone slows: a turning stone bends late.
    const curlScale = 150 / (speed + 110);
    const curlAccel = s.spin * ICE.curl * curlScale * (swept ? ICE.sweptCurl : 1);
    const px = -s.vy / speed, py = s.vx / speed; // left of travel
    s.vx += px * curlAccel * dt;
    s.vy += py * curlAccel * dt;
    const newSpeed = Math.max(0, speed - friction * dt);
    if (newSpeed === 0) { s.vx = 0; s.vy = 0; }
    else {
      const now = stoneSpeed(s);
      s.vx *= newSpeed / now; s.vy *= newSpeed / now;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (s.id === activeId && speed > 30) {
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 90) s.trail.shift();
    }
    if (s.x > SHEET.backX + SHEET.stoneRadius ||
        s.y < SHEET.top - 6 || s.y > SHEET.bottom + 6 ||
        s.x < SHEET.left - 30) {
      s.out = true; s.vx = 0; s.vy = 0;
    }
  }
  resolveCollisions(stones);
}

// Equal-mass elastic collisions along the line of centres: a square hit
// transfers nearly all the speed, a glancing hit rolls both stones away.
export function resolveCollisions(stones) {
  const r = SHEET.stoneRadius, minDist = r * 2;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      let dx = b.x - a.x, dy = b.y - a.y;
      let dist = Math.hypot(dx, dy);
      if (dist === 0) { dx = 1; dy = 0; dist = 1; }
      if (dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * (1 + ICE.restitution) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.touched = true; b.touched = true;
      if (window.__graniteClack) window.__graniteClack(Math.min(1, rel / 320));
    }
  }
}

// Where a stone thrown at `speed` with this turn would stop, ignoring
// other stones — the dotted line the skip reads before calling weight.
export function predictPath(aimY, speed, spin) {
  const ghost = makeStone(0, SHEET.hackX, SHEET.centreY);
  const dy = aimY - SHEET.centreY, dx = SHEET.buttonX - SHEET.hackX;
  const len = Math.hypot(dx, dy);
  ghost.vx = speed * dx / len; ghost.vy = speed * dy / len;
  ghost.spin = spin;
  const points = [];
  const dt = 1 / 60;
  for (let step = 0; step < 60 * 14 && stoneSpeed(ghost) > ICE.stopSpeed; step++) {
    stepStones([ghost], dt, false, -1);
    if (step % 9 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.out) break;
  }
  return { points, restX: ghost.x, restY: ghost.y };
}
