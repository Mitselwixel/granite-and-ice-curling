// End scoring the curling way: only the team with the stone closest
// to the button scores, one point per stone beating the opponent's best.
import { SHEET } from "./config.js";

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.buttonX, stone.y - SHEET.centreY);
}

export function inHouse(stone) {
  return !stone.out &&
    distanceToButton(stone) <= SHEET.houseRadius + SHEET.stoneRadius;
}

// Stones currently counting, best first, for the live "lying" readout.
export function countingStones(stones) {
  const live = stones.filter(inHouse)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!live.length) return [];
  const bestTeam = live[0].team;
  const oppBest = live.find((s) => s.team !== bestTeam);
  const limit = oppBest ? distanceToButton(oppBest) : Infinity;
  return live.filter((s) => s.team === bestTeam && distanceToButton(s) < limit);
}

export function scoreEnd(stones) {
  const counting = countingStones(stones);
  if (!counting.length) return { team: -1, points: 0, counting };
  return { team: counting[0].team, points: counting.length, counting };
}

// The hammer (last stone) passes to the team that did not score;
// a blank end keeps the hammer where it is.
export function nextHammer(hammer, result) {
  if (result.team === -1) return hammer;
  return 1 - result.team;
}

// Free guard zone: in front of the house, between hog line and tee line.
export function inFreeGuardZone(stone) {
  return !stone.out && stone.x > SHEET.hogX &&
    stone.x < SHEET.buttonX && !inHouse(stone) &&
    Math.abs(stone.y - SHEET.centreY) < SHEET.houseRadius;
}

export function describeResult(result, teamNames) {
  if (result.team === -1) return "Blank end — no score, hammer stays.";
  const word = result.points === 1 ? "point" : "points";
  return `${teamNames[result.team]} score ${result.points} ${word}.`;
}
