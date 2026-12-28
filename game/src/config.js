// Sheet geometry, teams and shot weights for Granite & Ice.
// The sheet is drawn left-to-right: hack on the left, house on the right,
// seen from directly above so the whole end reads at a glance.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 56, right: 1224, top: 92, bottom: 612,
  centreY: 352,
  hackX: 150, hogX: 742, buttonX: 1046, backX: 1188,
  houseRadius: 108, eightFoot: 72, fourFoot: 36, buttonRadius: 13,
  stoneRadius: 15,
};

export const TEAMS = [
  { id: 0, name: "You", short: "YOU", handle: "#d7263d", handleDark: "#8f1224", ink: "#ffd9de" },
  { id: 1, name: "North", short: "NOR", handle: "#f2b705", handleDark: "#9a7300", ink: "#fff0bd" },
];

// Ice physics in pixels and seconds. A draw at DRAW_SPEED from the hack
// stops on the button: v^2 = 2 * friction * distance.
export const ICE = {
  friction: 54,          // px/s^2 of sliding deceleration on fresh ice
  sweptFriction: 0.52,   // sweeping polishes the pebble: far less drag
  curl: 21,              // peak lateral acceleration from the turn
  sweptCurl: 0.42,       // sweeping also straightens the line
  restitution: 0.93,     // granite on granite is nearly elastic
  stopSpeed: 4,
};

export const WEIGHTS = [
  { name: "Guard", speed: 268, note: "stop in front of the house" },
  { name: "Draw", speed: 316, note: "come to rest on the button" },
  { name: "Hit", speed: 428, note: "remove a stone and stay" },
  { name: "Peel", speed: 545, note: "blast everything out" },
];

export const POWER = { min: 215, max: 585 };
export const STONES_PER_END = 8;
export const DEFAULT_ENDS = 8;
