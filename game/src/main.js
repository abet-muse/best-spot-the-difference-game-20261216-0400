// Frostlight: Second Snowfall — bootstrap, painting and input.
// The state module owns the rules; this file only shows them and
// forwards clicks and keys. A ?scene=&found=&score=&clock= query can
// stage a real mid-hunt state (used for the entry screenshots).

import { SCENES } from "./levels.js";
import {
  newGame, remaining, clickPlate, useHint, goScene, restartScene, tick,
  selectSubtlestUnfoundDiff, allCleared, resetGame,
} from "./state.js";
import { chime } from "./sound.js";
import { discoveryMarkup, spawnDiscovery } from "./juice.js";

const game = newGame();
// The clear modal can be dismissed to admire all five rings; the
// dismissal is view-only state, reset whenever the scene changes
// or stops being cleared, so a fresh clear always shows it.
let clearDismissed = false;
let clearScene = -1;
const $ = (id) => document.getElementById(id);
const plates = [$("plateA"), $("plateB")];

function stageFromQuery() {
  const q = new URLSearchParams(location.search);
  if (!q.has("scene")) return;
  goScene(game, Number(q.get("scene")) || 0);
  const found = (q.get("found") || "").split(",").filter((s) => s !== "");
  found.forEach((s) => game.found[game.scene].add(Number(s)));
  if (q.has("score")) game.score = Number(q.get("score")) || 0;
  if (q.has("clock")) game.secondsLeft = Number(q.get("clock")) || 0;
  if (q.has("misses")) game.misses[game.scene] = Number(q.get("misses")) || 0;
  if (q.has("streak")) game.streak = Number(q.get("streak")) || 0;
  if (remaining(game) === 0 && found.length) {
    game.cleared = true;
    game.message = "Every difference found — scene cleared!";
  } else if (found.length) {
    const last = SCENES[game.scene].diffs[Number(found[found.length - 1])];
    if (last) game.message = "Found: " + last.label + ".";
  }
  // ?hint=1 stages the hint lantern lit on the subtlest unfound
  // difference, exactly as useHint leaves it (streak spent, glow
  // held at peak instead of pulsing, so a still capture reads).
  if (q.has("hint") && !game.cleared) {
    const target = selectSubtlestUnfoundDiff(game);
    if (target >= 0) {
      game.hints[game.scene] = 1;
      game.streak = 0;
      game.hintIndex = target;
      game.hintUntil = Infinity;
      game.message = "Hint active — search inside the dashed rings.";
    }
  }
  // ?juice=1 freezes the discovery moment on the last staged
  // find (gold burst + COMBO badge at the live streak), exactly
  // as spawnDiscovery leaves it mid-flight in real play, so a
  // still capture catches the game alive. juiceDx/juiceDy move
  // the badge clear of unfound differences. Combo never exceeds
  // the found count.
  if (q.has("juice") && found.length && !game.cleared) {
    game.stagedJuice = {
      index: Number(found[found.length - 1]),
      combo: Math.min(game.streak, found.length),
      badgeDx: Number(q.get("juiceDx")) || 132,
      badgeDy: Number(q.get("juiceDy")) || -104,
    };
  }
  game.staged = true;
}

function ringEl(d, freshAgeMs) {
  const el = document.createElement("div");
  el.className = "ring";
  // Pop-in for the just-found ring only. paint() rebuilds ring DOM
  // twice a second, so a negative delay pins the animation to the
  // find moment instead of restarting it on every repaint.
  if (freshAgeMs >= 0 && freshAgeMs < 380) {
    el.classList.add("fresh");
    el.style.animationDelay = -freshAgeMs + "ms";
  }
  // Edge-ring parity: keep a 68px minimum diameter (the old edge
  // cap shrank pumpkins to 48px beside 90-150px rings, reading as
  // a rendering bug at thumbnail size) and shift the rendered
  // centre inward so the arc stays 4px inside every plate edge,
  // like the hint glow. The click hit-circle stays on (d.x, d.y);
  // only the drawn ring moves, and never by more than 0.45 of its
  // radius, so the object stays comfortably inside its ring.
  const x0 = d.x * 624;
  const y0 = d.y * 351;
  let size = Math.max(68, Math.min(150, d.r * 2 * 624));
  const clampC = (v, hi) => Math.max(size / 2 + 4, Math.min(hi - size / 2 - 4, v));
  let cx = clampC(x0, 624);
  let cy = clampC(y0, 351);
  if (Math.abs(cx - x0) > 0.225 * size || Math.abs(cy - y0) > 0.225 * size) {
    // Shrink until the shift is exactly 0.45 of the radius.
    const edge = Math.min(x0, 624 - x0, y0, 351 - y0);
    size = Math.max(40, (edge - 4) / 0.275);
    cx = clampC(x0, 624);
    cy = clampC(y0, 351);
  }
  el.style.width = size + "px";
  el.style.height = size + "px";
  el.style.left = (cx / 624) * 100 + "%";
  el.style.top = (cy / 351) * 100 + "%";
  el.innerHTML = '<div class="tick">✓</div>';
  // Flip the tick badge inward on edge rings so the plate's
  // overflow:hidden never clips it (baubles/oranges right, moon/sky top).
  const tick = el.firstChild;
  if (cx + size / 2 > 624 - 18) { tick.style.right = "auto"; tick.style.left = "-7px"; }
  if (cy - size / 2 < 22) { tick.style.top = "auto"; tick.style.bottom = "-7px"; }
  return el;
}

function paint() {
  const scene = SCENES[game.scene];
  document.body.dataset.scene = game.scene;
  // Chapter header: name in the scene's lighting colour, tagline
  // beneath in soft accent — the nightfall → warm glass → first
  // light arc is legible in every frame, not only on the cover.
  $("sceneName").innerHTML = scene.chapter + " · " + scene.name +
    '<span class="sceneTag">' + scene.tagline + "</span>";
  const mins = Math.floor(game.secondsLeft / 60);
  const secs = Math.floor(game.secondsLeft % 60);
  $("clock").textContent = mins + ":" + String(secs).padStart(2, "0");
  // Expired clock reads red until the scene clears; staged shots
  // all sit above 0:00, so their pixels never change.
  $("clock").classList.toggle(
    "expired", game.secondsLeft <= 0 && !game.cleared);
  $("score").textContent = game.score;
  // Streak pill: visible only while a bonus streak is live
  // (streak >= 2, scene not cleared); a miss or hint resets
  // game.streak in the state module, so it vanishes at once.
  const streakEl = $("streak");
  const streakShown = game.streak >= 2 && !game.cleared
    ? Math.min(game.streak, 5) : 0;
  if (streakShown) {
    const label = "⚡ ×" + streakShown;
    if (streakEl.textContent !== label) {
      streakEl.textContent = label;
      streakEl.classList.remove("pop");
      void streakEl.offsetWidth; // restart the pop animation
      streakEl.classList.add("pop");
    }
    streakEl.classList.add("show");
  } else {
    streakEl.classList.remove("show", "pop");
    streakEl.textContent = "";
  }
  const left = remaining(game);
  $("badgeN").textContent = left;
  // Hide the seam badge once cleared: the modal covers frame
  // centre and a half-clipped "0" under its edge reads as a
  // layering bug; 0 LEFT + the five chips carry the count.
  $("badge").classList.toggle("hidden", game.cleared);
  $("leftBig").innerHTML = '<span class="foundN">' +
    game.found[game.scene].size + ' FOUND</span> ' +
    '<span class="proofSep">·</span> ' + left + " LEFT";
  $("message").textContent = game.message;

  plates.forEach((plate, side) => {
    const img = plate.querySelector("img.art");
    const src = side === 0 ? scene.a : scene.b;
    if (!img.src.endsWith(src)) img.src = src;
    plate.querySelectorAll(".ring,.hintGlow,.missX,.floater,.juiceStaged").forEach((n) => n.remove());
    game.found[game.scene].forEach((i) => {
      // Staged discovery freeze: on the NOW plate the landing
      // find wears the burst instead of its plain ring (the WAS
      // plate keeps the ring), so each twin still shows exactly
      // `found` markers and the count invariant holds.
      if (side === 1 && game.stagedJuice && game.stagedJuice.index === i) {
        const d = scene.diffs[i];
        plate.insertAdjacentHTML("beforeend", discoveryMarkup({
          x: d.x * 100, y: d.y * 100, combo: game.stagedJuice.combo,
          staged: true, badgeDx: game.stagedJuice.badgeDx,
          badgeDy: game.stagedJuice.badgeDy,
        }));
        return;
      }
      const fresh = !game.staged && game.lastFind &&
        game.lastFind.scene === game.scene && game.lastFind.index === i
        ? performance.now() - game.lastFind.at : -1;
      plate.appendChild(ringEl(scene.diffs[i], fresh));
    });
    if (game.hintIndex >= 0 && performance.now() < game.hintUntil) {
      const d = scene.diffs[game.hintIndex];
      const glow = document.createElement("div");
      glow.className = "hintGlow";
      // Scale the glow to the difference (fixed 120px was smaller
      // than the locomotive and clipped on edge diffs); shift the
      // centre inward before ever shrinking below the object.
      const ringD = Math.min(
        Math.max(52, Math.min(150, d.r * 2 * 624)),
        2 * (Math.min(d.x, 1 - d.x) * 624 - 4),
        2 * (Math.min(d.y, 1 - d.y) * 351 - 4),
      );
      // Noticeably wider and softer than a found ring (1.35x), so
      // at thumbnail size it reads as lantern light, not a marker.
      const size = Math.max(110, Math.min(190, ringD * 1.35));
      const cx = Math.max(size / 2 + 4, Math.min(624 - size / 2 - 4, d.x * 624));
      const cy = Math.max(size / 2 + 4, Math.min(351 - size / 2 - 4, d.y * 351));
      glow.style.width = glow.style.height = size + "px";
      if (game.staged) { glow.style.animation = "none"; glow.style.opacity = "1"; }
      glow.style.left = (cx / 624) * 100 + "%";
      glow.style.top = (cy / 351) * 100 + "%";
      plate.appendChild(glow);
    }
    if (game.lastMiss && performance.now() - game.lastMiss.at < 900) {
      const x = document.createElement("div");
      x.className = game.lastMiss.warm ? "missX warm" : "missX";
      x.textContent = game.lastMiss.warm ? "◎" : "✕";
      x.style.left = game.lastMiss.x * 100 + "%";
      x.style.top = game.lastMiss.y * 100 + "%";
      plate.appendChild(x);
    }
    // Score floaters at the point of action. paint() rebuilds the
    // plates twice a second, so a negative animation-delay keeps
    // the floater at its true phase instead of restarting it.
    // Spawn x/y clamp inside the plate; warm near-misses get no
    // -5s floater (the amber ◎ + message already speak).
    const clampPct = (v, lo, hi) => Math.max(lo, Math.min(hi, v)) * 100 + "%";
    if (!game.staged && game.lastFind &&
        performance.now() - game.lastFind.at < 850) {
      const f = document.createElement("div");
      f.className = "floater gain";
      f.textContent = "+" + game.lastFind.points;
      f.style.left = clampPct(game.lastFind.x, 0.08, 0.92);
      f.style.top = clampPct(game.lastFind.y, 0.1, 0.97);
      f.style.animationDelay =
        -(performance.now() - game.lastFind.at) + "ms";
      plate.appendChild(f);
    }
    if (!game.staged && game.lastMiss && !game.lastMiss.warm &&
        performance.now() - game.lastMiss.at < 700) {
      const f = document.createElement("div");
      f.className = "floater loss";
      f.textContent = "-5s";
      f.style.left = clampPct(game.lastMiss.x, 0.08, 0.92);
      f.style.top = clampPct(game.lastMiss.y, 0.1, 0.97);
      f.style.animationDelay =
        -(performance.now() - game.lastMiss.at) + "ms";
      plate.appendChild(f);
    }
  });

  $("pips").innerHTML = scene.diffs
    .map((_, i) => '<div class="pip' + (i < game.found[game.scene].size ? " on" : "") + '"></div>')
    .join("");

  const chips = [...game.found[game.scene]].sort((a, b) => a - b)
    .map((i) => '<span class="chip">✓ ' + scene.diffs[i].chip + "</span>");
  const slots = chips.length
    ? Array.from({ length: scene.diffs.length - chips.length },
        () => '<span class="slot">? still hidden</span>')
    : [];
  $("chips").innerHTML = chips.length
    ? chips.concat(slots).join("")
    : '<span class="chip none">Nothing found yet — click a difference in either picture</span>';

  // Cards are rebuilt on every paint (the clock ticks twice a
  // second), so remember a keyboard-focused card and restore
  // focus to its replacement; otherwise Tab focus would vanish
  // within 500ms. Only :focus-visible focus is restored, so a
  // mouse click never gains a gold ring.
  const focusedCard = document.activeElement?.classList?.contains("card") &&
    document.activeElement.matches(":focus-visible")
    ? document.activeElement.dataset.scene : null;
  $("cards").innerHTML = SCENES.map((s, i) => {
    const done = game.found[i].size;
    const label = s.chapter + " · " + s.name + " — " + s.tagline +
      " (" + done + "/" +
      s.diffs.length + " found)" + (i === game.scene ? ", current scene" : "");
    return '<div class="card' + (i === game.scene ? " active" : "") + '" data-scene="' + i +
      '" tabindex="0" role="button" aria-pressed="' + (i === game.scene) +
      '" aria-label="' + label + '">' +
      '<img src="' + s.a + '" alt="' + s.name + '">' +
      (i === game.scene ? '<div class="here">● YOU ARE HERE</div>' : "") +
      '<div class="cap"><span>' + s.chapter + " · " + s.short +
      '<em class="cardTag">' + s.tagline + "</em></span>" +
      '<small class="' + (done === 0 ? "zero" : "") + '">' + done + " / " + s.diffs.length + "</small></div></div>";
  }).join("");
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", () => { goScene(game, Number(card.dataset.scene)); paint(); });
    card.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      ev.preventDefault(); // Space must not scroll the page.
      goScene(game, Number(card.dataset.scene));
      paint();
    });
  });
  if (focusedCard !== null) {
    document.querySelector('.card[data-scene="' + focusedCard + '"]')
      ?.focus({ preventScroll: true });
  }

  if (!game.cleared || game.scene !== clearScene) clearDismissed = false;
  if (game.cleared) clearScene = game.scene;
  const summaryUp = game.cleared && clearDismissed;
  $("clear").classList.toggle("show", game.cleared && !clearDismissed);
  $("summaryBtn").classList.toggle("show", summaryUp);
  $("hintBtn").style.display = summaryUp ? "none" : "";
  $("hintBtn").disabled = game.cleared;
  // While the lantern glow is lit the button itself glows, so the
  // golden halo on the plates is explained by the UI state.
  $("hintBtn").classList.toggle(
    "active", game.hintIndex >= 0 && performance.now() < game.hintUntil);
  if (game.cleared) {
    // Finale only when all three chapters are cleared; a lone
    // Chapter Three clear (card jump) keeps the scene modal and
    // cycles on to Chapter One, still uncleared.
    const finale = allCleared(game);
    // Text-only chapter progress (no dots: the 5 difference pips
    // already own dot semantics in the status bar).
    $("clearKicker").textContent = finale
      ? "The whole night · 15 of 15"
      : "Chapter " + (game.scene + 1) + " of 3";
    $("clearTitle").textContent =
      finale ? "ALL CHAPTERS CLEARED" : "SCENE CLEARED";
    if (finale) {
      const misses = game.misses.reduce((a, b) => a + b, 0);
      const hints = game.hints.reduce((a, b) => a + b, 0);
      $("clearText").textContent =
        "15 differences found · score " + game.score + " · " +
        misses + (misses === 1 ? " miss" : " misses") + " · " +
        hints + (hints === 1 ? " hint" : " hints");
      $("nextBtn").textContent = "Play again";
    } else {
      $("clearText").textContent =
        scene.name + " solved with " + game.misses[game.scene] +
        (game.misses[game.scene] === 1 ? " miss" : " misses") + " and " +
        game.hints[game.scene] + (game.hints[game.scene] === 1 ? " hint" : " hints") +
        " · score " + game.score;
      // Name the next chapter on the button: clearing a scene
      // advances the night's story, it does not just load a level.
      const next = SCENES[(game.scene + 1) % SCENES.length];
      $("nextBtn").textContent = next.chapter + ": " + next.name + " →";
    }
  }
}

plates.forEach((plate) => {
  plate.addEventListener("click", (ev) => {
    const r = plate.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width;
    const y = (ev.clientY - r.top) / r.height;
    const result = clickPlate(game, x, y);
    if (result === "found") {
      chime(game.cleared ? "clear" : "found");
      // Discovery juice on the clicked plate: burst at the find,
      // COMBO badge at the live streak, flipped clear of edges.
      if (game.lastFind) {
        spawnDiscovery(plate, {
          x: game.lastFind.x * 100, y: game.lastFind.y * 100,
          combo: Math.min(game.streak, game.found[game.scene].size),
          badgeDx: game.lastFind.x > 0.68 ? -150 : 132,
          badgeDy: game.lastFind.y < 0.32 ? 104 : -104,
        });
      }
    } else if (result === "miss") chime("miss");
    paint();
  });
});

$("hintBtn").addEventListener("click", () => {
  if (useHint(game) >= 0) chime("hint");
  paint();
});

// One primary action for the clear modal, button and N key alike:
// the finale resets the whole hunt; any other clear advances.
function clearPrimary() {
  if (allCleared(game)) {
    resetGame(game);
    game.staged = false;
  } else {
    goScene(game, (game.scene + 1) % SCENES.length);
  }
  paint();
}
$("nextBtn").addEventListener("click", clearPrimary);

// Dismiss/reopen the clear summary. Plate clicks stay locked by
// state (clickPlate returns "done" once cleared), so inspecting
// the rings can never cost a miss.
function dismissClear() {
  if (!game.cleared) return;
  clearDismissed = true;
  paint();
  $("summaryBtn").focus({ preventScroll: true });
}
$("viewSceneBtn").addEventListener("click", dismissClear);
$("clear").addEventListener("click", (ev) => {
  if (ev.target === $("clear")) dismissClear();
});
$("summaryBtn").addEventListener("click", () => {
  clearDismissed = false;
  paint();
  $("nextBtn").focus({ preventScroll: true });
});

window.addEventListener("keydown", (ev) => {
  if (typeof coverUp !== "undefined" && coverUp) return;
  const k = ev.key.toLowerCase();
  if (k === "h") { if (useHint(game) >= 0) chime("hint"); }
  else if (k === "r") restartScene(game);
  else if (k >= "1" && k <= "3") goScene(game, Number(k) - 1);
  else if (k === "n" && game.cleared) { clearPrimary(); return; }
  else if (k === "escape" && game.cleared && !clearDismissed) { dismissClear(); return; }
  else return;
  paint();
});

stageFromQuery();
paint();

// Attract cover: a fresh visit opens on the poster (hero plate,
// title, twin-plate proof, scene cards); staged screenshot states
// skip it unless ?cover=1 asks for the poster over the staged hunt.
// The clock holds still behind the cover — the hunt starts when
// the player does.
const coverQuery = new URLSearchParams(location.search);
let coverUp = !coverQuery.has("scene") || coverQuery.has("cover");
function paintCover() { $("cover").classList.toggle("show", coverUp); }
function startHunt(scene) {
  coverUp = false;
  paintCover();
  if (scene !== undefined) goScene(game, scene);
  paint();
}
$("startBtn").addEventListener("click", () => { chime("found"); startHunt(0); });
document.querySelectorAll("#cover .sceneCard").forEach((card) => {
  card.addEventListener("click", () => startHunt(Number(card.dataset.scene)));
});
window.addEventListener("keydown", (ev) => {
  if (!coverUp) return;
  if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); startHunt(0); }
});
paintCover();

// The clock runs in real play; a staged screenshot state holds still.
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  if (!game.staged && !coverUp) tick(game, (now - last) / 1000);
  last = now;
  paint();
}, 500);
