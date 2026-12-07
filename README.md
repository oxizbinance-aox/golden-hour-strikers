# golden-hour-strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/oxizbinance-aox/golden-hour-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/oxizbinance-aox/golden-hour-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Golden Hour Strikers** — five-a-side arcade soccer at sunset. You are Crimson. Beat Navy before the two-minute clock runs out.

## Run it

```sh
node serve.ts
# then open http://127.0.0.1:8080
```

The game is plain static files under `game/` (ES modules, no build step, no libraries, no network requests). Serve it with any static server; `node serve.ts` is the one included here.

## How to play

| Input | Action |
|---|---|
| WASD / arrow keys | Move the controlled player (gold ring) |
| Space (hold, then release) | Shoot — hold longer for more power, watch the charge bar |
| X | Pass to a teammate (control switches to the receiver) |
| Shift | Switch control to the teammate nearest the ball |
| M | Mute / unmute |
| P | Pause |
| Mouse | Click KICK OFF, PLAY AGAIN, or the SOUND ON button |

## Match rules

- 5v5, one 2-minute match. The clock counts 2:00 down to 0:00, then the full-time screen shows the result and the final stats (shots, possession, tackles) with a restart button.
- Crimson attacks the right-hand goal, Navy the left. A goal shows a GOAL! banner with the scorer and the updated score for 2.6 seconds, the crowd cheers, then the conceding team kicks off again.
- The ball has friction, bounces off the walls everywhere except inside the goal mouths, and flies with a motion trail when shot hard. Shots charge from 470 to 940 px/s by hold time; passes travel at 430 px/s.
- Tackles poke the ball loose; keepers catch fast balls on their line and distribute out to a full-back; defenders deflect shots.
- The AI holds formation and leans toward the ball, presses the carrier, marks the most dangerous opponent, makes support runs, dribbles at goal, shoots in range, and passes when crowded. Keepers hold a central spot, then dive at the shot's projected crossing point — a heartbeat late, and one guess per shot, so a well-placed shot near a post beats them.

## Sound

Every sound is synthesised live with WebAudio — no audio files, nothing to download: a two-tone whistle for kickoff, a long whistle at full time, a kick thump whose volume follows shot power, a crowd cheer on goals, and a quiet ambient crowd loop that starts on the first click or keypress. M mutes everything.

## Screenshots

Four real renders of the game's own code, taken in desktop Chrome at 1280×720 from `shots.json` (`?shot=…&seed=…` stages each scene by playing the real rules forward):

1. `1-kickoff.jpg` — title screen over the formation, ball on the centre spot, 0–0, 2:00.
2. `2-dribble.jpg` — mid-play, Crimson #9 driving at the Navy goal, ball trail, defender closing, 0–0 at 1:52.
3. `3-goal.jpg` — GOAL! Eko #9 scores for Crimson, 1–0, ball in the net, 1:41.
4. `4-fulltime.jpg` — FULL TIME, Crimson win 4–1, final stats, PLAY AGAIN.

## Tech

- `main.ts` (Node 22) copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` with the vendored `vendor/makefun-game.ts` (copied from the kit unchanged, sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`). All paths resolve from `import.meta.url`, never from `process.cwd()`; the dossier is byte-identical across runs.
- `game/src/` — `config.js` (dimensions, palette, squads), `world.js` (state, physics, AI, match flow), `render.js` (canvas painting), `input.js` (keyboard + mouse), `audio.js` (WebAudio synth), `shots.js` (staged screenshot scenes), `random.js` (seeded RNG), `main.js` (boot + loop).
- `shots.json` lists the four staged shots; `serve.ts` is the local static server.

## Claims

- C001: The game is titled Golden Hour Strikers.
- C002: It is 5v5, five players per team.
- C003: It is single-player: the human plays Crimson against AI Navy.
- C004: A match lasts 2 minutes (120 seconds).
- C005: The clock counts down from 2:00 to 0:00.
- C006: At 0:00 a full-time screen shows the result and a restart button.
- C007: The restart button (or Space) starts a new match.
- C008: Crimson attacks the right-hand goal.
- C009: Navy attacks the left-hand goal.
- C010: Crimson's kit is crimson (#e63946), Navy's is dark navy (#1d3557).
- C011: Every player wears their shirt number on their body.
- C012: Each team fields a goalkeeper, two defenders, a midfielder and a forward.
- C013: Crimson is Adi #1, Bima #4, Cakra #5, Dewa #8, Eko #9; Navy is Fajar #1, Guntur #3, Hadi #4, Irfan #7, Jaya #10.
- C014: WASD or the arrow keys move the controlled player.
- C015: Holding Space charges a shot; releasing fires it.
- C016: A charge bar appears above the controlled player while charging.
- C017: X passes to a teammate.
- C018: Shift switches control to the teammate nearest the ball.
- C019: M toggles mute.
- C020: P pauses and resumes.
- C021: The KICK OFF, PLAY AGAIN and SOUND ON buttons work with the mouse.
- C022: The ball slows with friction when rolling free.
- C023: The ball bounces off the walls except inside the goal mouths.
- C024: Shot speed runs from 470 to 940 px/s by hold time.
- C025: Passes travel at 430 px/s toward the receiver's lead position.
- C026: An opponent glued to the carrier can poke the ball loose (tackle).
- C027: A goalkeeper catches a fast ball that crosses his line within reach.
- C028: A defender in a fast ball's path deflects it and kills its pace.
- C029: A goal shows a GOAL! banner for 2.6 seconds.
- C030: The crowd cheers (sound and bouncing dots) on every goal.
- C031: After the banner, both teams reset for a kickoff.
- C032: The conceding team takes the kickoff.
- C033: AI teammates hold their formation shape.
- C034: The whole AI team leans toward the ball's position.
- C035: The AI player nearest the ball presses it.
- C036: A second AI player marks the most dangerous opponent.
- C037: AI teammates make support runs ahead of the carrier.
- C038: An AI carrier dribbles at the enemy goal and shoots in range.
- C039: An AI carrier passes when a defender is on top of them.
- C040: A keeper dives at the shot's projected crossing point on his line.
- C041: The keeper starts his dive a heartbeat after the shot is released.
- C042: The keeper's dive point is one guess per shot, with a small error.
- C043: A keeper who gathers a loose ball distributes it to a full-back.
- C044: The kickoff whistle is a short two-tone whistle.
- C045: The full-time whistle is a long two-tone whistle.
- C046: A kick plays a thump whose volume follows shot power.
- C047: A goal plays a crowd cheer.
- C048: A quiet ambient crowd loop runs during play.
- C049: All sounds are synthesised with WebAudio; the game ships no audio files.
- C050: The mute button toggles all sound at once.
- C051: The scoreboard HUD is visible on every screen.
- C052: The HUD shows CRIMSON and NAVY chips with the score between them.
- C053: The clock is drawn in monospace in the HUD.
- C054: The HUD carries the GOLDEN HOUR STRIKERS title.
- C055: The HUD carries a SOUND ON / MUTED button.
- C056: A footer strip lists the controls under the pitch.
- C057: The pitch has alternating mowing stripes in two greens.
- C058: The pitch has white chalk touchlines, a halfway line and a centre circle with a spot.
- C059: The pitch has a penalty box on each end.
- C060: The pitch has a six-yard box on each end.
- C061: The pitch has a penalty spot on each end.
- C062: The pitch has corner arcs.
- C063: Each goal has white posts and a visible net mesh.
- C064: The net bulges on the side a goal is scored.
- C065: Crowd stands ring the pitch on all four sides.
- C066: Crowd dots bounce when the crowd is excited after a goal.
- C067: Floodlight glow sits in the top corners of the pitch.
- C068: Advertising boards ring the pitch with original slogans.
- C069: The board slogans are CHECK FIRST, GOLDEN HOUR FC, PLAY BRAVE and NO SHORTCUTS.
- C070: A warm golden-hour wash tints the pitch.
- C071: Players cast long soft shadows toward the evening sun.
- C072: Players bob while they run.
- C073: Players are round-shaded, not flat discs.
- C074: Players have skin-tone heads with a hair cap.
- C075: Players show a direction tick where they face.
- C076: The controlled player has a gold ring and a gold marker above them.
- C077: The ball is white with dark patches and a drop shadow.
- C078: The ball leaves a fading motion trail when it flies fast.
- C079: The charge bar turns red past three-quarters power.
- C080: The GOAL! banner is big bold type in the scoring team's colour.
- C081: The goal banner names the scorer with their number.
- C082: The title screen shows the game name, the premise, the controls and a KICK OFF button.
- C083: The full-time screen shows FULL TIME, the result line and the final score.
- C084: The full-time screen shows shots, possession and tackles for both teams.
- C085: The full-time screen has a PLAY AGAIN button.
- C086: The pause overlay reads PAUSED with a resume hint.
- C087: The canvas is 1280×720.
- C088: The four screenshots are real renders of the game's own code.
- C089: Screenshot 1 shows kickoff: formation, centre ball, 0–0, 2:00.
- C090: Screenshot 2 shows mid-play: a Crimson striker with the ball, a Navy defender closing, a ball trail, clock running.
- C091: Screenshot 3 shows a goal moment: ball in the net, GOAL! banner, 1–0.
- C092: Screenshot 4 shows full time: result, final score, stats, restart button.
- C093: Screenshot scenes are staged by playing the real rules forward from a fixed seed.
- C094: The same seed always gives the same screenshot frame.
- C095: The game is plain static files with no build step.
- C096: The game makes no network requests; every file it loads is under game/.
- C097: The game uses no JavaScript library or engine.
- C098: The game is ES modules loaded from index.html.
- C099: main.ts runs on Node 22 with the standard library only.
- C100: main.ts writes to MAKEFUN_OUTPUT_DIR or /output.
- C101: main.ts resolves its inputs from import.meta.url, never from process.cwd().
- C102: main.ts refuses to hand in fewer than 3 or more than 4 screenshots.
- C103: The dossier is byte-identical across two runs of main.ts.
- C104: vendor/makefun-game.ts is byte-identical to the kit copy.
- C105: The repository license is MIT.
- C106: The repository was created after the competition opened.
- C107: shots.json lists the four staged shots with their seeds.
- C108: serve.ts serves game/ on 127.0.0.1 and refuses paths outside it.
- C109: The clock does not run during the goal banner.
- C110: Leaving the tab pauses a running game.
- C111: Control auto-switches to the Crimson player nearest a loose ball.
- C112: Passing switches control to the receiver.
- C113: Carrying the ball is slightly slower than running free.
- C114: A shot has a short cooldown before the next shot.
- C115: The ball trail holds up to 14 fading positions.
- C116: Crowd dots use eight colours.
- C117: The HUD is a dark glass bar with a gold underline.
- C118: Gold (#ffd166) is the accent colour throughout.
- C119: The pitch greens are #1f7a3d and #2ea44f.
- C120: The game, the art, the sounds and the names are original; nothing is copied from a commercial game.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=e8v4jyxk&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
