[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/zakyShadra/night-league-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/zakyShadra/night-league-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Azure vs Ember: Night League Soccer

A complete 2D soccer game played at night under floodlights. Azure (bright cyan
and white) takes on Ember (orange and red) in a five-a-side match lasting two
minutes, with a goalkeeper on each side, a scoreboard, a match clock and a
full-time whistle. All art is drawn in code and all sounds are synthesized with
WebAudio. Nothing is loaded from the network and no real clubs or players appear.

## How to play

- **Move:** WASD or arrow keys. The player you control wears a yellow ring and a
  small yellow marker. When the other team has the ball, control switches to the
  Azure player nearest the ball.
- **Aim:** move the mouse. A short arrow shows where your shot will go.
- **Shoot:** hold Click or Space to charge the shot, release to shoot. A longer
  charge means a harder, higher shot. Shots rise off the grass and dip back down.
- **Pass:** X or right-click passes to the teammate best lined up with your aim.
- **Sprint:** hold Shift. Sprinting drains the stamina bar under your player; it
  refills when you stop sprinting.
- **P:** pause. **M:** mute. **R:** restart the match. **H:** help screen.

Scoring: put the ball between the posts and over the goal line. After a goal the
teams reset for kickoff, with the team that conceded kicking off. The clock
counts down from 02:00; at 00:00 the full-time whistle blows and the end screen
shows the result. Press R or Enter to play again.

## How to run

No build step and no dependencies. Serve the `game/` folder with any static
server and open it in a desktop browser:

```
node serve.ts
```

then open http://localhost:8080. Or serve it with Python:

```
python3 -m http.server --directory game 8000
```

## Deterministic screenshots

The game stages four fixed scenes for screenshots, each with a fixed seed:

- `?shot=start&seed=1` - title screen over the kickoff formation
- `?shot=play&seed=1` - mid-match, Azure forward charging a shot
- `?shot=goal&seed=1` - GOAL banner with the ball in the net
- `?shot=end&seed=1` - full-time screen, Azure 2 - 1 Ember

`?clock=N` shortens the match to N seconds for testing (the default is 120).

## Files

- `game/index.html` - the page that loads the game
- `game/src/main.js` - boot, the fixed-step loop, screenshot staging
- `game/src/world.js` - match state, ball physics, AI teams, goals, clock
- `game/src/render.js` - the night stadium, pitch, players, scoreboard, overlays
- `game/src/input.js` - keyboard and mouse
- `game/src/audio.js` - synthesized sounds (kick, whistle, cheer, click)
- `game/src/config.js` - pitch, teams, speeds and tuning
- `game/src/random.js` - seeded random generator
- `game/src/shots.js` - the four deterministic screenshot scenes
- `serve.ts` - a tiny static server for local play
- `main.ts` - the entry program that builds the dossier

## License

MIT, see LICENSE.
