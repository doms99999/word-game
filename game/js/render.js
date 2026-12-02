// Rendering: every screen drawn from game state. No game rules live here;
// main.js owns the state and calls these to paint it. Tiles are real
// buttons so mouse, touch and keyboard focus all work.

import { JACKPOT_LETTERS, LETTER_VALUES } from "./letter-bag.js";
import { BAN_TAUNTS, nextBannedLetter } from "./rounds.js";
import { streakMultiplier } from "./scoring.js";

const $ = (id) => document.getElementById(id);

// Show one screen, hide the rest. Any toast dies with the old screen so
// it never floats over the new one's headline.
export function showScreen(name) {
  hideToast();
  for (const screen of ["menu", "howto", "game", "over"]) {
    $(`screen-${screen}`).classList.toggle("hidden", screen !== name);
  }
}

// The top bar: current round, running total, all-time best.
export function renderTopBar({ round, totalScore, bestScore }) {
  $("stat-round").textContent = round ?? "–";
  $("stat-score").textContent = totalScore.toLocaleString("en-US");
  $("stat-best").textContent = bestScore.toLocaleString("en-US");
}

// The menu's best-run line.
export function renderMenuBest(best) {
  $("menu-best").textContent = best.score.toLocaleString("en-US");
  $("menu-best-round").textContent =
    best.round > 0 ? `reached round ${best.round}` : "no runs yet";
}

// The target bar and its numbers.
export function renderTarget(roundState) {
  const pct = Math.min(100, (roundState.score / roundState.target) * 100);
  $("round-num").textContent = roundState.round;
  $("target-fill").style.width = `${pct}%`;
  $("target-text").textContent = `${roundState.score} / ${roundState.target}`;
}

// The banned-letters panel: big struck letters, or the round-1 placeholder.
export function renderBanned(banned) {
  const holder = $("banned-letters");
  holder.innerHTML = "";
  for (const letter of banned) {
    const span = document.createElement("span");
    span.className = "ban-letter";
    span.textContent = letter.toUpperCase();
    holder.appendChild(span);
  }
  $("banned-none").classList.toggle("hidden", banned.size > 0);
  holder.classList.toggle("hidden", banned.size === 0);
}

// The words forged this round, newest first.
export function renderForged(forged) {
  const list = $("forged-list");
  list.innerHTML = "";
  if (forged.length === 0) {
    const li = document.createElement("li");
    li.className = "forged-empty";
    li.textContent = "nothing forged yet";
    list.appendChild(li);
    return;
  }
  for (const entry of [...forged].reverse()) {
    const li = document.createElement("li");
    const word = document.createElement("span");
    word.textContent = entry.word.toUpperCase();
    const score = document.createElement("span");
    score.className = "f-score";
    score.textContent = `+${entry.score}`;
    li.append(word, score);
    list.appendChild(li);
  }
}

// Forges left as hammer pips, spent ones dimmed, plus a numeric count
// that survives small thumbnails.
export function renderForgesLeft(forgesLeft, forgesTotal) {
  const holder = $("forges-left");
  holder.innerHTML = "";
  for (let i = 0; i < forgesTotal; i++) {
    const pip = document.createElement("span");
    pip.className = "forge-pip" + (i < forgesLeft ? "" : " spent");
    pip.textContent = "🔨";
    holder.appendChild(pip);
  }
  const count = document.createElement("span");
  count.className = "forges-count";
  count.textContent = `${forgesLeft} / ${forgesTotal}`;
  holder.appendChild(count);
}

// The streak multiplier and its note.
export function renderStreak(streak) {
  const mult = streakMultiplier(streak);
  const value = $("streak-value");
  value.textContent = `×${mult.toFixed(1)}`;
  value.classList.toggle("hot", mult >= 2);
  $("streak-note").textContent =
    mult >= 3
      ? "maximum heat — keep forging!"
      : mult >= 1.5
        ? "hot streak — shuffling cools it"
        : "forge back-to-back to heat it";
}

// The next round's ban, previewed so the player can plan.
export function renderNextBan(round) {
  const next = nextBannedLetter(round);
  $("next-ban").textContent = next ? next.toUpperCase() : "—";
  $("next-ban-note").textContent = next
    ? (BAN_TAUNTS[next] || "").toLowerCase()
    : "the alphabet is spent";
}

// One rack tile button. Jackpot letters glow gold.
function createTile(tile, onPick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tile" + (JACKPOT_LETTERS.has(tile.letter) ? " jackpot" : "");
  button.dataset.tileId = tile.id;
  const letter = document.createElement("span");
  letter.className = "tile-letter";
  letter.textContent = tile.letter.toUpperCase();
  const value = document.createElement("span");
  value.className = "tile-value";
  value.textContent = LETTER_VALUES[tile.letter];
  button.append(letter, value);
  button.addEventListener("click", () => onPick(tile.id));
  return button;
}

// The 12-tile rack. Tiles already in the word dim out.
export function renderRack(rack, usedIds, onPick, { dealIn = false } = {}) {
  const holder = $("rack");
  holder.innerHTML = "";
  for (const tile of rack) {
    const button = createTile(tile, onPick);
    if (usedIds.has(tile.id)) button.classList.add("used");
    if (dealIn) button.classList.add("deal-in");
    holder.appendChild(button);
  }
}

// The word being built, as tiles the player can click to remove.
// Tiles shrink to fit the column as the word grows, so an epic forge
// always sits on one row at any window width.
export function renderWord(wordTiles, validityState, onRemove) {
  const area = $("word-area");
  const holder = $("word-tiles");
  holder.innerHTML = "";
  const len = wordTiles.length;
  const available = area.clientWidth || 660;
  const size = len === 0 ? 84 : Math.max(40, Math.min(84, Math.floor((available - (len - 1) * 8) / len)));
  holder.style.setProperty("--wt-size", `${size}px`);
  area.classList.toggle("valid", validityState === "valid");
  area.classList.toggle("invalid", validityState === "invalid");
  $("word-empty").classList.toggle("hidden", wordTiles.length > 0);
  wordTiles.forEach((tile, index) => {
    const div = document.createElement("div");
    div.className = "word-tile";
    div.title = "click to remove";
    const letter = document.createElement("span");
    letter.className = "tile-letter";
    letter.textContent = tile.letter.toUpperCase();
    const value = document.createElement("span");
    value.className = "tile-value";
    value.textContent = LETTER_VALUES[tile.letter];
    div.append(letter, value);
    div.addEventListener("click", () => onRemove(index));
    holder.appendChild(div);
  });
}

// The validity line under the word: live score preview or the problem.
export function renderValidity({ state, text }) {
  const el = $("validity");
  el.textContent = text || " ";
  el.className = "validity" + (state ? ` ${state}` : "");
}

// The FORGE button: lit and pulsing only when the word is forgeable.
export function renderForgeButton(canForge) {
  const button = $("forge-btn");
  button.disabled = !canForge;
  button.classList.toggle("ready", canForge);
}

// A floating score popup above the word area.
export function showScorePopup(text, label = "") {
  const holder = $("popups");
  const popup = document.createElement("div");
  popup.className = "score-popup";
  popup.style.left = "50%";
  popup.style.top = "300px";
  popup.textContent = text;
  if (label) {
    const span = document.createElement("span");
    span.className = "popup-label";
    span.textContent = label;
    popup.appendChild(span);
  }
  holder.appendChild(popup);
  setTimeout(() => popup.remove(), 1200);
}

// A toast message at the top: banned-letter warnings, round news.
let toastTimer = null;
export function showToast(text, { good = false, ms = 1900 } = {}) {
  const toast = $("toast");
  toast.textContent = text;
  toast.className = "toast" + (good ? " good" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), ms);
}

// Take the toast down now (screen changes and ceremonies do this).
export function hideToast() {
  clearTimeout(toastTimer);
  $("toast").classList.add("hidden");
}

// Shake a rack tile: the letter the player typed is not available.
export function shakeTile(tileId) {
  const el = document.querySelector(`.tile[data-tile-id="${tileId}"]`);
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

// The ban ceremony overlay for a new round. The ceremony is the
// message, so any toast (round-clear bonus) steps aside for it.
export function showCeremony({ round, letter, taunt, target, forges, bonus = 0, unusedForges = 0 }) {
  hideToast();
  $("ceremony-round").textContent = `ROUND ${round}`;
  $("ceremony-letter").textContent = letter ? letter.toUpperCase() : "✓";
  $("ceremony-headline").textContent = letter ? `${letter.toUpperCase()} IS BANNED` : "ROUND CLEARED";
  $("ceremony-taunt").textContent = taunt;
  $("ceremony-target").textContent =
    `Target ${target} · ${forges} forges` +
    (bonus > 0 ? ` · +${bonus} bonus for ${unusedForges} unused forges` : "");
  $("ceremony").classList.remove("hidden");
}

export function hideCeremony() {
  $("ceremony").classList.add("hidden");
}

// The game-over summary: score, rounds, best forge, squares, top words.
export function renderGameOver({ round, banNote, totalScore, roundsCleared, bestForge, topForges, share }) {
  $("over-round").textContent = round;
  $("over-ban-note").textContent = banNote;
  $("over-score").textContent = totalScore.toLocaleString("en-US");
  $("over-rounds").textContent = roundsCleared;
  $("over-best-word").textContent = bestForge ? bestForge.word.toUpperCase() : "—";
  $("over-squares").textContent = "🟩".repeat(roundsCleared) + "🟥";
  const list = $("over-words");
  list.innerHTML = "";
  for (const entry of topForges) {
    const li = document.createElement("li");
    const word = document.createElement("span");
    word.textContent = entry.word.toUpperCase();
    const score = document.createElement("span");
    score.className = "f-score";
    score.textContent = `+${entry.score}`;
    li.append(word, score);
    list.appendChild(li);
  }
  const shareEl = $("over-share");
  shareEl.textContent = share || "";
  shareEl.classList.toggle("hidden", !share);
  $("share-btn").classList.toggle("hidden", !share);
}
