// Hunt state: which scene, what has been found, the clock and score.
// Pure logic, no DOM — render.js paints whatever this holds.

import { SCENES } from "./levels.js";

export const SCENE_SECONDS = 150;

export function newGame() {
  return {
    scene: 0,
    found: SCENES.map(() => new Set()),
    misses: SCENES.map(() => 0),
    hints: SCENES.map(() => 0),
    secondsLeft: SCENE_SECONDS,
    score: 0,
    streak: 0,
    message: SCENES[0].intro,
    cleared: false,
    hintIndex: -1,
    hintUntil: 0,
    lastMiss: null,
  };
}

export function remaining(game) {
  return SCENES[game.scene].diffs.length - game.found[game.scene].size;
}

// A click at plate-fraction (x, y). Returns "found" | "miss" | "done".
export function clickPlate(game, x, y) {
  if (game.cleared) return "done";
  const diffs = SCENES[game.scene].diffs;
  let best = -1;
  let bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (game.found[game.scene].has(i)) return;
    const dist = Math.hypot(x - d.x, (y - d.y) * 0.5625);
    if (dist < d.r && dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  });
  if (best >= 0) {
    game.found[game.scene].add(best);
    game.streak += 1;
    game.score += 100 + Math.min(50, game.streak * 10);
    game.message = "Found: " + diffs[best].label + ".";
    game.hintIndex = -1;
    if (remaining(game) === 0) {
      game.cleared = true;
      game.score += Math.max(0, game.secondsLeft) * 2;
      game.message = "Every difference found — scene cleared!";
    }
    return "found";
  }
  game.misses[game.scene] += 1;
  game.streak = 0;
  game.secondsLeft = Math.max(0, game.secondsLeft - 5);
  game.message = "Not there — five seconds melt away.";
  game.lastMiss = { x, y, at: performance.now() };
  return "miss";
}

// The hint lantern glows near one unfound difference; it never finds it.
export function useHint(game) {
  if (game.cleared) return -1;
  const diffs = SCENES[game.scene].diffs;
  const open = diffs.map((_, i) => i).filter((i) => !game.found[game.scene].has(i));
  if (!open.length) return -1;
  game.hints[game.scene] += 1;
  game.score = Math.max(0, game.score - 30);
  game.hintIndex = open[0];
  game.hintUntil = performance.now() + 2600;
  game.message = "The hint lantern flickers… follow its glow.";
  return game.hintIndex;
}

export function goScene(game, index) {
  game.scene = Math.max(0, Math.min(SCENES.length - 1, index));
  game.secondsLeft = SCENE_SECONDS;
  game.cleared = remaining(game) === 0;
  game.hintIndex = -1;
  game.lastMiss = null;
  game.message = SCENES[game.scene].intro;
}

export function restartScene(game) {
  game.found[game.scene] = new Set();
  game.misses[game.scene] = 0;
  game.hints[game.scene] = 0;
  game.secondsLeft = SCENE_SECONDS;
  game.cleared = false;
  game.streak = 0;
  game.hintIndex = -1;
  game.message = SCENES[game.scene].intro;
}

export function tick(game, dtSeconds) {
  if (game.cleared) return;
  game.secondsLeft = Math.max(0, game.secondsLeft - dtSeconds);
}
