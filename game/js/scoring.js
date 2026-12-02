// Scoring: what a forged word pays. Letter values times a length
// multiplier times a streak multiplier, plus flat bonuses the player can
// chase: jackpot letters (J Q X Z) and epic seven-letter forges.

import { JACKPOT_LETTERS, LETTER_VALUES } from "./letter-bag.js";

export const JACKPOT_BONUS = 25;
export const EPIC_LENGTH = 7;
export const EPIC_BONUS = 50;

// Longer words pay disproportionately: the core skill of BANNED! is
// finding long words as the alphabet shrinks.
export function lengthMultiplier(word) {
  const n = word.length;
  if (n >= 8) return 6;
  if (n === 7) return 4;
  if (n === 6) return 3;
  if (n === 5) return 2;
  return 1;
}

// Consecutive forges without a shuffle heat the streak: +0.5 each, x3 max.
export function streakMultiplier(streak) {
  return Math.min(3, 1 + streak * 0.5);
}

// The raw letter sum of a word, before multipliers.
export function letterSum(word) {
  let sum = 0;
  for (const letter of word.toLowerCase()) sum += LETTER_VALUES[letter] || 0;
  return sum;
}

// True when the word uses a jackpot letter (J, Q, X or Z).
export function hasJackpotLetter(word) {
  for (const letter of word.toLowerCase()) {
    if (JACKPOT_LETTERS.has(letter)) return true;
  }
  return false;
}

// The full price of a forge at the current streak, with its parts broken
// out so the UI can show the player exactly why it paid what it paid.
export function scoreWord(word, streak) {
  const base = letterSum(word);
  const byLength = lengthMultiplier(word);
  const byStreak = streakMultiplier(streak);
  const jackpot = hasJackpotLetter(word) ? JACKPOT_BONUS : 0;
  const epic = word.length >= EPIC_LENGTH ? EPIC_BONUS : 0;
  const total = Math.round(base * byLength * byStreak) + jackpot + epic;
  return { total, base, byLength, byStreak, jackpot, epic };
}

// A short label for a forge's best feature, shown as a popup: EPIC FORGE,
// JACKPOT, or the streak multiplier when it is hot.
export function forgeLabel(word, streak) {
  if (word.length >= EPIC_LENGTH) return "EPIC FORGE";
  if (hasJackpotLetter(word)) return "JACKPOT";
  if (streakMultiplier(streak) >= 2) return `STREAK x${streakMultiplier(streak).toFixed(1)}`;
  return "";
}
