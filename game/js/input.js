// Input: keyboard play. Typing a letter picks the first matching unused
// rack tile; Enter forges; Backspace returns the last tile; Escape
// clears the word; Space shuffles. Mouse and touch go through the tile
// buttons render.js builds. Banned letters get their own feedback path
// so the player learns the ban the moment they reach for it.

export function createKeyboardInput({ onLetter, onForge, onUndo, onClear, onShuffle, isPlaying }) {
  function handleKeyDown(event) {
    if (!isPlaying()) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === "Enter") {
      event.preventDefault();
      onForge();
    } else if (key === "Backspace") {
      event.preventDefault();
      onUndo();
    } else if (key === "Escape") {
      event.preventDefault();
      onClear();
    } else if (key === " ") {
      event.preventDefault();
      onShuffle();
    } else if (/^[a-zA-Z]$/.test(key)) {
      event.preventDefault();
      onLetter(key.toLowerCase());
    }
  }
  window.addEventListener("keydown", handleKeyDown);
  return function removeKeyboardInput() {
    window.removeEventListener("keydown", handleKeyDown);
  };
}
