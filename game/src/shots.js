// The deterministic screenshot scenes behind ?shot=start|play|goal|end. Each one stages a
// real match state from the seeded world (same seed, same frame), paints it, and sets
// window.__shotReady so a screenshot can be taken without any interaction.
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { PITCH } from './config.js';

function jitter(world, amount) {
  for (const player of world.state.players) {
    player.x += world.random.range(-amount, amount);
    player.y += world.random.range(-amount, amount);
  }
}

export function stageShot(name, world) {
  const state = world.state;
  if (name === 'play') {
    world.resetMatch();
    state.screen = SCREEN_PLAY;
    state.clock = 72;
    // Azure forward driving at the Ember box, ball at his feet, defence closing in.
    const forward = state.players.find((p) => p.team === 'azure' && p.role === 'forward' && p.number === 9);
    const mate = state.players.find((p) => p.team === 'azure' && p.role === 'forward' && p.number === 11);
    const defender = state.players.find((p) => p.team === 'ember' && p.role === 'defender' && p.number === 4);
    forward.x = PITCH.x + PITCH.width - 320;
    forward.y = PITCH.y + PITCH.height / 2 - 40;
    mate.x = PITCH.x + PITCH.width - 430;
    mate.y = PITCH.y + PITCH.height / 2 + 120;
    defender.x = forward.x + 55;
    defender.y = forward.y + 48;
    state.ball.carrier = forward;
    state.ball.x = forward.x;
    state.ball.y = forward.y;
    state.possession = 'azure';
    state.activeIndex = state.players.indexOf(forward);
    state.charging = true;
    state.charge = 0.62;
    jitter(world, 14);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    world.resetMatch();
    state.score.azure = 1;
    state.score.ember = 0;
    state.clock = 97;
    state.lastGoal = 'azure';
    state.banner = 'GOAL!';
    state.crowd = 1;
    state.screen = SCREEN_GOAL;
    // The ball is in the back of the Ember net, the scorer wheeling away.
    const scorer = state.players.find((p) => p.team === 'azure' && p.number === 9);
    scorer.x = PITCH.x + PITCH.width - 260;
    scorer.y = PITCH.y + PITCH.height / 2 - 90;
    state.ball.x = PITCH.x + PITCH.width - 8;
    state.ball.y = PITCH.y + PITCH.height / 2 + 12;
    state.ball.z = 0;
    state.ball.carrier = null;
    state.possession = null;
    jitter(world, 18);
    return { screen: SCREEN_GOAL };
  }
  if (name === 'end') {
    world.resetMatch();
    state.score.azure = 2;
    state.score.ember = 1;
    state.clock = 0;
    state.screen = SCREEN_FULLTIME;
    jitter(world, 12);
    return { screen: SCREEN_FULLTIME };
  }
  // start: the title screen over a fresh kickoff formation.
  world.resetMatch();
  state.screen = SCREEN_TITLE;
  state.clock = 120;
  return { screen: SCREEN_TITLE };
}
