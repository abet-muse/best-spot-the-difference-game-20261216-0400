// Frostlight: Second Snowfall — discovery-moment juice.
// Adapted from the prebuilt proof-strip components
// (game-scaffold/proof-strip/discovery-juice.js, 2026-12-16):
// a gold burst ring + particle sparks at the found point and a
// tilted COMBO badge, so a screenshot catches the game
// mid-discovery instead of only in a settled state. The burst
// sits ON an already-counted find (it replaces that plate's
// plain ring), so rings == chips == found arithmetic is
// unchanged. Combo N is the live streak; never stage combo
// above the found count.

const SPARKS = 12;

export function burstMarkup({ x, y, staged = false, size } = {}) {
  // Edge-aware size (pass 184): a fixed burst centred on an
  // edge difference (glasshouse oranges x~93%) had its outer wave
  // ring and sparks hard-clipped by the plate border, reading as
  // an overflow bug. Cap the diameter so the whole burst stays
  // >=4px inside the 624x351 plate, centre anchored on the
  // difference; 64px floor keeps corner bursts legible (minimal
  // corner bleed beats collapsing into a dot). Spark travel
  // scales with size so a clamped burst keeps its proportions.
  // Pass 188: full-size cap 132 -> 112px (Gemini winner A) so the
  // burst occludes less plate at thumbnail size; stroke widths
  // unchanged so it still reads at 256px.
  if (!size) {
    const dx = Math.min(x, 100 - x) / 100 * 624 - 4;
    const dy = Math.min(y, 100 - y) / 100 * 351 - 4;
    size = Math.round(Math.max(64, Math.min(112, 2 * Math.min(dx, dy))));
  }
  const sparks = Array.from({ length: SPARKS }, (_, i) => {
    const a = (360 / SPARKS) * i + (i % 2 ? 9 : -6);
    const d = Math.round((i % 2 ? 46 : 60) * size / 132); // two radii, not a halo
    const cls = i % 3 === 0 ? "star" : i % 3 === 1 ? "teal" : "";
    return `<span class="jb-spark ${cls}" style="--a:${a}deg;--d:${d}px"></span>`;
  }).join("");
  const style = `left:${x}%;top:${y}%;--juice-size:${size}px`;
  return `<div class="juiceBurst${staged ? " juiceBurst--staged juiceStaged" : ""}"
    style="${style}" aria-hidden="true">
    <div class="jb-wave"></div><div class="jb-ring"></div>
    <div class="jb-tick">✓</div>${sparks}</div>`;
}

export function comboMarkup({ combo, staged = false, style = "" } = {}) {
  if (!combo || combo < 2) return "";
  return `<div class="comboBadge${staged ? " comboBadge--staged juiceStaged" : ""}"
    style="${style}" aria-hidden="true">
    <span class="cb-star">★</span>COMBO<span class="cb-x">×${combo}</span></div>`;
}

// badgeDx/badgeDy: px offset of the badge centre from the burst
// centre. Keep the badge clear of the ring, the twin seam, the
// status tray and any unfound strong difference; flip signs
// near the right/bottom edges.
export function discoveryMarkup({ x, y, combo = 0, staged = false,
                                  badgeDx = 132, badgeDy = -104, size } = {}) {
  const badge = comboMarkup({ combo, staged,
    style: `left:calc(${x}% + ${badgeDx}px);top:calc(${y}% + ${badgeDy}px);` +
           `transform:translate(-50%,-50%) rotate(-4deg)` });
  return burstMarkup({ x, y, staged, size }) + badge;
}

// Live play: burst + badge animate on the clicked plate, then
// remove themselves. paint() never removes live juice (only the
// staged freeze), so the 500ms repaint cannot kill it mid-flight.
export function spawnDiscovery(plateEl, opts = {}) {
  const holder = document.createElement("div");
  holder.innerHTML = discoveryMarkup({ ...opts, staged: false });
  const nodes = [...holder.children];
  nodes.forEach((n) => plateEl.appendChild(n));
  setTimeout(() => nodes.forEach((n) => n.remove()), 950);
  return nodes;
}
