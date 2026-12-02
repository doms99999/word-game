// Screenshot staging: plays the real game forward with an autopilot to
// four deterministic scenes, then flags the page ready. Every move goes
// through the same functions a player's clicks and keystrokes use, so
// the screenshots are honest renders of the game as played.

import { findForgeableWords } from "./dictionary.js";
import { scoreWord } from "./scoring.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The best forge available right now, priced at the current streak.
function bestForge(state) {
  const candidates = findForgeableWords(state.rack, 60);
  let best = null;
  for (const word of candidates) {
    const priced = scoreWord(word, state.streak);
    if (!best || priced.total > best.priced.total) best = { word, priced };
  }
  return best;
}

// The weakest forge available: how the autopilot throws a round.
function weakestForge(state) {
  const candidates = findForgeableWords(state.rack, 60);
  let worst = null;
  for (const word of candidates) {
    const priced = scoreWord(word, state.streak);
    if (!worst || priced.total < worst.priced.total) worst = { word, priced };
  }
  return worst;
}

// A gentle forge: a solid word that does not end the round at once, so
// the forged-words list grows the way a human run's would.
function gentleForge(state) {
  const candidates = findForgeableWords(state.rack, 60);
  const remaining = state.target - state.score;
  let pick = null;
  for (const word of candidates) {
    const priced = scoreWord(word, state.streak);
    if (priced.total >= remaining && state.forgesLeft > 2) continue;
    if (!pick || priced.total > pick.priced.total) pick = { word, priced };
  }
  return pick || bestForge(state);
}

// The longest forge available, priced: the cover shows length paying off.
function longestForge(state) {
  const candidates = findForgeableWords(state.rack, 60);
  let pick = null;
  for (const word of candidates) {
    const priced = scoreWord(word, state.streak);
    if (
      !pick ||
      word.length > pick.word.length ||
      (word.length === pick.word.length && priced.total > pick.priced.total)
    ) {
      pick = { word, priced };
    }
  }
  return pick;
}

// Type a word letter by letter through the real input path, then forge.
async function playWord(word, { forge = true } = {}) {
  const api = window.__banned;
  api.clearWord();
  for (const letter of word) {
    api.typeLetter(letter);
    await sleep(30);
  }
  await sleep(120);
  if (forge) {
    api.forgeWord();
    await sleep(260);
  }
}

// Forge words until the target round is reached (ceremonies dismissed
// along the way), or the run ends. Gentle rounds forge human-paced
// words; a thrown round forges the weakest and shuffles forges away.
async function playToRound(targetRound, { throwRound = null, gentle = false } = {}) {
  const api = window.__banned;
  for (let step = 0; step < 240; step++) {
    const state = api.state();
    if (state.screen === "over") return state;
    if (state.ceremonyOpen) {
      if (state.round === targetRound && throwRound === null) return state;
      api.dismissCeremony();
      await sleep(150);
      continue;
    }
    if (state.round >= targetRound && throwRound === null) return state;
    const throwing = throwRound !== null && state.round >= throwRound;
    const pick = throwing ? weakestForge(state) : gentle ? gentleForge(state) : bestForge(state);
    if (!pick) {
      api.shuffleRack();
      await sleep(200);
      continue;
    }
    await playWord(pick.word);
    if (throwing && api.state().forgesLeft > 0 && api.state().screen !== "over") {
      api.shuffleRack();
      await sleep(200);
    }
  }
  return api.state();
}

// Cover scene: round 4, S/A/E banned, streak hot, the longest forge
// built and priced but not yet forged — the whole game in one frame.
async function stageCover(seed) {
  const api = window.__banned;
  api.startRun("endless", seed);
  await sleep(300);
  await playToRound(4, { gentle: true });
  api.dismissCeremony();
  await sleep(200);
  for (let i = 0; i < 10; i++) {
    const state = api.state();
    if (state.screen === "over" || state.round !== 4) break;
    if (state.score >= state.target * 0.5 && state.streak >= 3) break;
    const pick = gentleForge(state);
    if (!pick) break;
    await playWord(pick.word);
  }
  const state = api.state();
  const pick = longestForge(state);
  if (pick) await playWord(pick.word, { forge: false });
  await sleep(350);
}

// Ceremony scene: the moment round 5 bans the letter T.
async function stageCeremony(seed) {
  const api = window.__banned;
  api.startRun("endless", seed);
  await sleep(300);
  await playToRound(5);
  await sleep(500);
}

// Game-over scene: a Daily Ban run that clears two rounds at a human
// pace, then fails — squares, best forges and the share text all on show.
async function stageGameOver(seed) {
  const api = window.__banned;
  api.startRun("daily", seed);
  await sleep(300);
  await playToRound(3, { throwRound: 3, gentle: true });
  await sleep(600);
}

// How-to scene: the rules screen, reached by its real button.
async function stageHowTo() {
  document.getElementById("howto-btn").click();
  await sleep(300);
}

// Stage one named scene, paint twice, and flag readiness for the camera.
export async function stageShot(name, seed) {
  if (name === "cover") await stageCover(seed);
  else if (name === "ceremony") await stageCeremony(seed);
  else if (name === "over") await stageGameOver(seed);
  else if (name === "howto") await stageHowTo();
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await sleep(150);
  window.__shotReady = true;
}
