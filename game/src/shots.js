// Screenshot scenes stage real match states, so the cover shows the actual game.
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
    state.clock = 35.5;
    state.score.azure = 1;
    state.score.ember = 1;
    state.surge = 4;
    state.passChain = 4;
    state.bestChain = 5;
    state.tactic = 'press';
    state.commentary = 'Dara drives at the box. One more surge pip lights the shot.';
    state.log = [
      { at: 35.5, text: 'Dara drives at the box. Surge rising.' },
      { at: 42.6, text: 'Tara levels it for Ember United.' },
      { at: 51.2, text: 'Corner to Azure City. Surge is building.' },
    ];
    Object.assign(state.stats.azure, { possession: 49, passesAtt: 22, passesComp: 18, shots: 6, onTarget: 4, saves: 2, corners: 3, throws: 4, tackles: 7, slides: 3, fouls: 1, cards: 0 });
    Object.assign(state.stats.ember, { possession: 35, passesAtt: 19, passesComp: 14, shots: 5, onTarget: 3, saves: 3, corners: 2, throws: 5, tackles: 6, slides: 4, fouls: 2, cards: 1 });
    const forward = state.players.find((p) => p.team === 'azure' && p.role === 'forward' && p.number === 9);
    const mate = state.players.find((p) => p.team === 'azure' && p.number === 11);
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
    const azureSeven = state.players.find((p) => p.team === 'azure' && p.number === 7);
    const emberSeven = state.players.find((p) => p.team === 'ember' && p.number === 7);
    azureSeven.x = PITCH.x + PITCH.width / 2 - 90;
    azureSeven.y = PITCH.y + PITCH.height / 2 + 165;
    emberSeven.x = PITCH.x + PITCH.width / 2 + 210;
    emberSeven.y = PITCH.y + PITCH.height / 2 - 150;
    const coverSpots = {
      'azure-1': [150, 370], 'azure-4': [390, 300], 'azure-7': [550, 500],
      'azure-11': [650, 515], 'azure-9': [870, 330], 'ember-1': [1130, 370],
      'ember-4': [925, 378], 'ember-7': [850, 190], 'ember-11': [690, 245],
      'ember-9': [520, 355],
    };
    for (const player of state.players) {
      const spot = coverSpots[`${player.team}-${player.number}`];
      player.x = spot[0];
      player.y = spot[1];
    }
    state.ball.x = forward.x;
    state.ball.y = forward.y;
    state.passTrail = [
      { x: azureSeven.x, y: azureSeven.y, age: 1.6 },
      { x: mate.x, y: mate.y, age: 0.8 },
      { x: forward.x, y: forward.y, age: 0.1 },
    ];
    forward.vx = 190;
    forward.vy = -42;
    mate.vx = 155;
    mate.vy = -72;
    defender.vx = -260;
    defender.vy = 90;
    defender.action = 'slide';
    defender.actionTime = 0.28;
    defender.actionDuration = 0.62;
    defender.actionPower = 1;
    defender.actionDirX = -0.94;
    defender.actionDirY = 0.34;
    defender.slideTimer = 0.34;
    for (const player of state.players) {
      if (player === forward || player === mate || player === defender || player.role === 'keeper') continue;
      player.vx = player.team === 'azure' ? 105 : -95;
      player.vy = player.y < PITCH.y + PITCH.height / 2 ? 34 : -34;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    world.resetMatch();
    state.score.azure = 2;
    state.score.ember = 1;
    state.clock = 15;
    state.lastScorer = 'Dara';
    state.bestChain = 6;
    state.commentary = 'Dara bends the surge shot inside the far post.';
    state.log = [
      { at: 15, text: 'Dara scores. The floodlights flare.' },
      { at: 35.5, text: 'Dara drives at the box. Surge rising.' },
      { at: 42.6, text: 'Tara levels it for Ember United.' },
    ];
    Object.assign(state.stats.azure, { possession: 61, passesAtt: 27, passesComp: 22, shots: 8, onTarget: 6, saves: 3 });
    Object.assign(state.stats.ember, { possession: 44, passesAtt: 23, passesComp: 17, shots: 6, onTarget: 4, saves: 4 });
    state.lastGoal = 'azure';
    state.banner = 'GOAL!';
    state.crowd = 1;
    state.goalTimer = 2.2;
    state.screen = SCREEN_GOAL;
    const scorer = state.players.find((p) => p.team === 'azure' && p.number === 9);
    scorer.x = PITCH.x + PITCH.width - 260;
    scorer.y = PITCH.y + PITCH.height / 2 - 90;
    state.ball.x = PITCH.x + PITCH.width + 17;
    state.ball.y = PITCH.y + PITCH.height / 2 + 12;
    state.ball.z = 8;
    state.ball.carrier = null;
    state.possession = null;
    jitter(world, 18);
    scorer.vx = -92;
    scorer.vy = -138;
    for (const player of state.players) {
      if (player === scorer || player.role === 'keeper') continue;
      player.vx = player.team === 'azure' ? 72 : -58;
      player.vy = player.y < PITCH.y + PITCH.height / 2 ? -46 : 46;
    }
    return { screen: SCREEN_GOAL };
  }
  if (name === 'end') {
    world.resetMatch();
    state.score.azure = 2;
    state.score.ember = 1;
    state.clock = 0;
    state.bestChain = 6;
    state.commentary = 'Full time. Azure City take the night final.';
    state.log = [
      { at: 0, text: state.commentary },
      { at: 15, text: 'Dara scores the winner for Azure City.' },
      { at: 42.6, text: 'Tara levels it for Ember United.' },
    ];
    Object.assign(state.stats.azure, { possession: 68, passesAtt: 29, passesComp: 24, shots: 9, onTarget: 6, saves: 3, corners: 4, throws: 6, tackles: 11, slides: 5, fouls: 2, cards: 1 });
    Object.assign(state.stats.ember, { possession: 52, passesAtt: 26, passesComp: 19, shots: 7, onTarget: 4, saves: 4, corners: 3, throws: 7, tackles: 10, slides: 6, fouls: 3, cards: 1 });
    state.crowd = 0.85;
    state.screen = SCREEN_FULLTIME;
    jitter(world, 12);
    for (const player of state.players) {
      if (player.role === 'keeper') continue;
      player.vx = player.team === 'azure' ? 64 : -42;
      player.vy = player.y < PITCH.y + PITCH.height / 2 ? 38 : -38;
    }
    return { screen: SCREEN_FULLTIME };
  }
  world.resetMatch();
  state.screen = SCREEN_TITLE;
  state.clock = 120;
  return { screen: SCREEN_TITLE };
}
