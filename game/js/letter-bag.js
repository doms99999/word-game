// The letter bag: tile values, draw weights, and rack dealing. Every rack
// is repaired before it reaches the player so a round never dead-ends on
// an unplayable draw: the rack always holds at least three vowels (when
// the bans allow) and at least one forgeable word.

import { findForgeableWords } from "./dictionary.js";

// Points per tile. Rare letters pay more; J, Q, X and Z are the jackpots.
export const LETTER_VALUES = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

export const JACKPOT_LETTERS = new Set(["j", "q", "x", "z"]);

// How often each letter is drawn, roughly English frequency. Banned
// letters are skipped entirely: the bag shrinks as the bans grow.
const LETTER_WEIGHTS = {
  a: 9, b: 2, c: 3, d: 4, e: 12, f: 2, g: 3, h: 3, i: 9, j: 1, k: 1, l: 4, m: 2,
  n: 7, o: 8, p: 2, q: 1, r: 6, s: 6, t: 7, u: 4, v: 2, w: 2, x: 1, y: 2, z: 1,
};

const VOWELS = ["a", "e", "i", "o", "u"];
export const RACK_SIZE = 12;

// A tiny deterministic random source (mulberry32) so the Daily Ban and
// the screenshot autopilot deal the same racks every time.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One letter from the bag, never a banned one.
export function drawLetter(random, banned) {
  let total = 0;
  for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
    if (!banned.has(letter)) total += weight;
  }
  let roll = random() * total;
  for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
    if (banned.has(letter)) continue;
    roll -= weight;
    if (roll < 0) return letter;
  }
  return "a";
}

// Count the vowels in a rack (Y counts when it is not banned).
function countVowels(rack) {
  return rack.filter((letter) => VOWELS.includes(letter) || letter === "y").length;
}

// Repair a rack until it is playable: enough vowels, and at least one
// word the dictionary accepts. Swaps random tiles for fresh draws; if
// deep bans make random swaps fail, seeds the rack with a known word
// that survives the bans, so a round truly never dead-ends.
const SEED_WORDS = [
  "gym", "myth", "crypt", "rhythm", "hymn", "sync", "dry", "fly", "cry", "sky",
  "try", "fry", "pry", "shy", "sly", "spy", "sty", "thy", "wry", "fox", "box",
  "jug", "mud", "cub", "dug", "hug", "bug", "rug", "tug", "zip", "zap", "yak",
  "yup", "yum", "won", "cow", "how", "now", "owl", "bow", "row", "wow", "joy",
  "toy", "boy", "coy", "soy", "pup", "mom", "pop", "dad", "gag", "gig", "bob",
  "bib", "bud", "dub", "dud", "fob", "gob", "hob", "job", "lob", "mob", "nob",
  "rob", "sob", "cob", "pod", "nod", "rod", "sod", "god", "cod", "fog", "dog",
  "hog", "jog", "log", "bog", "cog", "tog", "mop", "top", "hop", "cop",
  "sop", "bop", "fop", "lop",
];

export function repairRack(rack, random, banned) {
  const repaired = [...rack];
  for (let attempt = 0; attempt < 200; attempt++) {
    const vowelsOk = countVowels(repaired) >= 3 || VOWELS.every((v) => banned.has(v));
    const playable = findForgeableWords(repaired.join(""), 1).length > 0;
    if (vowelsOk && playable) return repaired;
    const swapIndex = Math.floor(random() * repaired.length);
    if (!vowelsOk) {
      const openVowels = VOWELS.filter((v) => !banned.has(v));
      repaired[swapIndex] = openVowels.length
        ? openVowels[Math.floor(random() * openVowels.length)]
        : "y";
    } else {
      repaired[swapIndex] = drawLetter(random, banned);
    }
  }
  // Last resort: plant a seed word the bans cannot touch.
  const seed = SEED_WORDS.find((w) => [...w].every((ch) => !banned.has(ch)));
  if (seed) {
    for (let i = 0; i < seed.length; i++) repaired[i] = seed[i];
  }
  return repaired;
}

// Deal a fresh rack of RACK_SIZE tiles, repaired and playable.
export function dealRack(random, banned) {
  const rack = [];
  for (let i = 0; i < RACK_SIZE; i++) rack.push(drawLetter(random, banned));
  return repairRack(rack, random, banned);
}

// Replace the tiles a forged word consumed with fresh draws, then repair.
export function refillRack(rack, usedIndexes, random, banned) {
  const next = rack.map((letter, index) =>
    usedIndexes.includes(index) ? drawLetter(random, banned) : letter,
  );
  return repairRack(next, random, banned);
}
