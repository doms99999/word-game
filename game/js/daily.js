// The Daily Ban: one seeded run per calendar day. Everyone who plays
// today faces the same racks, so scores compare fairly and the result
// begs to be shared: rounds survived, total score, best word, and a row
// of squares showing where the forge went cold.

// The seed for a date: YYYYMMDD folded into a 32-bit integer.
export function dailySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  let seed = y * 10000 + m * 100 + d;
  seed = Math.imul(seed ^ (seed >>> 16), 2246822519);
  seed = Math.imul(seed ^ (seed >>> 13), 3266489917);
  return (seed ^ (seed >>> 16)) >>> 0;
}

// A human label for today, shown on the menu and the share text.
export function dailyLabel(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// The shareable result: one green square per round cleared, a red square
// for the round that ended the run, then the best forge of the day.
export function shareText({ roundsCleared, totalScore, bestWord, bestScore, date = new Date() }) {
  const squares = "🟩".repeat(roundsCleared) + "🟥";
  const lines = [
    `BANNED! Daily ${dailyLabel(date)}`,
    `${squares}  Round ${roundsCleared + 1} · ${totalScore.toLocaleString("en-US")} pts`,
  ];
  if (bestWord) lines.push(`Best forge: ${bestWord.toUpperCase()} +${bestScore}`);
  lines.push("Forge words while the alphabet shrinks.");
  return lines.join("\n");
}

// Copy text to the clipboard, with a textarea fallback for older browsers.
export async function copyShareText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
    return copied;
  }
}
