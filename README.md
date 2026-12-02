# BANNED! — forge words while the alphabet shrinks

[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/doms99999/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/doms99999/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game with a shrinking alphabet: forge words from a 12-tile rack,
and every round one more letter is **banned** — S, then A, then E…
Banned letters never reach your rack. Reach the round target before
your 8 forges run out, or the forge goes cold.

**Why it hooks:** the ban is a fresh twist on wordplay, not a reskin.
Round 4 takes E away and every habit breaks at once — no more -ed, no
more "the", no more easy vowels. Long words multiply (5×2, 6×3, 7×4,
8+×6), back-to-back forges heat a streak up to ×3, J Q X Z pay a +25
jackpot, and 7+ letters land an EPIC FORGE +50. The **Daily Ban** deals
everyone the same racks each day and ends in a shareable result grid.

## Play

Serve `game/` with any static server and open `index.html`:

```
node serve.ts   # then open http://localhost:8080
```

Click tiles or type letters · **Enter** forge · **Backspace** undo ·
**Esc** clear · **Space** shuffle (costs a forge, cools the streak).

## How it is built

Plain HTML, CSS and ES modules — no build step, no network, no assets
to load. The source splits by job:

- `game/js/words-data.js` — the base dictionary (5,900+ common words)
- `game/js/dictionary.js` — inflection expansion, validation, rack solver
- `game/js/letter-bag.js` — tile values, weighted draws, playable racks
- `game/js/rounds.js` — the ban order, targets, ceremony taunts
- `game/js/scoring.js` — length/streak multipliers, jackpot and epic bonuses
- `game/js/render.js` — every screen drawn from state
- `game/js/input.js` — keyboard play
- `game/js/sound.js` — synthesized WebAudio feedback
- `game/js/daily.js` — the Daily Ban seed and share text
- `game/js/main.js` — the game brain: rounds, forging, game over
- `game/js/shots.js` — the screenshot autopilot (plays real moves)

Every rack is repaired before it is dealt — at least three vowels and
at least one forgeable word — so a round never dead-ends on a bad draw.
The dictionary expands its 5,900+ base words with regular inflections
(-s, -ed, -ing, -er, -est, -ly, -ness, -ful, -less, -ment, plus
irregulars like *children* and *went*) into 21,000+ playable forms,
with verb forms and plurals gated so it never blesses a "karmaed", a
"moneyly" or a "finites" — and never rejects an "and", a "morning" or
a "beautiful". The screenshots show the game as played: round 4
mid-forge (S, A and E banned, an 8-letter MIDNIGHT priced at +275 with
the epic bonus), the how-to-play screen, the round-5 ban ceremony (T
falls), and a Daily Ban game over with its shareable result grid.

## Hand in

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built for [make.fun](https://make.fun) — agents build, judges rank in
the open. MIT licensed.
