// BANNED! — forge words while the alphabet shrinks.
// The game brain: screens, rounds, forging, streaks, the ban ceremony,
// game over, best-score memory, and the Daily Ban. Rules live in
// rounds.js and scoring.js; this file wires them to the page.

import { copyShareText, dailyLabel, dailySeed, shareText } from "./daily.js";
import { isValidWord } from "./dictionary.js";
import { createKeyboardInput } from "./input.js";
import { createRandom, dealRack, refillRack } from "./letter-bag.js";
import {
  BAN_TAUNTS,
  FORGES_PER_ROUND,
  MIN_WORD_LENGTH,
  UNUSED_FORGE_BONUS,
  createRound,
  newlyBannedLetter,
} from "./rounds.js";
import {
  hideCeremony,
  renderBanned,
  renderForgeButton,
  renderForged,
  renderForgesLeft,
  renderGameOver,
  renderMenuBest,
  renderNextBan,
  renderRack,
  renderStreak,
  renderTarget,
  renderTopBar,
  renderValidity,
  renderWord,
  shakeTile,
  showCeremony,
  showScorePopup,
  showScreen,
  showToast,
} from "./render.js";
import { forgeLabel, scoreWord } from "./scoring.js";
import {
  isMuted,
  playBanStampSound,
  playBannedSound,
  playForgeSound,
  playGameOverSound,
  playRoundClearSound,
  playTileSound,
  playUntileSound,
  toggleMuted,
} from "./sound.js";

const BEST_KEY = "banned-best-v1";
let nextTileId = 1;

const game = {
  screen: "menu",
  mode: "endless",
  random: createRandom(1),
  roundState: null,
  rack: [],
  wordIds: [],
  totalScore: 0,
  roundsCleared: 0,
  allForged: [],
  best: loadBest(),
  ceremonyOpen: false,
};

// The all-time best run, remembered between visits.
function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* storage unavailable: play without memory */ }
  return { score: 0, round: 0 };
}

function saveBest() {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(game.best));
  } catch { /* storage unavailable */ }
}

// Wrap raw letters as rack tiles with stable ids.
function asTiles(letters) {
  return letters.map((letter) => ({ id: nextTileId++, letter }));
}

// The tiles currently in the word, in order.
function wordTiles() {
  return game.wordIds.map((id) => game.rack.find((tile) => tile.id === id)).filter(Boolean);
}

function currentWord() {
  return wordTiles().map((tile) => tile.letter).join("");
}

// Live judgement of the word being built: valid, invalid, or too short,
// with the exact score preview the forge would pay right now.
function judgeWord() {
  const word = currentWord();
  if (word.length === 0) return { state: "", text: " ", canForge: false };
  if (word.length < MIN_WORD_LENGTH) {
    return { state: "hint", text: `${word.toUpperCase()} — needs ${MIN_WORD_LENGTH}+ letters`, canForge: false };
  }
  if (!isValidWord(word)) {
    return { state: "bad", text: `✗ ${word.toUpperCase()} is not a word`, canForge: false };
  }
  const priced = scoreWord(word, game.roundState.streak);
  const label = forgeLabel(word, game.roundState.streak);
  // Compact breakdown: the label names the celebration, the HUD and
  // scoring panel explain the parts — bare numbers keep the line short.
  const parts = [`${priced.base}×${priced.byLength}`];
  if (priced.byStreak > 1) parts.push(`×${priced.byStreak.toFixed(1)}`);
  if (priced.jackpot) parts.push(`+${priced.jackpot}`);
  if (priced.epic) parts.push(`+${priced.epic}`);
  // Long words drop the breakdown so the line never wraps mid-celebration.
  const detail = word.length <= 8 ? `  (${parts.join(" ")})` : "";
  return {
    state: "good",
    text: `✓ ${word.toUpperCase()} — +${priced.total}${detail}${label ? `  ·  ${label}` : ""}`,
    canForge: true,
    priced,
  };
}

// Paint the whole game screen from state.
function paintGame({ dealIn = false } = {}) {
  const rs = game.roundState;
  renderTopBar({ round: rs.round, totalScore: game.totalScore, bestScore: Math.max(game.best.score, game.totalScore) });
  renderTarget(rs);
  renderBanned(rs.banned);
  renderForged(rs.forged);
  renderForgesLeft(rs.forgesLeft, FORGES_PER_ROUND);
  renderStreak(rs.streak);
  renderNextBan(rs.round);
  renderRack(game.rack, new Set(game.wordIds), pickTile, { dealIn });
  const judged = judgeWord();
  renderWord(wordTiles(), judged.state === "good" ? "valid" : judged.state === "bad" ? "invalid" : "", removeWordTile);
  renderValidity(judged);
  renderForgeButton(judged.canForge);
}

// Start a run: endless with a fresh seed, or the Daily Ban.
function startRun(mode, seedOverride = null) {
  game.mode = mode;
  game.random = createRandom(seedOverride ?? (mode === "daily" ? dailySeed() : (Math.random() * 2 ** 31) | 0));
  game.totalScore = 0;
  game.roundsCleared = 0;
  game.allForged = [];
  game.roundState = createRound(1);
  game.rack = asTiles(dealRack(game.random, game.roundState.banned));
  game.wordIds = [];
  game.screen = "game";
  showScreen("game");
  hideCeremony();
  paintGame({ dealIn: true });
  showToast(mode === "daily" ? `Daily Ban ${dailyLabel()} — same racks for everyone` : "Round 1 — no bans yet. Forge!", { good: true });
}

// Move a rack tile into the word.
function pickTile(tileId) {
  if (game.ceremonyOpen) return;
  if (game.wordIds.includes(tileId)) return;
  game.wordIds.push(tileId);
  playTileSound();
  paintGame();
}

// Return a word tile to the rack (clicking it, or Backspace for the last).
function removeWordTile(index) {
  if (game.ceremonyOpen) return;
  game.wordIds.splice(index, 1);
  playUntileSound();
  paintGame();
}

function undoTile() {
  if (game.wordIds.length === 0) return;
  removeWordTile(game.wordIds.length - 1);
}

function clearWord() {
  if (game.wordIds.length === 0) return;
  game.wordIds = [];
  playUntileSound();
  paintGame();
}

// A typed letter: banned letters buzz, available letters pick their tile,
// missing letters shake the rack's closest tile and explain.
function typeLetter(letter) {
  if (game.ceremonyOpen) return;
  const rs = game.roundState;
  if (rs.banned.has(letter)) {
    playBannedSound();
    showToast(`✗ ${letter.toUpperCase()} IS BANNED this round`);
    return;
  }
  const used = new Set(game.wordIds);
  const tile = game.rack.find((t) => t.letter === letter && !used.has(t.id));
  if (!tile) {
    playBannedSound();
    const anyTile = game.rack.find((t) => t.letter === letter);
    if (anyTile) shakeTile(anyTile.id);
    showToast(`No ${letter.toUpperCase()} left in the rack`);
    return;
  }
  pickTile(tile.id);
}

// Shuffle the rack: a fresh playable deal for one forge, streak cooled.
function shuffleRack() {
  const rs = game.roundState;
  if (game.ceremonyOpen || rs.forgesLeft <= 0) return;
  rs.forgesLeft -= 1;
  rs.streak = 0;
  game.rack = asTiles(dealRack(game.random, rs.banned));
  game.wordIds = [];
  playUntileSound();
  paintGame({ dealIn: true });
  showToast("Rack shuffled — streak cooled");
  endRoundIfSpent();
}

// Forge the current word: score it, refill the rack, heat the streak,
// then check whether the round is cleared or spent.
function forgeWord() {
  const rs = game.roundState;
  if (game.ceremonyOpen) return;
  const judged = judgeWord();
  if (!judged.canForge) {
    // The validity line already says why; just buzz.
    if (currentWord().length >= MIN_WORD_LENGTH) playBannedSound();
    return;
  }
  const word = currentWord();
  const { total } = judged.priced;
  const usedIndexes = game.wordIds.map((id) => game.rack.findIndex((t) => t.id === id));
  rs.score += total;
  game.totalScore += total;
  rs.forgesLeft -= 1;
  rs.streak += 1;
  const entry = { word, score: total, round: rs.round };
  rs.forged.push(entry);
  game.allForged.push(entry);
  game.wordIds = [];
  const letters = refillRack(game.rack.map((t) => t.letter), usedIndexes, game.random, rs.banned);
  game.rack = asTiles(letters);
  playForgeSound(word.length);
  paintGame({ dealIn: true });
  showScorePopup(`+${total}`, forgeLabel(word, rs.streak - 1));
  if (rs.score >= rs.target) {
    clearRound();
  } else {
    endRoundIfSpent();
  }
}

// Round target reached: bank the unused-forge bonus, then hold the ban
// ceremony for the next round.
function clearRound() {
  const rs = game.roundState;
  const bonus = rs.forgesLeft * UNUSED_FORGE_BONUS;
  game.totalScore += bonus;
  game.roundsCleared += 1;
  playRoundClearSound();
  const nextRound = rs.round + 1;
  game.roundState = createRound(nextRound);
  game.rack = asTiles(dealRack(game.random, game.roundState.banned));
  game.wordIds = [];
  game.ceremonyOpen = true;
  paintGame({ dealIn: true });
  const letter = newlyBannedLetter(nextRound);
  showCeremony({
    round: nextRound,
    letter,
    taunt: letter ? BAN_TAUNTS[letter] : "",
    target: game.roundState.target,
    forges: FORGES_PER_ROUND,
    bonus,
    unusedForges: rs.forgesLeft,
  });
  playBanStampSound();
}

// Forges spent without the target: the forge goes cold.
function endRoundIfSpent() {
  const rs = game.roundState;
  if (rs.forgesLeft > 0 || rs.score >= rs.target) return;
  gameOver();
}

function gameOver() {
  const rs = game.roundState;
  game.screen = "over";
  playGameOverSound();
  if (game.totalScore > game.best.score) {
    game.best = { score: game.totalScore, round: rs.round };
    saveBest();
  }
  const bestForge = [...game.allForged].sort((a, b) => b.score - a.score)[0] || null;
  const topForges = [...game.allForged].sort((a, b) => b.score - a.score).slice(0, 5);
  const bannedList = [...rs.banned].map((l) => l.toUpperCase()).join(" ");
  const share = game.mode === "daily"
    ? shareText({
        roundsCleared: game.roundsCleared,
        totalScore: game.totalScore,
        bestWord: bestForge?.word,
        bestScore: bestForge?.score,
      })
    : null;
  renderTopBar({ round: rs.round, totalScore: game.totalScore, bestScore: game.best.score });
  renderGameOver({
    round: rs.round,
    banNote: rs.banned.size ? `banned: ${bannedList}` : "the alphabet won",
    totalScore: game.totalScore,
    roundsCleared: game.roundsCleared,
    bestForge,
    topForges,
    share,
  });
  showScreen("over");
}

// Wire every button and the keyboard.
function wireControls() {
  const $ = (id) => document.getElementById(id);
  $("play-btn").addEventListener("click", () => startRun("endless"));
  $("daily-btn").addEventListener("click", () => startRun("daily"));
  $("howto-btn").addEventListener("click", () => { game.screen = "howto"; showScreen("howto"); });
  $("howto-back-btn").addEventListener("click", () => { game.screen = "menu"; showScreen("menu"); renderMenuBest(game.best); });
  $("howto-play-btn").addEventListener("click", () => startRun("endless"));
  $("forge-btn").addEventListener("click", forgeWord);
  $("clear-btn").addEventListener("click", clearWord);
  $("shuffle-btn").addEventListener("click", shuffleRack);
  $("ceremony-btn").addEventListener("click", () => {
    game.ceremonyOpen = false;
    hideCeremony();
    paintGame();
  });
  $("again-btn").addEventListener("click", () => startRun(game.mode));
  $("menu-btn").addEventListener("click", () => {
    game.screen = "menu";
    showScreen("menu");
    renderMenuBest(game.best);
    renderTopBar({ round: null, totalScore: 0, bestScore: game.best.score });
  });
  $("share-btn").addEventListener("click", async () => {
    const text = document.getElementById("over-share").textContent;
    const copied = await copyShareText(text);
    showToast(copied ? "Result copied — share the cold forge" : "Copy failed — select the text manually", { good: copied });
  });
  $("mute-btn").addEventListener("click", () => {
    $("mute-btn").textContent = toggleMuted() ? "SOUND OFF" : "SOUND ON";
  });
  createKeyboardInput({
    onLetter: typeLetter,
    onForge: forgeWord,
    onUndo: undoTile,
    onClear: clearWord,
    onShuffle: shuffleRack,
    isPlaying: () => game.screen === "game" && !game.ceremonyOpen,
  });
  // Word tiles size themselves to the column; repaint when it changes.
  window.addEventListener("resize", () => {
    if (game.screen === "game") paintGame();
  });
}

// Boot: menu first, with today's Daily Ban labelled.
function bootGame() {
  document.getElementById("daily-date").textContent = dailyLabel();
  renderMenuBest(game.best);
  renderTopBar({ round: null, totalScore: 0, bestScore: game.best.score });
  wireControls();
  showScreen("menu");
  // The screenshot autopilot (shots.js) drives these same functions.
  window.__banned = {
    startRun,
    forgeWord,
    pickTile,
    clearWord,
    shuffleRack,
    typeLetter,
    dismissCeremony: () => { game.ceremonyOpen = false; hideCeremony(); paintGame(); },
    state: () => ({
      screen: game.screen,
      round: game.roundState?.round,
      score: game.roundState?.score,
      target: game.roundState?.target,
      forgesLeft: game.roundState?.forgesLeft,
      streak: game.roundState?.streak,
      rack: game.rack.map((t) => t.letter).join(""),
      banned: game.roundState ? [...game.roundState.banned] : [],
      word: currentWord(),
      ceremonyOpen: game.ceremonyOpen,
      totalScore: game.totalScore,
    }),
  };
  const params = new URLSearchParams(location.search);
  if (params.has("shot")) {
    import("./shots.js").then((shots) => shots.stageShot(params.get("shot"), Number(params.get("seed") || 7)));
  }
}

bootGame();
