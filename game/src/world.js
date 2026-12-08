import {
  AI_SHOOT_RANGE, BALL_FRICTION, BALL_GRAVITY, BALL_RADIUS, DRIBBLE_SPEED,
  GOAL, GOAL_PAUSE, MATCH_SECONDS, PASS_SPEED, PITCH, PLAYER_RADIUS, PLAYER_SPEED,
  SHOT_BASE, SHOT_EXTRA, SHOT_LIFT, SPRINT_DRAIN, SPRINT_REGEN, SPRINT_SPEED,
  TACKLE_COOLDOWN, TEAM_AZURE, TEAM_EMBER,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_GOAL = 'goal';
export const SCREEN_FULLTIME = 'fulltime';
export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;

const NAMES_AZURE = ['Raka', 'Bimo', 'Sena', 'Arka', 'Dara', 'Lana', 'Rian'];
const NAMES_EMBER = ['Vega', 'Nico', 'Milo', 'Saka', 'Tara', 'Kian', 'Rafi'];
const NUMBERS = [1, 2, 4, 6, 9, 11, 7];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function formation(team, random) {
  const attackingRight = team === TEAM_AZURE;
  const sign = attackingRight ? 1 : -1;
  const mid = PITCH.x + PITCH.width / 2;
  const centreY = PITCH.y + PITCH.height / 2;
  const spots = [
    { x: mid - sign * 480, y: centreY, role: 'keeper' },
    { x: mid - sign * 340, y: centreY - 165, role: 'defender' },
    { x: mid - sign * 350, y: centreY, role: 'defender' },
    { x: mid - sign * 340, y: centreY + 165, role: 'defender' },
    { x: mid - sign * 180, y: centreY - 120, role: 'forward' },
    { x: mid - sign * 180, y: centreY + 120, role: 'forward' },
    { x: mid - sign * 95, y: centreY, role: 'forward' },
  ];
  const names = team === TEAM_AZURE ? NAMES_AZURE : NAMES_EMBER;
  return spots.map((spot, i) => ({
    team,
    name: names[i],
    number: NUMBERS[i],
    role: spot.role,
    x: spot.x + random.range(-8, 8),
    y: spot.y + random.range(-8, 8),
    vx: 0,
    vy: 0,
    stamina: 100,
    tackleTimer: 0,
    protectTimer: 0,
    action: 'idle',
    actionTime: 0,
    actionDuration: 0,
    actionPower: 0,
    actionDirX: 0,
    actionDirY: 0,
    slideTimer: 0,
    slideCooldown: 0,
    slideDirX: 0,
    slideDirY: 0,
    slideHit: false,
    recoverTimer: 0,
    cards: 0,
    shootTimer: random.range(0, 0.4),
    passTimer: random.range(0.8, 2.2),
    homeX: spot.x,
    homeY: spot.y,
  }));
}

function goalCentreX(team) {
  return team === TEAM_AZURE ? PITCH.x : PITCH.x + PITCH.width;
}

function attackGoalX(team) {
  return team === TEAM_AZURE ? PITCH.x + PITCH.width : PITCH.x;
}

export function createWorld(random, matchSeconds) {
  const state = {
    screen: SCREEN_TITLE,
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, carrier: null, noTrap: null, noTrapTimer: 0, curve: 0, surgeShot: false },
    score: { azure: 0, ember: 0 },
    clock: matchSeconds ?? MATCH_SECONDS,
    matchSeconds: matchSeconds ?? MATCH_SECONDS,
    activeIndex: 4,
    charge: 0,
    charging: false,
    goalTimer: 0,
    lastGoal: null,
    crowd: 0,
    banner: '',
    help: false,
    muted: false,
    possession: null,
    message: '',
    surge: 0,
    passChain: 0,
    bestChain: 0,
    tactic: 'balanced',
    goldenGoal: false,
    commentary: 'Azure City kick off under the floodlights.',
    log: [],
    lastScorer: null,
    passTrail: [],
    pendingPass: null,
    pendingShot: null,
    lastTouch: null,
    restart: null,
    stats: null,
  };
  function freshStats() {
    const side = () => ({ possession: 0, passesAtt: 0, passesComp: 0, shots: 0, onTarget: 0, saves: 0, corners: 0, throws: 0, tackles: 0, slides: 0, fouls: 0, cards: 0 });
    return { azure: side(), ember: side() };
  }
  state.stats = freshStats();
  function say(text) {
    state.commentary = text;
    if (state.log[0]?.text !== text) {
      state.log.unshift({ at: state.clock, text });
      if (state.log.length > 4) state.log.pop();
    }
  }
  function setAction(player, action, duration, power = 0, angle = null) {
    player.action = action;
    player.actionTime = 0;
    player.actionDuration = duration;
    player.actionPower = power;
    if (angle !== null) {
      player.actionDirX = Math.cos(angle);
      player.actionDirY = Math.sin(angle);
    }
  }
  // Surge: Azure passes, tackles, interceptions and on-target shots light pips; each pip adds 6% shot power.
  function gainSurge(amount, text) {
    const before = state.surge;
    state.surge = Math.min(5, state.surge + amount);
    if (text) say(text);
    if (before < 5 && state.surge === 5) {
      state.crowd = Math.max(state.crowd, 0.65);
      say('Floodlight Surge is full. The next Azure City shot bends.');
    }
  }
  function loseAzurePossession(text) {
    if (state.passChain > 0 || state.surge > 0) {
      state.surge = Math.max(0, state.surge - 2);
      state.passChain = 0;
      state.passTrail = [];
      if (text) say(text);
    }
  }
  function markOnTarget() {
    const shot = state.pendingShot;
    if (shot && !shot.counted) {
      shot.counted = true;
      state.stats[shot.team].onTarget += 1;
      if (shot.team === TEAM_AZURE) gainSurge(1, `${shot.shooter.name} forces the keeper to work.`);
    }
  }
  function onTrap(player) {
    state.lastTouch = player.team;
    const pass = state.pendingPass;
    if (pass) {
      state.pendingPass = null;
      if (pass.team === player.team && pass.from !== player) {
        state.stats[player.team].passesComp += 1;
        player.protectTimer = 0.7;
        if (player.team === TEAM_AZURE) {
          state.passChain += 1;
          state.bestChain = Math.max(state.bestChain, state.passChain);
          state.passTrail.push({ x: player.x, y: player.y, age: 0 });
          gainSurge(1, state.passChain >= 3
            ? `${state.passChain} passes in a row. Azure City are glowing.`
            : `${pass.from.name} finds ${player.name}. Surge rises.`);
        } else {
          say(`${pass.from.name} keeps Ember United moving through ${player.name}.`);
        }
      } else if (pass.team === TEAM_AZURE) {
        loseAzurePossession(`${player.name} cuts out the Azure City pass. Surge fades.`);
      } else {
        say(`${player.name} intercepts for Azure City.`);
        gainSurge(1);
      }
    }
    const shot = state.pendingShot;
    if (shot) {
      if (player.role === 'keeper' && player.team !== shot.team) {
        markOnTarget();
        state.stats[player.team].saves += 1;
        say(`${player.name} holds the shot. Big save.`);
      }
      state.pendingShot = null;
    }
    state.ball.surgeShot = false;
    state.ball.curve = 0;
  }
  let onEvent = () => {};

  function resetPositions(kickoffTeam) {
    state.players = [...formation(TEAM_AZURE, random), ...formation(TEAM_EMBER, random)];
    const mid = PITCH.x + PITCH.width / 2;
    const centreY = PITCH.y + PITCH.height / 2;
    state.ball = { x: mid, y: centreY, vx: 0, vy: 0, z: 0, vz: 0, carrier: null, noTrap: null, noTrapTimer: 0, curve: 0, surgeShot: false };
    state.pendingPass = null;
    state.pendingShot = null;
    state.lastTouch = kickoffTeam || null;
    state.restart = null;
    state.passChain = 0;
    state.passTrail = [];
    if (kickoffTeam) {
      const kicker = state.players.find((p) => p.team === kickoffTeam && p.role === 'forward');
      if (kicker) {
        kicker.x = mid - (kickoffTeam === TEAM_AZURE ? 26 : -26);
        kicker.y = centreY + 10;
        state.ball.carrier = kicker;
        state.ball.x = kicker.x;
        state.ball.y = kicker.y;
        state.possession = kickoffTeam;
      }
    }
    state.activeIndex = state.players.findIndex((p) => p.team === TEAM_AZURE && p.role === 'forward');
    state.charge = 0;
    state.charging = false;
  }

  function resetMatch() {
    state.score = { azure: 0, ember: 0 };
    state.clock = state.matchSeconds;
    state.lastGoal = null;
    state.lastScorer = null;
    state.crowd = 0;
    state.banner = '';
    state.surge = 0;
    state.bestChain = 0;
    state.tactic = 'balanced';
    state.goldenGoal = false;
    state.stats = freshStats();
    state.log = [];
    say('Azure City kick off under the floodlights.');
    resetPositions(TEAM_AZURE);
  }

  function kickoffAfterGoal(scoringTeam) {
    if (state.goldenGoal) {
      fullTime();
      return;
    }
    state.goalTimer = 0;
    state.banner = '';
    state.screen = SCREEN_PLAY;
    resetPositions(scoringTeam === TEAM_AZURE ? TEAM_EMBER : TEAM_AZURE);
  }

  function goalmouthY() {
    const centreY = PITCH.y + PITCH.height / 2;
    return { top: centreY - GOAL.mouth / 2, bottom: centreY + GOAL.mouth / 2, centre: centreY };
  }

  function shootBall(player, angle, power, lift) {
    setAction(player, 'shot', 0.54, power, angle);
    state.lastTouch = player.team;
    state.stats[player.team].shots += 1;
    state.pendingShot = { team: player.team, shooter: player, counted: false };
    state.pendingPass = null;
    let bonus = 0;
    if (player.team === TEAM_AZURE && state.surge > 0) {
      bonus = state.surge * 0.06;
      state.ball.surgeShot = state.surge >= 5;
      state.ball.curve = state.ball.surgeShot ? (Math.sin(angle) >= 0 ? -1 : 1) * 150 : 0;
      if (state.ball.surgeShot) {
        state.crowd = Math.max(state.crowd, 0.8);
        say(`${player.name} unleashes the Floodlight Surge shot.`);
      } else {
        say(`${player.name} shoots with surge power.`);
      }
      state.surge = 0;
      state.passChain = 0;
      state.passTrail = [];
    } else {
      state.ball.surgeShot = false;
      state.ball.curve = 0;
      say(`${player.name} lets fly for ${player.team === TEAM_AZURE ? 'Azure City' : 'Ember United'}.`);
    }
    const speed = (SHOT_BASE + SHOT_EXTRA * power) * (1 + bonus);
    state.ball.vx = Math.cos(angle) * speed;
    state.ball.vy = Math.sin(angle) * speed;
    state.ball.vz = lift ? SHOT_LIFT * (0.5 + power * 0.5) : 0;
    state.ball.carrier = null;
    state.possession = null;
    state.charge = 0;
    state.charging = false;
  }

  function passBall(player, aimX, aimY, through = false) {
    let best = null;
    let bestScore = -Infinity;
    const aimAngle = Math.atan2(aimY - player.y, aimX - player.x);
    for (const mate of state.players) {
      if (mate.team !== player.team || mate === player) continue;
      const angle = Math.atan2(mate.y - player.y, mate.x - player.x);
      let diff = Math.abs(angle - aimAngle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      const dist = distance(mate, player);
      if (dist < 30 || dist > 520) continue;
      const score = Math.cos(diff) * 2 - dist / 600;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return false;
    setAction(player, through ? 'through' : 'pass', through ? 0.46 : 0.38, through ? 0.8 : 0.5, aimAngle);
    state.lastTouch = player.team;
    state.stats[player.team].passesAtt += 1;
    state.pendingPass = { team: player.team, from: player, target: best };
    state.pendingShot = null;
    if (player.team === TEAM_AZURE) {
      if (state.passTrail.length === 0) state.passTrail.push({ x: player.x, y: player.y, age: 0 });
    }
    // A through ball is played into the space ahead of the runner, not to feet.
    const lead = through ? 0.85 : 0.25;
    const leadX = best.x + best.vx * lead + (through ? (player.team === TEAM_AZURE ? 90 : -90) : 0);
    const leadY = best.y + best.vy * lead;
    const angle = Math.atan2(leadY - player.y, leadX - player.x);
    const passSpeed = through ? PASS_SPEED * 1.22 : PASS_SPEED;
    state.ball.vx = Math.cos(angle) * passSpeed;
    state.ball.vy = Math.sin(angle) * passSpeed;
    state.ball.vz = 0;
    state.ball.carrier = null;
    state.possession = null;
    return true;
  }

  function nearestTeammateToBall(team) {
    let best = null;
    let bestDist = Infinity;
    for (const player of state.players) {
      if (player.team !== team) continue;
      const d = distance(player, state.ball);
      if (d < bestDist) {
        bestDist = d;
        best = player;
      }
    }
    return best;
  }

  function movePlayer(player, dirX, dirY, dt, sprint) {
    const hasBall = state.ball.carrier === player;
    let speed = hasBall ? DRIBBLE_SPEED : PLAYER_SPEED;
    if (player.recoverTimer > 0) speed *= 0.42;
    if (sprint && player.stamina > 12 && (dirX !== 0 || dirY !== 0)) {
      speed = SPRINT_SPEED;
      const drain = player.team === TEAM_AZURE && state.tactic === 'press' ? 1.25 : player.team === TEAM_AZURE && state.tactic === 'counter' ? 0.8 : 1;
      player.stamina = Math.max(0, player.stamina - SPRINT_DRAIN * drain * dt);
    } else {
      player.stamina = Math.min(100, player.stamina + SPRINT_REGEN * dt);
    }
    player.vx = dirX * speed;
    player.vy = dirY * speed;
    player.x = clamp(player.x + player.vx * dt, PITCH.x + 14, PITCH.x + PITCH.width - 14);
    player.y = clamp(player.y + player.vy * dt, PITCH.y + 14, PITCH.y + PITCH.height - 14);
  }

  function keeperThink(player, dt) {
    const ownGoalX = goalCentreX(player.team);
    const mouth = goalmouthY();
    const targetX = ownGoalX + (player.team === TEAM_AZURE ? 22 : -22);
    const ballComing = state.ball.carrier === null && Math.abs(state.ball.vx) > 240
      && ((player.team === TEAM_AZURE && state.ball.vx < 0) || (player.team === TEAM_EMBER && state.ball.vx > 0));
    let targetY = clamp(state.ball.y, mouth.top + 12, mouth.bottom - 12);
    if (!ballComing) targetY = mouth.centre + (state.ball.y - mouth.centre) * 0.35;
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    const speed = ballComing ? SPRINT_SPEED : PLAYER_SPEED * 0.85;
    const step = Math.min(dist, speed * dt);
    player.x += (dx / dist) * step;
    player.y += (dy / dist) * step;
    if (state.ball.carrier === null && state.ball.z < 26 && distance(player, state.ball) < PLAYER_RADIUS + BALL_RADIUS + 6) {
      const speed = Math.hypot(state.ball.vx, state.ball.vy);
      if (speed < 380) {
        state.ball.carrier = player;
        state.ball.vx = 0;
        state.ball.vy = 0;
        state.ball.vz = 0;
        state.possession = player.team;
        setAction(player, 'keeperCatch', 0.45, 0.5, Math.atan2(state.ball.y - player.y, state.ball.x - player.x));
        onTrap(player);
      } else {
        if (state.pendingShot && state.pendingShot.team !== player.team) {
          markOnTarget();
          state.stats[player.team].saves += 1;
          say(`${player.name} parries it away. What a save.`);
          state.pendingShot = null;
        }
        setAction(player, 'keeperDive', 0.62, 1, Math.atan2(state.ball.y - player.y, state.ball.x - player.x));
        state.lastTouch = player.team;
        state.ball.surgeShot = false;
        state.ball.curve = 0;
        // Parried high and wide, or the loose-ball trap catches it again at the keeper feet.
        state.ball.vx = -state.ball.vx * 0.7;
        state.ball.vy = (state.ball.y - player.y) * 8 + random.range(-80, 80);
        state.ball.vz = 200;
        onEvent('bounce');
      }
    }
  }

  function outfieldThink(player, dt) {
    const ball = state.ball;
    const carrier = ball.carrier;
    const goalX = attackGoalX(player.team);
    const mouth = goalmouthY();
    let tx = player.homeX;
    let ty = player.homeY;
    let sprint = false;
    if (carrier && carrier.team === player.team) {
      if (carrier === player) {
        let angle = Math.atan2(mouth.centre - player.y, goalX - player.x);
        let nearest = null;
        let nearestDist = Infinity;
        for (const other of state.players) {
          if (other.team === player.team) continue;
          const d = distance(other, player);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = other;
          }
        }
        if (nearest && nearestDist < 90) {
          const away = Math.atan2(player.y - nearest.y, player.x - nearest.x);
          angle += Math.sin(away - angle) * 0.5;
        }
        player.passTimer -= dt;
        const distGoal = Math.abs(goalX - player.x);
        if (nearest && nearestDist < 78 && player.passTimer <= 0 && distGoal > AI_SHOOT_RANGE) {
          const aimY = mouth.centre + (player.y < mouth.centre ? 95 : -95);
          if (passBall(player, goalX, aimY)) {
            onEvent('kick', 0.3);
            player.passTimer = random.range(2.2, 3.4);
            return;
          }
          player.passTimer = 0.8;
        }
        const inFront = Math.abs(player.y - mouth.centre) < GOAL.mouth * 0.75;
        player.shootTimer -= dt;
        if (distGoal < AI_SHOOT_RANGE && inFront && player.shootTimer <= 0) {
          const aimY = mouth.centre + random.range(-GOAL.mouth * 0.32, GOAL.mouth * 0.32);
          const shotAngle = Math.atan2(aimY - player.y, goalX - player.x);
          shootBall(player, shotAngle, random.range(0.55, 1), true);
          onEvent('kick', 0.8);
          player.shootTimer = random.range(1.2, 2.2);
          return;
        }
        const step = DRIBBLE_SPEED * dt;
        player.x = clamp(player.x + Math.cos(angle) * step, PITCH.x + 14, PITCH.x + PITCH.width - 14);
        player.y = clamp(player.y + Math.sin(angle) * step, PITCH.y + 14, PITCH.y + PITCH.height - 14);
        return;
      }
      const ahead = player.team === TEAM_AZURE ? 1 : -1;
      const supportAhead = player.role === 'defender' ? 45 : player.team === TEAM_AZURE && state.tactic === 'press' ? 195 : player.team === TEAM_AZURE && state.tactic === 'counter' ? 95 : 150;
      tx = clamp(carrier.x + ahead * supportAhead, PITCH.x + 60, PITCH.x + PITCH.width - 60);
      ty = clamp(carrier.y + (player.homeY - (PITCH.y + PITCH.height / 2)) * 0.9, PITCH.y + 50, PITCH.y + PITCH.height - 50);
    } else if (carrier) {
      const pressers = state.players
        .filter((p) => p.team === player.team && p.role !== 'keeper')
        .sort((a, b) => distance(a, carrier) - distance(b, carrier))
        .slice(0, player.team === TEAM_AZURE && state.tactic === 'press' ? 3 : player.team === TEAM_AZURE && state.tactic === 'counter' ? 1 : 2);
      if (pressers.includes(player)) {
        const carrierDist = distance(player, carrier);
        if (carrierDist > 52 && carrierDist < 108 && player.slideCooldown <= 0 && random.next() < dt * 0.32) {
          startSlide(player, carrier.x - player.x, carrier.y - player.y);
          return;
        }
        tx = carrier.x;
        ty = carrier.y;
        sprint = distance(player, carrier) > 160;
      } else {
        const goalSide = player.team === TEAM_AZURE ? -1 : 1;
        tx = clamp(carrier.x + goalSide * 110, PITCH.x + 60, PITCH.x + PITCH.width - 60);
        ty = clamp(player.homeY * 0.6 + carrier.y * 0.4, PITCH.y + 40, PITCH.y + PITCH.height - 40);
      }
    } else {
      const chaser = nearestTeammateToBall(player.team);
      if (chaser === player) {
        tx = ball.x + ball.vx * 0.2;
        ty = ball.y + ball.vy * 0.2;
        sprint = true;
      }
    }
    const dx = tx - player.x;
    const dy = ty - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) return;
    const tacticSpeed = player.team === TEAM_AZURE && state.tactic === 'press' ? 1.1 : player.team === TEAM_AZURE && state.tactic === 'counter' ? 0.95 : 1;
    const speed = (sprint ? SPRINT_SPEED : PLAYER_SPEED * 0.82) * tacticSpeed * (player.recoverTimer > 0 ? 0.42 : 1);
    const step = Math.min(dist, speed * dt);
    player.x = clamp(player.x + (dx / dist) * step, PITCH.x + 14, PITCH.x + PITCH.width - 14);
    player.y = clamp(player.y + (dy / dist) * step, PITCH.y + 14, PITCH.y + PITCH.height - 14);
  }

  function tryTackle(player, dt, reach = PLAYER_RADIUS * 2 + 4) {
    player.tackleTimer = Math.max(0, player.tackleTimer - dt);
    const carrier = state.ball.carrier;
    if (!carrier || carrier.team === player.team || player.tackleTimer > 0 || carrier.protectTimer > 0) return;
    if (distance(player, carrier) < reach) {
      player.tackleTimer = TACKLE_COOLDOWN;
      state.stats[player.team].tackles += 1;
      setAction(player, 'tackle', 0.44, 0.8, Math.atan2(carrier.y - player.y, carrier.x - player.x));
      const angle = Math.atan2(player.y - carrier.y, player.x - carrier.x) + random.range(-0.4, 0.4);
      state.ball.vx = Math.cos(angle) * 380;
      state.ball.vy = Math.sin(angle) * 380;
      state.ball.vz = 0;
      state.ball.carrier = null;
      state.lastTouch = player.team;
      state.ball.noTrap = carrier;
      state.ball.noTrapTimer = 0.45;
      state.possession = null;
      state.pendingPass = null;
      state.pendingShot = null;
      if (player.team === TEAM_AZURE) gainSurge(1, `${player.name} wins it back. Surge rises.`);
      else loseAzurePossession(`${player.name} stops the Azure City attack. Surge fades.`);
      onEvent('tackle');
    }
  }

  function awardFoul(player, carrier) {
    player.cards += 1;
    state.stats[player.team].fouls += 1;
    state.stats[player.team].cards += 1;
    say(`Yellow card for ${player.name}. Free kick to ${carrier.team === TEAM_AZURE ? 'Azure City' : 'Ember United'}.`);
    awardRestart('freeKick', carrier.team,
      clamp(carrier.x, PITCH.x + 45, PITCH.x + PITCH.width - 45),
      clamp(carrier.y, PITCH.y + 35, PITCH.y + PITCH.height - 35));
  }

  function startSlide(player, dirX, dirY) {
    const length = Math.hypot(dirX, dirY);
    if (length < 0.01 || player.slideCooldown > 0 || player.slideTimer > 0 || player.stamina < 14) return false;
    player.slideDirX = dirX / length;
    player.slideDirY = dirY / length;
    player.slideTimer = 0.62;
    player.slideCooldown = player.team === TEAM_AZURE ? 2.4 : 3.6;
    player.slideHit = false;
    player.stamina = Math.max(0, player.stamina - 16);
    state.stats[player.team].slides += 1;
    setAction(player, 'slide', 0.62, 1, Math.atan2(player.slideDirY, player.slideDirX));
    onEvent('tackle');
    return true;
  }

  function updateActions(dt) {
    for (const player of state.players) {
      player.slideCooldown = Math.max(0, player.slideCooldown - dt);
      player.recoverTimer = Math.max(0, player.recoverTimer - dt);
      if (player.actionDuration > 0 && player.action !== 'charge') {
        player.actionTime += dt;
        if (player.actionTime >= player.actionDuration) {
          player.action = 'idle';
          player.actionTime = 0;
          player.actionDuration = 0;
        }
      }
      if (player.slideTimer <= 0) continue;
      const progress = 1 - player.slideTimer / 0.62;
      const speed = 470 - progress * 330;
      player.vx = player.slideDirX * speed;
      player.vy = player.slideDirY * speed;
      player.x = clamp(player.x + player.vx * dt, PITCH.x + 14, PITCH.x + PITCH.width - 14);
      player.y = clamp(player.y + player.vy * dt, PITCH.y + 14, PITCH.y + PITCH.height - 14);
      const carrier = state.ball.carrier;
      if (!player.slideHit && carrier && carrier.team !== player.team && carrier.protectTimer > 0 && distance(player, carrier) < 40) {
        player.slideHit = true;
        awardFoul(player, carrier);
      }
      if (!player.slideHit && carrier && carrier.team !== player.team && carrier.protectTimer <= 0
        && distance(player, carrier) < 48) {
        player.slideHit = true;
        state.stats[player.team].tackles += 1;
        state.ball.vx = player.slideDirX * 430 - player.slideDirY * 90;
        state.ball.vy = player.slideDirY * 430 + player.slideDirX * 90;
        state.ball.vz = 0;
        state.ball.carrier = null;
        state.ball.noTrap = carrier;
        state.ball.noTrapTimer = 0.5;
        state.possession = null;
        state.pendingPass = null;
        state.pendingShot = null;
        state.lastTouch = player.team;
        if (player.team === TEAM_AZURE) gainSurge(1, `${player.name} slides in and wins it cleanly.`);
        else loseAzurePossession(`${player.name} slides in and stops Azure City.`);
        onEvent('tackle');
      }
      player.slideTimer = Math.max(0, player.slideTimer - dt);
      if (player.slideTimer === 0) player.recoverTimer = Math.max(player.recoverTimer, 0.45);
    }
  }

  function awardRestart(kind, team, x, y) {
    const taker = kind === 'goalKick'
      ? state.players.find((p) => p.team === team && p.role === 'keeper')
      : state.players
        .filter((p) => p.team === team && p.role !== 'keeper')
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!taker) return;
    taker.x = x;
    taker.y = y;
    taker.vx = 0;
    taker.vy = 0;
    taker.protectTimer = 1;
    state.ball.x = x;
    state.ball.y = y;
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.carrier = taker;
    state.ball.noTrap = null;
    state.ball.noTrapTimer = 0;
    state.ball.curve = 0;
    state.ball.surgeShot = false;
    state.possession = team;
    state.lastTouch = team;
    state.pendingPass = null;
    state.pendingShot = null;
    state.restart = { kind, team, at: state.clock };
    if (kind === 'corner') state.stats[team].corners += 1;
    if (kind === 'throwIn') state.stats[team].throws += 1;
    if (team === TEAM_AZURE) state.activeIndex = state.players.indexOf(taker);
    const label = kind === 'corner' ? 'Corner' : kind === 'throwIn' ? 'Throw-in' : kind === 'freeKick' ? 'Free kick' : 'Goal kick';
    if (kind !== 'freeKick') say(`${label} to ${team === TEAM_AZURE ? 'Azure City' : 'Ember United'}.`);
    onEvent('whistle', 1);
  }

  function stepBall(dt) {
    const ball = state.ball;
    ball.noTrapTimer = Math.max(0, ball.noTrapTimer - dt);
    if (ball.carrier) {
      ball.x = ball.carrier.x;
      ball.y = ball.carrier.y;
      ball.z = 0;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      return;
    }
    const damp = Math.exp(-BALL_FRICTION * dt);
    ball.vx *= damp;
    ball.vy *= damp;
    if (Math.abs(ball.vx) < 4) ball.vx = 0;
    if (Math.abs(ball.vy) < 4) ball.vy = 0;
    if (ball.curve) {
      const speed = Math.hypot(ball.vx, ball.vy) || 1;
      ball.vx += (-ball.vy / speed) * ball.curve * dt;
      ball.vy += (ball.vx / speed) * ball.curve * dt;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0 || ball.vz !== 0) {
      ball.vz -= BALL_GRAVITY * dt;
      ball.z += ball.vz * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
        onEvent('bounce');
      }
    }
    const mouth = goalmouthY();
    const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;
    for (const postX of [PITCH.x, PITCH.x + PITCH.width]) {
      for (const postY of [mouth.top, mouth.bottom]) {
        const dx = ball.x - postX;
        const dy = ball.y - postY;
        const d = Math.hypot(dx, dy);
        const min = BALL_RADIUS + GOAL.post;
        if (d > 0 && d < min) {
          const nx = dx / d;
          const ny = dy / d;
          const dot = ball.vx * nx + ball.vy * ny;
          if (dot < 0) {
            ball.vx -= 2 * dot * nx;
            ball.vy -= 2 * dot * ny;
            ball.vx *= 0.85;
            ball.vy *= 0.85;
            markOnTarget();
            say('Off the post. The whole ground gasps.');
            onEvent('post');
          }
          ball.x = postX + nx * min;
          ball.y = postY + ny * min;
        }
      }
    }
    if (ball.x < PITCH.x - 4 && inMouth) return 'ember';
    if (ball.x > PITCH.x + PITCH.width + 4 && inMouth) return 'azure';
    if (ball.y < PITCH.y - BALL_RADIUS || ball.y > PITCH.y + PITCH.height + BALL_RADIUS) {
      const team = state.lastTouch === TEAM_AZURE ? TEAM_EMBER : TEAM_AZURE;
      const edgeY = ball.y < PITCH.y ? PITCH.y + 24 : PITCH.y + PITCH.height - 24;
      awardRestart('throwIn', team, clamp(ball.x, PITCH.x + 45, PITCH.x + PITCH.width - 45), edgeY);
      return null;
    }
    if ((ball.x < PITCH.x - BALL_RADIUS || ball.x > PITCH.x + PITCH.width + BALL_RADIUS) && !inMouth) {
      const leftGoal = ball.x < PITCH.x;
      const defending = leftGoal ? TEAM_AZURE : TEAM_EMBER;
      const attacking = leftGoal ? TEAM_EMBER : TEAM_AZURE;
      const cornerY = ball.y < mouth.centre ? PITCH.y + 28 : PITCH.y + PITCH.height - 28;
      if (state.lastTouch === defending) {
        awardRestart('corner', attacking, leftGoal ? PITCH.x + 30 : PITCH.x + PITCH.width - 30, cornerY);
      } else {
        awardRestart('goalKick', defending, leftGoal ? PITCH.x + 72 : PITCH.x + PITCH.width - 72, mouth.centre);
      }
      return null;
    }
    if (ball.z < 26 && Math.hypot(ball.vx, ball.vy) < 540) {
      for (const player of state.players) {
        if (player === ball.noTrap && ball.noTrapTimer > 0) continue;
        const passTarget = state.pendingPass && state.pendingPass.target === player;
        if (!passTarget && Math.hypot(ball.vx, ball.vy) >= 300) continue;
        if (distance(player, ball) < PLAYER_RADIUS + BALL_RADIUS + 2) {
          ball.carrier = player;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
          state.possession = player.team;
          onTrap(player);
          break;
        }
      }
    }
    return null;
  }

  function onGoal(team) {
    markOnTarget();
    state.lastScorer = state.pendingShot && state.pendingShot.team === team ? state.pendingShot.shooter.name : null;
    state.pendingShot = null;
    state.pendingPass = null;
    state.score[team] += 1;
    say(state.lastScorer ? `${state.lastScorer} scores. The floodlights flare.` : 'Goal under the floodlights.');
    state.lastGoal = team;
    state.crowd = 1;
    state.banner = 'GOAL!';
    state.goalTimer = GOAL_PAUSE;
    state.screen = SCREEN_GOAL;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    onEvent('goal', team);
  }

  function fullTime() {
    say(state.score.azure === state.score.ember ? 'Full time. Dead level under the lights.' : `Full time. ${state.score.azure > state.score.ember ? 'Azure City' : 'Ember United'} take the night final.`);
    state.screen = SCREEN_FULLTIME;
    state.banner = '';
    state.clock = 0;
    onEvent('fulltime');
  }

  function step(dt, input, actions) {
    state.crowd = Math.max(0, state.crowd - dt * 0.25);
    if (actions.has('help')) state.help = !state.help;
    for (const [action, tactic, text] of [
      ['tactic1', 'press', 'Azure City switch to Press. Three hunt the ball.'],
      ['tactic2', 'balanced', 'Azure City settle into Balanced shape.'],
      ['tactic3', 'counter', 'Azure City drop into Counter. Sprint legs stay fresher.'],
    ]) {
      if (actions.has(action) && state.tactic !== tactic) {
        state.tactic = tactic;
        say(text);
        onEvent('click');
      }
    }
    if (state.screen === SCREEN_TITLE) {
      if (actions.has('confirm')) {
        resetMatch();
        state.screen = SCREEN_PLAY;
        onEvent('whistle', 1);
        onEvent('click');
      }
      return 0;
    }
    if (state.screen === SCREEN_FULLTIME) {
      if (actions.has('restart') || actions.has('confirm')) {
        resetMatch();
        state.screen = SCREEN_PLAY;
        onEvent('whistle', 1);
        onEvent('click');
      }
      return 0;
    }
    if (state.screen === SCREEN_GOAL) {
      state.goalTimer -= dt;
      if (state.goalTimer <= 0) kickoffAfterGoal(state.lastGoal);
      return 0;
    }
    if (actions.has('pause')) {
      state.screen = state.screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      onEvent('click');
      return 0;
    }
    if (state.screen === SCREEN_PAUSED) {
      if (actions.has('restart')) {
        resetMatch();
        state.screen = SCREEN_PLAY;
        onEvent('click');
      }
      return 0;
    }
    if (actions.has('restart')) {
      resetMatch();
      onEvent('click');
      return 0;
    }

    state.clock = Math.max(0, state.clock - dt);
    if (state.ball.carrier) state.stats[state.ball.carrier.team].possession += dt;
    for (const player of state.players) player.protectTimer = Math.max(0, player.protectTimer - dt);
    for (const point of state.passTrail) point.age += dt;
    state.passTrail = state.passTrail.filter((point) => point.age < 5);
    const active = state.players[state.activeIndex];
    const move = input.moveVector();
    const sprint = input.sprinting();
    if (active && state.ball.carrier !== active) {
      if (state.ball.carrier && state.ball.carrier.team === TEAM_EMBER) {
        const nearest = nearestTeammateToBall(TEAM_AZURE);
        if (nearest) state.activeIndex = state.players.indexOf(nearest);
      }
    }
    updateActions(dt);
    const driver = state.players[state.activeIndex];
    if (driver && driver.slideTimer <= 0) movePlayer(driver, move.x, move.y, dt, sprint && move.x !== 0 || sprint && move.y !== 0);

    if (driver && state.ball.carrier === driver) {
      if (input.shootHeld()) {
        driver.action = 'charge';
        driver.actionPower = state.charge;
        state.charging = true;
        state.charge = Math.min(1, state.charge + dt / 0.8);
      } else if (state.charging) {
        const aimX = input.mouse.x;
        const aimY = input.mouse.y;
        const angle = Math.atan2(aimY - driver.y, aimX - driver.x);
        shootBall(driver, angle, 0.25 + state.charge * 0.75, true);
        onEvent('kick', state.charge);
      }
    } else {
      state.charging = false;
      state.charge = 0;
    }
    if (actions.has('pass') && driver && state.ball.carrier === driver) {
      if (passBall(driver, input.mouse.x, input.mouse.y)) onEvent('kick', 0.3);
    }
    if (actions.has('tackle') && driver && state.ball.carrier !== driver) {
      const carrier = state.ball.carrier;
      if (carrier && carrier.team !== driver.team) {
        setAction(driver, 'tackle', 0.44, 0.8, Math.atan2(carrier.y - driver.y, carrier.x - driver.x));
        tryTackle(driver, 0, 62);
        driver.recoverTimer = Math.max(driver.recoverTimer, 0.22);
      }
    }
    if (actions.has('slide') && driver && state.ball.carrier !== driver) {
      const carrier = state.ball.carrier;
      const dirX = move.x || (carrier ? carrier.x - driver.x : state.ball.x - driver.x);
      const dirY = move.y || (carrier ? carrier.y - driver.y : state.ball.y - driver.y);
      startSlide(driver, dirX, dirY);
    }
    if (actions.has('through') && driver && state.ball.carrier === driver) {
      if (passBall(driver, input.mouse.x, input.mouse.y, true)) {
        say(`${driver.name} slides a through ball into space.`);
        onEvent('kick', 0.35);
      }
    }

    for (const player of state.players) {
      if (player === driver || player.slideTimer > 0) continue;
      if (player.role === 'keeper') keeperThink(player, dt);
      else outfieldThink(player, dt);
      tryTackle(player, dt);
    }
    if (driver && driver.role === 'keeper') keeperThink(driver, dt);
    if (driver) tryTackle(driver, dt);

    const scorer = stepBall(dt);
    if (scorer) {
      onGoal(scorer);
      return EVENT_GOAL;
    }
    if (state.clock <= 0) {
      if (state.score.azure === state.score.ember && !state.goldenGoal) {
        state.goldenGoal = true;
        state.clock = 30;
        state.crowd = Math.max(state.crowd, 0.8);
        say('Level at full time. Golden goal decides the night final.');
        onEvent('whistle', 2);
        return 0;
      }
      fullTime();
      return EVENT_FULLTIME;
    }
    return 0;
  }

  resetPositions(TEAM_AZURE);

  return {
    state,
    resetMatch,
    resetPositions,
    step,
    onGoal,
    fullTime,
    shootBall,
    passBall,
    kickoffAfterGoal,
    awardRestart,
    startSlide,
    awardFoul,
    tryTackle,
    setEventHandler(handler) {
      onEvent = handler;
    },
  };
}
