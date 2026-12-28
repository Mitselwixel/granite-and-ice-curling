// Granite & Ice — a full curling match against the North skip (or a
// friend on the same mouse). Aim with the broom, set the turn, hold to
// charge weight, release to deliver, then sweep the stone home.
import { VIEW, SHEET, TEAMS, POWER, STONES_PER_END, DEFAULT_ENDS } from "./config.js";
import { makeStone, stepStones, anyMoving, stoneSpeed, predictPath } from "./physics.js";
import { scoreEnd, nextHammer, inFreeGuardZone, describeResult, countingStones } from "./scoring.js";
import { planAiShot } from "./ai.js";
import { ensureAudio, setRumble, clack, brushStroke, crowdCheer } from "./audio.js";
import { drawRink, drawStone, drawSweepers, drawAim, drawScoreboard, drawControlBar, drawBanner } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
window.__graniteClack = (s) => clack(s);

const state = {
  phase: "title", mode: "ai", difficulty: "club",
  end: 1, totalEnds: DEFAULT_ENDS, hammer: 0, turn: 1,
  score: [0, 0], endScores: [], stones: [], thrown: [0, 0],
  aimY: SHEET.centreY, spin: 0.8, power: 316, charging: false,
  chargeDir: 1, active: null, sweeping: false, sweepHeld: false,
  aiTimer: 0, aiPlan: null, message: "", hint: "", banner: null,
  fgzSnapshot: null, shotCall: "", time: 0, brushTimer: 0,
};
let buttons = [];

function isHumanTurn() {
  return state.mode === "2p" || state.turn === 0;
}

function startMatch(mode, difficulty) {
  state.mode = mode; state.difficulty = difficulty;
  state.end = 1; state.score = [0, 0]; state.endScores = [];
  state.hammer = 0;
  startEnd();
}

function startEnd() {
  state.stones = []; state.thrown = [0, 0];
  state.turn = 1 - state.hammer; // hammer throws last
  state.banner = null;
  beginTurn();
}

function beginTurn() {
  state.phase = "aim";
  state.aimY = SHEET.centreY; state.spin = 0.8; state.power = 316;
  state.charging = false; state.active = null; state.sweeping = false;
  const team = TEAMS[state.turn];
  const stoneNo = state.thrown[state.turn] + 1;
  const hammerNote = state.turn === state.hammer && stoneNo === STONES_PER_END
    ? " — the hammer!" : "";
  if (isHumanTurn()) {
    state.message = `${team.name} to throw · stone ${stoneNo} of 8${hammerNote}`;
    state.hint = "Mouse aims the broom · Q/E sets the turn · hold mouse or Space for weight, release to deliver";
    state.aiPlan = null;
  } else {
    state.aiPlan = planAiShot(state);
    state.shotCall = state.aiPlan.call;
    state.message = `North skip calls: ${state.aiPlan.call}`;
    state.hint = "Watch the line — you will sweep your own stones, not theirs.";
    state.aiTimer = 1.5;
  }
  statusEl.textContent = state.message;
}

function deliver(aimY, speed, spin) {
  const stone = makeStone(state.turn, SHEET.hackX, SHEET.centreY);
  const dx = SHEET.buttonX - SHEET.hackX, dy = aimY - SHEET.centreY;
  const len = Math.hypot(dx, dy);
  stone.vx = speed * dx / len; stone.vy = speed * dy / len;
  stone.spin = spin; stone.moving = true;
  state.fgzSnapshot = state.stones
    .filter((s) => s.team !== state.turn && inFreeGuardZone(s))
    .map((s) => ({ stone: s, x: s.x, y: s.y }));
  state.stones.push(stone);
  state.active = stone;
  state.thrown[state.turn]++;
  state.phase = "sliding";
  state.sweeping = false;
  state.message = isHumanTurn()
    ? "Stone away — SWEEP to carry it farther and straighter!"
    : `North delivers — ${state.shotCall.toLowerCase()}.`;
  state.hint = isHumanTurn()
    ? "Hold mouse or Space to sweep · let go to let it curl"
    : "Granite on pebble: listen to it rumble down the sheet.";
}

function settleShot() {
  const stone = state.active;
  setRumble(0, false);
  // Hog-line rule: an untouched stone that never crosses is removed.
  if (stone && !stone.out && !stone.touched && stone.x < SHEET.hogX) {
    stone.out = true;
    state.message = "Hogged! The stone never crossed the hog line — removed.";
  }
  // Free guard zone: no taking out guards with the first five stones.
  const totalThrown = state.thrown[0] + state.thrown[1];
  if (totalThrown <= 5 && state.fgzSnapshot) {
    for (const snap of state.fgzSnapshot) {
      if (snap.stone.out || snap.stone.x !== snap.x || snap.stone.y !== snap.y) {
        snap.stone.out = false; snap.stone.x = snap.x; snap.stone.y = snap.y;
        snap.stone.vx = 0; snap.stone.vy = 0;
        if (stone) stone.out = true;
        state.message = "Free guard zone! Guard restored, shooter removed.";
      }
    }
  }
  state.active = null; state.sweeping = false;
  const counting = countingStones(state.stones);
  if (counting.length >= 3) crowdCheer(true);

  if (state.thrown[0] >= STONES_PER_END && state.thrown[1] >= STONES_PER_END) {
    finishEnd();
    return;
  }
  state.turn = 1 - state.turn;
  const note = state.message.startsWith("Hogged") || state.message.startsWith("Free")
    ? state.message : "";
  beginTurn();
  if (note) state.hint = note + "  ·  " + state.hint;
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  if (result.team >= 0) state.score[result.team] += result.points;
  state.endScores.push(result.team === -1 ? [0, 0]
    : result.team === 0 ? [result.points, 0] : [0, result.points]);
  state.hammer = nextHammer(state.hammer, result);
  state.phase = "endSummary";
  const last = state.end >= state.totalEnds;
  const tied = state.score[0] === state.score[1];
  state.banner = {
    title: `END ${state.end} — ${describeResult(result, TEAMS.map((t) => t.name))}`,
    sub: `Score: You ${state.score[0]} — ${state.score[1]} North\n` +
      (last && !tied ? "That is the match."
        : last && tied ? "Tied — one extra end decides it."
        : `${TEAMS[state.hammer].name} hold the hammer next end.`),
  };
  state.message = state.banner.title;
  state.hint = "Click or press Enter to continue.";
  crowdCheer(result.points >= 2);
}

function continueAfterEnd() {
  if (state.end >= state.totalEnds && state.score[0] !== state.score[1]) {
    state.phase = "matchOver";
    const winner = state.score[0] > state.score[1] ? 0 : 1;
    state.banner = {
      title: winner === 0 ? "YOU WIN THE MATCH!" : "NORTH WIN THE MATCH",
      sub: `Final score: You ${state.score[0]} — ${state.score[1]} North\n` +
        state.endScores.map((e, i) => `E${i + 1}: ${e[0]}–${e[1]}`).join("   "),
    };
    state.message = state.banner.title;
    state.hint = "Click or press Enter for a rematch.";
    crowdCheer(true);
    return;
  }
  if (state.end >= state.totalEnds) state.totalEnds++; // extra end
  state.end++;
  startEnd();
}

function update(dt) {
  state.time += dt;
  if (state.phase === "aim" && !isHumanTurn()) {
    state.aiTimer -= dt;
    state.aimY += (state.aiPlan.aimY - state.aimY) * Math.min(1, dt * 3);
    state.spin = state.aiPlan.spin;
    state.power += (state.aiPlan.speed - state.power) * Math.min(1, dt * 3);
    if (state.aiTimer <= 0) {
      deliver(state.aiPlan.aimY, state.aiPlan.speed, state.aiPlan.spin);
    }
  }
  if (state.phase === "aim" && state.charging) {
    state.power += state.chargeDir * dt * 260;
    if (state.power >= POWER.max) { state.power = POWER.max; state.chargeDir = -1; }
    if (state.power <= POWER.min) { state.power = POWER.min; state.chargeDir = 1; }
  }
  if (state.phase === "sliding") {
    const human = state.mode === "2p" || state.active.team === 0;
    state.sweeping = human ? state.sweepHeld
      : stoneSpeed(state.active) > 90 && state.active.x > 480;
    if (state.sweeping) {
      state.brushTimer -= dt;
      if (state.brushTimer <= 0) { brushStroke(); state.brushTimer = 0.22; }
    }
    stepStones(state.stones, dt, state.sweeping, state.active.id);
    setRumble(stoneSpeed(state.active) / 700, state.sweeping);
    if (!anyMoving(state.stones)) settleShot();
  }
}

function draw() {
  buttons = [];
  drawRink(ctx);
  if (state.phase === "aim") {
    drawAim(ctx, state, predictPath(state.aimY, state.power, state.spin));
    const ghost = makeStone(state.turn, SHEET.hackX, SHEET.centreY);
    ghost.angle = 0.6;
    drawStone(ctx, ghost, true);
  }
  const counting = new Set(countingStones(state.stones).map((s) => s.id));
  for (const stone of state.stones) {
    if (stone.out) continue;
    if (state.active && stone.id === state.active.id) {
      drawSweepers(ctx, stone, state.sweeping, state.time);
    }
    drawStone(ctx, stone, counting.has(stone.id));
  }
  drawScoreboard(ctx, state);
  drawControlBar(ctx, state);
  if (state.phase === "title") drawTitle();
  if (state.banner && (state.phase === "endSummary" || state.phase === "matchOver")) {
    drawBanner(ctx, state.banner.title, state.banner.sub);
  }
}

function drawTitle() {
  ctx.fillStyle = "rgba(5,18,32,0.62)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.font = "900 74px system-ui, sans-serif";
  ctx.fillText("GRANITE & ICE", VIEW.width / 2, 196);
  ctx.font = "600 24px system-ui, sans-serif"; ctx.fillStyle = "#cfeaff";
  ctx.fillText("A full curling match: guards, draws, take-outs, the hammer — and sweeping that bends the line.",
    VIEW.width / 2, 240);
  const options = [
    ["1 · Play North (Club)", () => startMatch("ai", "club")],
    ["2 · Play North (Pro skip)", () => startMatch("ai", "pro")],
    ["3 · Two players, one mouse", () => startMatch("2p", "club")],
    [`Ends: ${state.totalEnds} — click to change`, () => {
      state.totalEnds = state.totalEnds === 8 ? 4 : state.totalEnds === 4 ? 10 : 8;
    }],
  ];
  options.forEach(([label, action], i) => {
    const x = VIEW.width / 2 - 250, y = 292 + i * 66, w = 500, h = 52;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14);
    ctx.fillStyle = "rgba(18,58,94,0.95)"; ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 23px system-ui, sans-serif";
    ctx.fillText(label, VIEW.width / 2, y + 35);
    buttons.push({ x, y, w, h, action });
  });
  ctx.font = "600 18px system-ui, sans-serif"; ctx.fillStyle = "#9fd0ee";
  ctx.fillText("Mouse aims · Q/E turn · hold & release for weight · hold again to sweep · M mute",
    VIEW.width / 2, 292 + options.length * 66 + 34);
}

// ---- Input -------------------------------------------------------------
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}

canvas.addEventListener("mousemove", (event) => {
  const pos = canvasPos(event);
  if (state.phase === "aim" && isHumanTurn()) {
    state.aimY = Math.max(SHEET.top + 30, Math.min(SHEET.bottom - 30, pos.y));
  }
});

canvas.addEventListener("mousedown", (event) => {
  ensureAudio();
  const pos = canvasPos(event);
  const hit = buttons.find((b) => pos.x >= b.x && pos.x <= b.x + b.w &&
    pos.y >= b.y && pos.y <= b.y + b.h);
  if (hit) { hit.action(); return; }
  if (state.phase === "endSummary") { continueAfterEnd(); return; }
  if (state.phase === "matchOver") { state.phase = "title"; state.banner = null; return; }
  if (state.phase === "aim" && isHumanTurn()) {
    state.charging = true; state.power = POWER.min; state.chargeDir = 1;
  }
  if (state.phase === "sliding") state.sweepHeld = true;
});

window.addEventListener("mouseup", () => {
  if (state.phase === "aim" && state.charging) {
    state.charging = false;
    deliver(state.aimY, state.power, state.spin);
  }
  state.sweepHeld = false;
});

window.addEventListener("keydown", (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (state.phase === "title") {
    if (key === "1") startMatch("ai", "club");
    if (key === "2") startMatch("ai", "pro");
    if (key === "3") startMatch("2p", "club");
    return;
  }
  if ((state.phase === "endSummary" || state.phase === "matchOver") &&
      (key === "enter" || key === " ")) {
    if (state.phase === "endSummary") continueAfterEnd();
    else { state.phase = "title"; state.banner = null; }
    return;
  }
  if (key === "q") state.spin = Math.max(-1, state.spin - 0.2);
  if (key === "e") state.spin = Math.min(1, state.spin + 0.2);
  if (key === "arrowup") state.aimY -= 6;
  if (key === "arrowdown") state.aimY += 6;
  if (key === " " && !event.repeat) {
    event.preventDefault();
    if (state.phase === "aim" && isHumanTurn() && !state.charging) {
      state.charging = true; state.power = POWER.min; state.chargeDir = 1;
    }
    if (state.phase === "sliding") state.sweepHeld = true;
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key !== " ") return;
  if (state.phase === "aim" && state.charging) {
    state.charging = false;
    deliver(state.aimY, state.power, state.spin);
  }
  state.sweepHeld = false;
});

// ---- Staged scenes for screenshots (?shot=cover|play|end|score) -------
function place(team, x, y, angle = 0.7) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  state.stones.push(s);
  return s;
}

function stageHouse() {
  place(1, SHEET.buttonX - 8, SHEET.centreY - 26, 0.4);   // North lying shot
  place(0, SHEET.buttonX + 34, SHEET.centreY + 30, 1.2);  // You second
  place(0, SHEET.buttonX - 62, SHEET.centreY + 52, 2.1);
  place(1, SHEET.buttonX - 96, SHEET.centreY - 74, 0.9);
  place(0, SHEET.buttonX - 238, SHEET.centreY - 18, 1.7); // guard
  place(1, SHEET.buttonX - 262, SHEET.centreY + 66, 2.8);
  place(0, SHEET.buttonX + 78, SHEET.centreY - 58, 0.2);
}

function stageShot(name) {
  state.mode = "ai"; state.difficulty = "club";
  if (name === "cover") {
    state.end = 4; state.score = [5, 4]; state.hammer = 0;
    state.thrown = [6, 6]; state.turn = 0;
    stageHouse();
    const sliding = place(0, 640, SHEET.centreY - 44, 1.1);
    sliding.vx = 300; sliding.vy = 26; sliding.spin = 0.8;
    for (let i = 0; i < 26; i++) {
      sliding.trail.push({ x: 640 - i * 13, y: SHEET.centreY - 44 - i * 1.15 });
    }
    state.active = sliding; state.phase = "sliding"; state.sweeping = true;
    state.power = 428; state.spin = 0.8;
    state.message = "Stone away — SWEEP to carry it farther and straighter!";
    state.hint = "Hold mouse or Space to sweep · let go to let it curl · End 4, hammer with You";
  } else if (name === "play") {
    state.end = 2; state.score = [2, 1]; state.hammer = 1;
    state.thrown = [3, 4]; state.turn = 0;
    place(1, SHEET.buttonX - 14, SHEET.centreY + 12, 0.5);
    place(0, SHEET.buttonX + 52, SHEET.centreY - 44, 1.4);
    place(1, SHEET.buttonX - 232, SHEET.centreY - 30, 2.2);
    place(0, SHEET.buttonX - 150, SHEET.centreY + 88, 0.8);
    state.phase = "aim"; state.aimY = SHEET.centreY - 58;
    state.spin = -0.8; state.power = 322;
    state.message = "You to throw · stone 4 of 8 — draw around the guard";
    state.hint = "Mouse aims the broom · Q/E sets the turn · hold for weight, release to deliver";
  } else if (name === "end") {
    state.end = 6; state.score = [6, 5]; state.hammer = 0;
    state.thrown = [8, 8]; state.turn = 0;
    stageHouse();
    place(0, SHEET.buttonX + 6, SHEET.centreY + 4, 1.9);
    state.phase = "endSummary";
    state.banner = {
      title: "END 6 — You score 2 points.",
      sub: "Score: You 6 — 5 North\nNorth hold the hammer next end.",
    };
    state.message = "END 6 — You score 2 points.";
    state.hint = "Click or press Enter to continue.";
    state.power = 316;
  } else if (name === "score") {
    state.end = 8; state.score = [7, 7]; state.hammer = 0;
    state.thrown = [7, 8]; state.turn = 0;
    stageHouse();
    state.phase = "aim"; state.aimY = SHEET.centreY + 10;
    state.spin = 0.6; state.power = 316;
    state.message = "You to throw · stone 8 of 8 — the hammer, for the match!";
    state.hint = "Draw weight to the button wins it · sweep it home if it is light";
  }
  statusEl.textContent = state.message;
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else {
  // A live house behind the title, so the game shows itself at once.
  state.end = 4; state.score = [5, 4]; state.hammer = 0;
  state.thrown = [5, 5]; state.turn = 0;
  stageHouse();
  state.message = "Granite & Ice — a full curling match";
  state.hint = "Pick a game above to step onto the ice.";
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
