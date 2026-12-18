# Lanternfall Duels 🏮

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/1220110974/lanternfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/1220110974/lanternfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A three-lane card duel against the Gloam Warden, built for the
[make.fun](https://make.fun) "Make the best card game" bounty.

## The game

You hold three lanes — **▲ Ember**, **● Tide**, **✚ Thorn** — against a
Warden who telegraphs the lane it means to break every round. Play beasts
and spells from your hand with lantern energy; a beast played into its
matching lane is **kindled** for +1 attack (★ Star beasts kindle anywhere).
End your turn and your beasts strike the beast opposite, or the Warden's
20 life if that lane stands empty. Survivors strike back. First hero to
zero life loses their lanterns.

- **Cards that combine:** Ward turtles soak a hit for your blast, Seed
  Sprites mend you, Bramble Bears grow every round, Phoenix Moths burst
  on death, Tide Surge buffs the whole board.
- **A readable opponent:** the Warden's intent line names its target lane,
  so every hand is a decision — cover the lane, trade up, or race.
- **Feel:** cards deal in, lunge when they attack, float their damage,
  and the whole duel is scored with synthesized WebAudio plucks and tolls.
  No audio or image files; everything is drawn and sounded in code.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then open http://localhost:8080
```

Mouse: click a card, then a lane; **End turn** to strike.
Keyboard: `1`–`8` select a card, `Q`/`W`/`E` choose a lane, `Space` ends the turn.

## Layout

- `game/index.html` + `game/style.css` — the table
- `game/src/cards.js` — the card pool, suits and kindling
- `game/src/engine.js` — duel state, combat, spells
- `game/src/ai.js` — the Warden's intent and plays
- `game/src/render.js` — DOM rendering and animation hooks
- `game/src/audio.js` — synthesized sound
- `game/src/main.js` — screens, input, event animation
- `main.ts` — hands `game/` + `screenshots/` to `/output` with the dossier
- `screenshots/` — title, mid-duel, victory and defeat, rendered by the game itself

## License

MIT — see [LICENSE](LICENSE).
