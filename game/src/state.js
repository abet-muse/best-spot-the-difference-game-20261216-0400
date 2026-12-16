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
    // Soft timeout: the cover promises a clock that runs out, so
    // hitting 0:00 says so once per scene attempt (message + red
    // clock) instead of clamping silently. Play continues; only
    // the clear time-bonus is gone (secondsLeft * 2 = 0).
    timeoutNotified: false,
    score: 0,
    // Net score each scene has contributed (finds + clear bonus
    // - hint costs). Restarting a scene deducts its positive net,
    // so find -> R -> find cannot farm score.
    sceneScore: SCENES.map(() => 0),
    streak: 0,
    // Each scene's clock and paid hint survive a visit to another
    // chapter: switching away and back must not refill the clock
    // (inflating the clear time-bonus) or eat a hint already paid
    // for. goScene saves the live fields here on exit and restores
    // the target scene's on entry; restartScene resets its slot.
    sceneAttempt: SCENES.map(() => ({
      secondsLeft: SCENE_SECONDS,
      timeoutNotified: false,
      hintIndex: -1,
      hintUntil: 0,
      secondsSinceFind: 0,
    })),
    message: SCENES[0].intro,
    cleared: false,
    hintIndex: -1,
    hintUntil: 0,
    lastMiss: null,
    lastFind: null,
    warmCounts: SCENES.map((s) => s.diffs.map(() => 0)),
    lastClickAt: -Infinity,
    secondsSinceFind: 0,
    stuckNudgeShown: SCENES.map(() => false),
  };
}

export function remaining(game) {
  return SCENES[game.scene].diffs.length - game.found[game.scene].size;
}

// The finale fires only when every chapter is cleared — clearing
// Chapter Three alone (a card jump) still shows its scene modal.
export function allCleared(game) {
  return SCENES.every((s, i) => game.found[i].size === s.diffs.length);
}

// Play again after the finale is a fresh hunt, not a jump back to
// a cleared Chapter One modal: every accumulator resets in place
// (the caller holds the only reference to `game`).
export function resetGame(game) {
  Object.assign(game, newGame());
}

// A click at plate-fraction (x, y). Returns "found" | "miss" | "done".
// A near-miss within 1.65 radii of an unfound difference still costs
// five seconds, but says so — tiny baked differences (signal lantern,
// baubles) should not read as false leads when clicked a few pixels
// off. Guardrails against farming it as radar: at most two warm
// replies per difference, and clicks faster than 600ms apart never
// get one. The marker sits on the click, never on the target.
export function clickPlate(game, x, y) {
  if (game.cleared) return "done";
  const now = performance.now();
  const rapid = now - game.lastClickAt < 600;
  game.lastClickAt = now;
  const diffs = SCENES[game.scene].diffs;
  let best = -1;
  let bestDist = Infinity;
  let warm = -1;
  let warmRatio = Infinity;
  diffs.forEach((d, i) => {
    if (game.found[game.scene].has(i)) return;
    const dist = Math.hypot(x - d.x, (y - d.y) * 0.5625);
    // hitR decouples click forgiveness from the drawn ring: a ring
    // tightened to frame its object (the bakery awning) keeps the
    // wider hit circle players already earned.
    const hitR = d.hitR ?? d.r;
    if (dist < hitR && dist < bestDist) {
      best = i;
      bestDist = dist;
    }
    const ratio = dist / hitR;
    if (ratio >= 1 && ratio < 1.65 && ratio < warmRatio) {
      warm = i;
      warmRatio = ratio;
    }
  });
  if (best >= 0) {
    game.found[game.scene].add(best);
    game.secondsSinceFind = 0;
    game.streak += 1;
    const points = 100 + Math.min(50, game.streak * 10);
    game.score += points;
    game.sceneScore[game.scene] += points;
    // Floater anchor: the difference centre, find points only
    // (the clear time-bonus stays in the modal/HUD, not floated).
    game.lastFind = { index: best, scene: game.scene, x: diffs[best].x, y: diffs[best].y, points, at: now };
    game.message = "Found: " + diffs[best].label + ".";
    // A paid hint survives finding a different difference: only
    // finding the hinted one (or clearing the scene) spends it,
    // so re-pressing Hint to extend the glow stays free.
    if (best === game.hintIndex || remaining(game) === 0) {
      game.hintIndex = -1;
      game.hintUntil = 0;
    }
    if (remaining(game) === 0) {
      game.cleared = true;
      // Whole seconds only, matching the clock face: a fractional
      // bonus leaked into the HUD/modal score (942.8278...).
      const timeBonus = Math.floor(Math.max(0, game.secondsLeft)) * 2;
      game.score += timeBonus;
      game.sceneScore[game.scene] += timeBonus;
      game.message = allCleared(game)
        ? "Every difference found — all three chapters cleared!"
        : "Every difference found — scene cleared!";
    }
    return "found";
  }
  game.misses[game.scene] += 1;
  game.streak = 0;
  game.secondsLeft = Math.max(0, game.secondsLeft - 5);
  const isWarm =
    warm >= 0 && !rapid && game.warmCounts[game.scene][warm] < 2;
  if (isWarm) game.warmCounts[game.scene][warm] += 1;
  game.message = isWarm
    ? "Close — look right around there (-5s)"
    : "Not there — five seconds melt away.";
  // A miss can be what empties the clock: say so in the same
  // breath, once, rather than leaving a silent 0:00.
  if (game.secondsLeft === 0 && !game.timeoutNotified) {
    game.timeoutNotified = true;
    game.message += " The clock ran out — keep hunting, no time bonus left.";
  }
  game.lastMiss = { x, y, at: now, warm: isWarm };
  return "miss";
}

// The subtlest difference still unfound: lowest subtletyRank wins,
// list order breaks ties, a missing rank counts as most obvious.
export function selectSubtlestUnfoundDiff(game) {
  const diffs = SCENES[game.scene].diffs;
  let best = -1;
  let bestRank = Infinity;
  diffs.forEach((d, i) => {
    if (game.found[game.scene].has(i)) return;
    const rank = d.subtletyRank ?? Number.MAX_SAFE_INTEGER;
    if (rank < bestRank) {
      best = i;
      bestRank = rank;
    }
  });
  return best;
}

// The hint lantern glows near the subtlest unfound difference — the
// one the player is least likely to spot unaided — and never finds
// it. It stays on that target across presses until it is found;
// pressing again while the glow is lit only extends it, free.
export function useHint(game) {
  if (game.cleared) return -1;
  const target = selectSubtlestUnfoundDiff(game);
  if (target < 0) return -1;
  const now = performance.now();
  if (game.hintIndex === target && now < game.hintUntil) {
    game.hintUntil = now + 2600;
    return game.hintIndex;
  }
  game.hints[game.scene] += 1;
  const hintCost = Math.min(30, game.score);
  game.score -= hintCost;
  game.sceneScore[game.scene] -= hintCost;
  game.streak = 0;
  game.hintIndex = target;
  game.hintUntil = now + 2600;
  game.message = "Hint active — search inside the dashed rings.";
  return game.hintIndex;
}

function saveSceneAttempt(game) {
  game.sceneAttempt[game.scene] = {
    secondsLeft: game.secondsLeft,
    timeoutNotified: game.timeoutNotified,
    hintIndex: game.hintIndex,
    hintUntil: game.hintUntil,
    secondsSinceFind: game.secondsSinceFind,
  };
}

export function goScene(game, index) {
  saveSceneAttempt(game);
  game.scene = Math.max(0, Math.min(SCENES.length - 1, index));
  const saved = game.sceneAttempt[game.scene];
  game.secondsLeft = saved.secondsLeft;
  game.timeoutNotified = saved.timeoutNotified;
  game.secondsSinceFind = saved.secondsSinceFind;
  game.hintIndex = saved.hintIndex;
  game.hintUntil = saved.hintUntil;
  game.cleared = remaining(game) === 0;
  // A hint that expired while the player was in another chapter
  // is spent on return, before any status line can claim it live;
  // a still-lit hint keeps its rings and says so. A cleared scene
  // keeps its final clock and never re-announces the timeout.
  if (game.cleared || performance.now() >= game.hintUntil) {
    game.hintIndex = -1;
    game.hintUntil = 0;
  }
  game.lastMiss = null;
  game.lastFind = null;
  game.message = game.hintIndex >= 0
    ? "Hint active — search inside the dashed rings."
    : SCENES[game.scene].intro;
}

export function restartScene(game) {
  // Hand back this scene's positive net score before resetting it:
  // restarting is a fresh attempt, not a score fountain. A negative
  // net (hint bought, nothing found) is not refunded.
  game.score = Math.max(0, game.score - Math.max(0, game.sceneScore[game.scene]));
  game.sceneScore[game.scene] = 0;
  game.found[game.scene] = new Set();
  game.misses[game.scene] = 0;
  game.hints[game.scene] = 0;
  game.warmCounts[game.scene] = SCENES[game.scene].diffs.map(() => 0);
  game.secondsSinceFind = 0;
  game.stuckNudgeShown[game.scene] = false;
  game.lastMiss = null;
  game.lastFind = null;
  game.secondsLeft = SCENE_SECONDS;
  game.timeoutNotified = false;
  game.cleared = false;
  game.streak = 0;
  game.hintIndex = -1;
  game.hintUntil = 0;
  game.message = SCENES[game.scene].intro;
  // The saved slot resets with the live fields, so a stale clock
  // or hint cannot leak back in on the next visit.
  saveSceneAttempt(game);
}

export function tick(game, dtSeconds) {
  if (game.cleared) return;
  // Hint glow expiry: drop the spent hint and its status line
  // (only if no newer find/miss message has replaced it). A
  // staged hintUntil of Infinity never expires.
  if (game.hintIndex >= 0 && performance.now() >= game.hintUntil) {
    game.hintIndex = -1;
    game.hintUntil = 0;
    if (game.message === "Hint active — search inside the dashed rings.") {
      game.message = SCENES[game.scene].intro;
    }
  }
  game.secondsLeft = Math.max(0, game.secondsLeft - dtSeconds);
  game.secondsSinceFind += dtSeconds;
  // One stuck nudge per scene: after 3 misses or 45s without a find,
  // point at the Hint button (no location leak, no plate noise). It
  // yields to immediate click feedback — a fresh miss message keeps
  // the slot for 2.5s first — then persists until the next find,
  // miss or hint replaces it. Staged screenshot states never tick,
  // so captures stay clean.
  const stuck =
    game.misses[game.scene] >= 3 || game.secondsSinceFind >= 45;
  const missFresh =
    game.lastMiss && performance.now() - game.lastMiss.at < 2500;
  if (stuck && !missFresh && !game.stuckNudgeShown[game.scene]) {
    game.stuckNudgeShown[game.scene] = true;
    game.message =
      "Stuck on the remaining differences? Try Hint to highlight a subtle spot.";
  }
  // Soft timeout, once per attempt, after the stuck nudge so the
  // clock news wins the tick it lands on. Clicks, finds and hints
  // all keep working at 0:00; the red clock (main.js) persists.
  if (game.secondsLeft === 0 && !game.timeoutNotified) {
    game.timeoutNotified = true;
    game.message =
      "The clock ran out — keep hunting, no time bonus left.";
  }
}
