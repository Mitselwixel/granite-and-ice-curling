// The North skip: reads the house, then calls a draw, a guard or a
// take-out, and throws it with human error that shrinks on Pro.
import { SHEET, WEIGHTS } from "./config.js";
import { distanceToButton, inHouse, countingStones } from "./scoring.js";

function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function planAiShot(state) {
  const me = state.turn, foe = 1 - me;
  const counting = countingStones(state.stones);
  const foeCounting = counting.length && counting[0].team === foe;
  const myBest = state.stones.filter((s) => s.team === me && inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const lastStone = state.thrown[me] === 7;
  const hasHammer = state.hammer === me;
  let call, aimY, speed, spin = Math.random() < 0.5 ? -0.8 : 0.8;

  if (foeCounting && counting.length >= 2 && !lastStone) {
    // Two against us: peel the shot stone out of the house.
    const target = counting[0];
    call = "Peel — clear the house";
    aimY = target.y; speed = WEIGHTS[3].speed; spin *= 0.35;
  } else if (foeCounting) {
    const target = counting[0];
    const guardInWay = state.stones.some((s) => !s.out && s.team === foe &&
      s.x > SHEET.hogX && s.x < target.x - 40 &&
      Math.abs(s.y - target.y) < 34);
    if (guardInWay && !lastStone) {
      call = "Draw around the guard";
      aimY = target.y + (target.y > SHEET.centreY ? 74 : -74);
      speed = WEIGHTS[1].speed + 8;
    } else {
      call = "Take-out on the shot stone";
      aimY = target.y; speed = WEIGHTS[2].speed; spin *= 0.4;
    }
  } else if (myBest && !lastStone && Math.random() < 0.55) {
    call = "Guard the shot stone";
    aimY = myBest.y; speed = WEIGHTS[0].speed; spin *= 0.5;
  } else if (hasHammer && lastStone && !counting.length) {
    call = "Draw for the point";
    aimY = SHEET.centreY; speed = WEIGHTS[1].speed;
  } else {
    call = counting.length ? "Draw in for another" : "Draw to the button";
    aimY = SHEET.centreY + (Math.random() * 36 - 18);
    speed = WEIGHTS[1].speed + (Math.random() * 10 - 5);
  }

  const err = state.difficulty === "pro" ? 0.45 : 1;
  aimY += gauss() * 13 * err;
  speed += gauss() * 11 * err;
  spin += gauss() * 0.12 * err;
  return { call, aimY, speed, spin: Math.max(-1, Math.min(1, spin)) };
}
