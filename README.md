# best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dyn92/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dyn92/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberfall Vale — a complete original 2D survival game: gather, craft, build, and survive five days and nights against the Gloomwolves.

## The game

You are Wren, a forager in a misty vale. Chop pines, break stone, pick berries and gather fiber by day; build a campfire, fences and a shelter before dusk; and when night falls the Gloomwolves hunt. Your axe answers them — a wolf driven off leaves a pelt, and a pelt sews a warm cloak. Hunger drains faster at night and while running, so every choice spends one resource to save another. Survive 5 days to win.

- Day/night cycle with a sun/moon dial, firelight and torchlight after dark
- Health and hunger readouts, a 9-slot inventory, gathering, building and crafting
- Gloomwolves that stalk, chase, fear fire and flee at dawn; rain and a ruined stone circle for mood
- Keyboard + mouse, offline static files, synthesized WebAudio sounds (no audio files)

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## How it is built

- `game/` — the playable game as static files (`index.html` + ES modules under `game/src/`, no library, no network)
- `main.ts` — the Node 22 program that hands the entry in (copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library)
- `screenshots/` — 4 real renders of the game's own code, taken headless with Playwright Chromium
- `shots.json` — the four staged scenes the screenshots were taken from

---

<sub>Entered on [make.fun](https://make.fun/?ref=amsc6jjj&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
