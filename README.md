[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/zakyShadra/night-league-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/zakyShadra/night-league-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Azure City vs Ember United: Night League Soccer

A complete 2D soccer game played at night under floodlights. Azure City (sky shirt, white sash and navy shorts) takes on Ember United (orange shirt, black chest band and black shorts) in a five-a-side match lasting two
real minutes, presented as a 90-minute night final with named original players,
a referee, live commentary, real match stats and a full-time whistle. Completed
Azure City passes, won tackles and shots on target build Floodlight Surge: each of
five pips adds shot power, and a full surge bends a glowing shot. All art is
drawn in code and all sounds are synthesized with WebAudio. Nothing is loaded
from the network and no real clubs or players appear.

## How to play

- **Move:** WASD or arrow keys. The player you control wears a yellow ring and a
  small yellow marker. When the other team has the ball, control switches to the
  Azure City player nearest the ball.
- **Aim:** move the mouse. A short arrow shows where your shot will go.
- **Shoot:** hold Click or Space to charge the shot, release to shoot. A longer
  charge means a harder, higher shot. Shots rise off the grass and dip back down.
- **Pass:** X or right-click passes to the teammate best lined up with your aim.
- **Sprint:** hold Shift. Sprinting drains the stamina bar under your player; it
  refills when you stop sprinting.
- **Tactics:** **1** Press, **2** Balanced, **3** Counter. Press sends three Azure City players to hunt the ball and pushes support higher, but sprinting drains faster. Counter drops the press and preserves sprint stamina.
- **P:** pause. **M:** mute. **R:** restart the match. **H:** help screen.

Scoring: put the ball between the posts and over the goal line. After a goal the
teams reset for kickoff, with the team that conceded kicking off. The broadcast
clock runs from 00:00 to 90:00 across the two real minutes; at full time the
end screen shows the result plus possession, passes, shots, shots on target,
saves and Azure City's best pass chain. Press R or Enter to play again.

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

- `?shot=play&seed=1` - cover frame: late match, Azure City forward charging a high-surge shot
- `?shot=goal&seed=1` - GOAL banner with the ball in the net
- `?shot=end&seed=1` - full-time screen, Azure City 2 - 1 Ember United
- `?shot=start&seed=1` - title screen over the kickoff formation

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
