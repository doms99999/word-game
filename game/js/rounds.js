// Rounds and bans: the escalation at the heart of BANNED!. Round 1 bans
// nothing. Every round after that bans one more letter, in a curated
// order that bites harder as it goes: S first (no easy plurals), then A,
// then E, the vowel English leans on most. Targets climb 30 a round.

export const BAN_ORDER = [
  "s", "a", "e", "t", "i", "o", "n", "r", "l", "u", "d", "c", "m", "p", "g",
  "b", "h", "f", "w", "y", "k", "v", "j", "x", "q", "z",
];

export const FORGES_PER_ROUND = 8;
export const MIN_WORD_LENGTH = 3;
export const UNUSED_FORGE_BONUS = 10;

// The set of letters banned in a round: round 1 bans none, round 2 bans
// BAN_ORDER[0], and so on.
export function bannedLettersForRound(round) {
  return new Set(BAN_ORDER.slice(0, Math.max(0, round - 1)));
}

// The letter whose ban begins a round, or null for round 1.
export function newlyBannedLetter(round) {
  return round >= 2 ? BAN_ORDER[round - 2] : null;
}

// The letter banned next round, shown as a warning in the HUD.
export function nextBannedLetter(round) {
  return round - 1 < BAN_ORDER.length ? BAN_ORDER[round - 1] : null;
}

// Score needed to clear a round: 110 to open, +30 every round after.
// Tuned by simulation: a strong solver clears 6-7 rounds, a good human
// run reaches round 5-6, and round 1 takes about three solid forges.
export function roundTarget(round) {
  return 110 + (round - 1) * 30;
}

// A one-line taunt for the ban ceremony, per letter. The ceremony is the
// twist made visible: a giant struck-through letter and why it hurts.
export const BAN_TAUNTS = {
  s: "No more easy plurals.",
  a: "The alphabet loses its first letter.",
  e: "The letter English leans on most. Gone.",
  t: "No more -tion, no more -est.",
  i: "Half your verbs just died.",
  o: "Round vowels are over.",
  n: "No more -ing. No more -ness.",
  r: "The growl is gone.",
  l: "No more -ly endings.",
  u: "The last easy vowel falls.",
  d: "Past tense is cancelled.",
  c: "Hard sounds only from here.",
  m: "The hum goes quiet.",
  p: "No more pop.",
  g: "The forge loses its growl.",
  b: "No more boom.",
  h: "Silent, at last.",
  f: "The fire letter fades.",
  w: "No more wonder.",
  y: "Even the sometimes-vowel is banned.",
  k: "Sharp edges dulled.",
  v: "Victory gets harder to spell.",
  j: "The jackpot shrinks.",
  x: "No more X factor.",
  q: "The queen is dethroned.",
  z: "The last letter falls. Forge on.",
};

// A fresh round state: score so far, forges left, streak, forged words.
export function createRound(round) {
  return {
    round,
    banned: bannedLettersForRound(round),
    target: roundTarget(round),
    score: 0,
    forgesLeft: FORGES_PER_ROUND,
    streak: 0,
    forged: [],
  };
}
