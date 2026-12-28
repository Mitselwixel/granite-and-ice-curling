// Drawing the rink from above: pebbled ice, the house, granite stones
// with coloured handles, sweepers and their brush trail, and the
// scoreboard a curling club would hang on the far wall.
import { VIEW, SHEET, TEAMS, WEIGHTS, POWER } from "./config.js";
import { countingStones } from "./scoring.js";

const pebbles = [];
{
  let seed = 987654321;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 900; i++) {
    pebbles.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.8 + rand() * 1.8, a: 0.05 + rand() * 0.13,
    });
  }
}

export function drawRink(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, "#0d2138"); bg.addColorStop(1, "#071426");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Boards around the sheet.
  roundRect(ctx, SHEET.left - 18, SHEET.top - 16,
    SHEET.right - SHEET.left + 36, SHEET.bottom - SHEET.top + 32, 22);
  ctx.fillStyle = "#123a5e"; ctx.fill();
  ctx.strokeStyle = "#2b6ea8"; ctx.lineWidth = 3; ctx.stroke();

  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, "#dceef7"); ice.addColorStop(0.55, "#eef7fb");
  ice.addColorStop(1, "#d7ecf6");
  roundRect(ctx, SHEET.left, SHEET.top,
    SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fillStyle = ice; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = "#ffffff";
  for (const p of pebbles) {
    ctx.globalAlpha = p.a;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Faint skate arcs worn into the ice.
  ctx.strokeStyle = "rgba(120,170,200,0.20)"; ctx.lineWidth = 7;
  for (const [x, y, r] of [[420, 210, 190], [700, 520, 230], [980, 180, 150]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0.4, 2.4); ctx.stroke();
  }
  ctx.save();
  ctx.translate(400, SHEET.centreY - 118);
  ctx.font = "900 34px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(31,111,180,0.20)";
  ctx.fillText("GRANITE & ICE CURLING CLUB", 0, 0);
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillStyle = "rgba(31,111,180,0.28)";
  ctx.fillText("EST. 2026 · SHEET 1", 0, 30);
  ctx.restore();
  drawHouse(ctx);
  drawLines(ctx);
  ctx.restore();
}

function drawHouse(ctx) {
  const { buttonX: x, centreY: y } = SHEET;
  const rings = [
    [SHEET.houseRadius, "#1f6fb4"], [SHEET.eightFoot, "#f7fbfd"],
    [SHEET.fourFoot, "#d7263d"], [SHEET.buttonRadius, "#f7fbfd"],
  ];
  for (const [r, colour] of rings) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = colour; ctx.fill();
    ctx.strokeStyle = "rgba(20,60,90,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function drawLines(ctx) {
  ctx.strokeStyle = "rgba(31,111,180,0.55)"; ctx.lineWidth = 3;
  line(ctx, SHEET.left, SHEET.centreY, SHEET.right, SHEET.centreY);
  ctx.strokeStyle = "rgba(215,38,61,0.75)"; ctx.lineWidth = 5;
  line(ctx, SHEET.hogX, SHEET.top, SHEET.hogX, SHEET.bottom);
  ctx.strokeStyle = "rgba(31,111,180,0.6)"; ctx.lineWidth = 3;
  line(ctx, SHEET.buttonX, SHEET.top, SHEET.buttonX, SHEET.bottom);
  line(ctx, SHEET.backX, SHEET.top, SHEET.backX, SHEET.bottom);
  // The hack: two footholds the deliverer pushes from.
  ctx.fillStyle = "#274b66";
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 17, 34, 11, 4); ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY + 6, 34, 11, 4); ctx.fill();
  ctx.fillStyle = "rgba(20,60,90,0.75)";
  ctx.font = "700 15px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("HOG LINE", SHEET.hogX, SHEET.top + 22);
  ctx.fillText("TEE LINE", SHEET.buttonX, SHEET.top + 22);
  ctx.fillText("BACK LINE", SHEET.backX - 8, SHEET.bottom - 12);
  ctx.fillText("HACK", SHEET.hackX - 6, SHEET.bottom - 12);
}

export function drawStone(ctx, stone, highlight) {
  const team = TEAMS[stone.team], r = SHEET.stoneRadius;
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(15,45,70,0.30)"; ctx.fill();
  const granite = ctx.createRadialGradient(
    stone.x - 5, stone.y - 6, 3, stone.x, stone.y, r);
  granite.addColorStop(0, "#8d99a6"); granite.addColorStop(0.65, "#55636f");
  granite.addColorStop(1, "#39434c");
  ctx.beginPath(); ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2);
  ctx.fillStyle = granite; ctx.fill();
  ctx.strokeStyle = highlight ? "#ffffff" : "rgba(10,25,40,0.55)";
  ctx.lineWidth = highlight ? 3 : 1.5; ctx.stroke();
  // The handle, turning as the stone curls.
  ctx.save();
  ctx.translate(stone.x, stone.y); ctx.rotate(stone.angle);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = team.handle; ctx.fill();
  ctx.strokeStyle = team.handleDark; ctx.lineWidth = 2; ctx.stroke();
  roundRect(ctx, -r * 0.55, -3.2, r * 1.1, 6.4, 3.2);
  ctx.fillStyle = team.handleDark; ctx.fill();
  ctx.restore();
}

// Two sweepers leaning over the brush just ahead of the stone, with the
// polished trail they leave behind it on the ice.
export function drawSweepers(ctx, stone, sweeping, time) {
  if (stone.trail.length > 2) {
    ctx.beginPath();
    stone.trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 17; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.stroke();
    ctx.strokeStyle = "rgba(140,200,235,0.55)"; ctx.lineWidth = 7; ctx.stroke();
  }
  if (!sweeping) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const fx = stone.vx / speed, fy = stone.vy / speed;
  for (const side of [-1, 1]) {
    const wobble = Math.sin(time * 16 + side * 2) * 7;
    const bx = stone.x + fx * 34 - fy * side * 17 + wobble * -fy;
    const by = stone.y + fy * 34 + fx * side * 17 + wobble * fx;
    const px = bx - fx * 44 - fy * side * 26;
    const py = by - fy * 44 + fx * side * 26;
    ctx.strokeStyle = "#5b4326"; ctx.lineWidth = 4; ctx.lineCap = "round";
    line(ctx, px, py, bx, by);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(fy, fx));
    roundRect(ctx, -5, -15, 11, 30, 4);
    ctx.fillStyle = "#e8b23a"; ctx.fill();
    ctx.strokeStyle = "#9a7300"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fillStyle = TEAMS[stone.team].handle; ctx.fill();
    ctx.strokeStyle = "rgba(10,25,40,0.5)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#f3c79b"; ctx.fill();
  }
}

export function drawAim(ctx, state, predicted) {
  const aimY = state.aimY;
  // The skip's broom on the far side of the house.
  ctx.strokeStyle = "#5b4326"; ctx.lineWidth = 4; ctx.lineCap = "round";
  line(ctx, SHEET.buttonX + 92, aimY + 34, SHEET.buttonX + 66, aimY);
  ctx.save(); ctx.translate(SHEET.buttonX + 64, aimY); ctx.rotate(0.5);
  roundRect(ctx, -5, -16, 11, 32, 4);
  ctx.fillStyle = "#e8b23a"; ctx.fill(); ctx.restore();
  // Dotted line the stone will curl along, and where it would rest.
  ctx.fillStyle = "rgba(13,60,95,0.75)";
  for (const p of predicted.points) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(predicted.restX, predicted.restY, 17, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(215,38,61,0.9)"; ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
}

// The club scoreboard: end, hammer, score, stones left, who is lying.
export function drawScoreboard(ctx, state) {
  roundRect(ctx, 40, 14, VIEW.width - 80, 58, 14);
  ctx.fillStyle = "rgba(8,28,48,0.92)"; ctx.fill();
  ctx.strokeStyle = "#2b6ea8"; ctx.lineWidth = 2; ctx.stroke();
  ctx.textBaseline = "middle";

  ctx.textAlign = "left"; ctx.fillStyle = "#ffffff";
  ctx.font = "800 27px system-ui, sans-serif";
  ctx.fillText("GRANITE & ICE", 62, 44);
  ctx.font = "700 17px system-ui, sans-serif"; ctx.fillStyle = "#9fd0ee";
  ctx.fillText(`END ${Math.min(state.end, state.totalEnds)} / ${state.totalEnds}`, 300, 44);

  for (let t = 0; t < 2; t++) {
    const x = 470 + t * 285, team = TEAMS[t];
    ctx.beginPath(); ctx.arc(x, 43, 13, 0, Math.PI * 2);
    ctx.fillStyle = team.handle; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = "left"; ctx.fillStyle = "#ffffff";
    ctx.font = "800 24px system-ui, sans-serif";
    ctx.fillText(`${team.name}  ${state.score[t]}`, x + 22, 44);
    if (state.hammer === t) {
      ctx.font = "800 15px system-ui, sans-serif"; ctx.fillStyle = "#ffd166";
      ctx.fillText("HAMMER", x + 132, 44);
    }
    // Stones still to throw this end.
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(x + 24 + i * 17, 63, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = i < 8 - state.thrown[t] ? team.handle : "rgba(255,255,255,0.18)";
      ctx.fill();
    }
  }

  const counting = countingStones(state.stones);
  ctx.textAlign = "right"; ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillStyle = "#cfeaff";
  const lying = counting.length
    ? `Lying ${counting.length} — ${TEAMS[counting[0].team].name}`
    : "House empty";
  ctx.fillText(lying, VIEW.width - 62, 44);
  ctx.textBaseline = "alphabetic";
}

// Bottom bar: weight gauge with the called weights marked, turn dial,
// and the one-line instruction for whatever happens next.
export function drawControlBar(ctx, state) {
  roundRect(ctx, 40, 628, VIEW.width - 80, 78, 14);
  ctx.fillStyle = "rgba(8,28,48,0.92)"; ctx.fill();
  ctx.strokeStyle = "#2b6ea8"; ctx.lineWidth = 2; ctx.stroke();
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff"; ctx.font = "700 19px system-ui, sans-serif";
  ctx.fillText(state.message, 62, 652);
  ctx.font = "600 15px system-ui, sans-serif"; ctx.fillStyle = "#9fd0ee";
  ctx.fillText(state.hint, 62, 682);

  // Weight gauge.
  const gx = 700, gw = 330, gy = 664;
  ctx.fillStyle = "#123a5e"; roundRect(ctx, gx, gy - 9, gw, 18, 9); ctx.fill();
  const frac = (state.power - POWER.min) / (POWER.max - POWER.min);
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, "#39c2a5"); grad.addColorStop(0.55, "#ffd166");
  grad.addColorStop(1, "#ef476f");
  ctx.fillStyle = grad;
  roundRect(ctx, gx, gy - 9, Math.max(14, gw * frac), 18, 9); ctx.fill();
  ctx.font = "700 12px system-ui, sans-serif"; ctx.textAlign = "center";
  for (const w of WEIGHTS) {
    const x = gx + gw * (w.speed - POWER.min) / (POWER.max - POWER.min);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    line(ctx, x, gy - 13, x, gy + 13);
    ctx.fillStyle = "#cfeaff"; ctx.fillText(w.name.toUpperCase(), x, gy + 27);
  }
  ctx.fillStyle = "#ffffff"; ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText("WEIGHT", gx + gw / 2, gy - 24);

  // Turn dial: which way the stone will curl.
  const cx = 1128, cy = 658;
  ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI * 2);
  ctx.fillStyle = "#123a5e"; ctx.fill();
  ctx.strokeStyle = "#2b6ea8"; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(state.spin * 1.9);
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.lineCap = "round";
  line(ctx, 0, 15, 0, -15); line(ctx, -7, -7, 0, -16); line(ctx, 7, -7, 0, -16);
  ctx.restore();
  ctx.fillStyle = "#ffffff"; ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText(state.spin < -0.15 ? "IN-TURN" : state.spin > 0.15 ? "OUT-TURN" : "STRAIGHT", cx, cy + 36);
  ctx.textBaseline = "alphabetic";
}

export function drawBanner(ctx, title, sub) {
  ctx.fillStyle = "rgba(5,18,32,0.55)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  roundRect(ctx, 290, 238, 700, 208, 22);
  ctx.fillStyle = "rgba(8,32,54,0.97)"; ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.font = "900 39px system-ui, sans-serif";
  ctx.fillText(title, VIEW.width / 2, 322);
  ctx.font = "600 21px system-ui, sans-serif"; ctx.fillStyle = "#cfeaff";
  sub.split("\n").forEach((row, i) => ctx.fillText(row, VIEW.width / 2, 366 + i * 30));
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
