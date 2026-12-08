// Everything on screen: the night stadium, the pitch, the players, the scoreboard and the
// overlays. All art is drawn with canvas paths, no images and no fonts beyond system fonts.
import { GOAL, PITCH, PLAYER_RADIUS, BALL_RADIUS, TEAM_COLOR, TEAM_LABEL, TEAM_NAME, VIEW } from './config.js';
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const STARS = [];
const CROWD = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({ x: (i * 137.5) % 1280, y: (i * 41.3) % 62, r: 0.6 + ((i * 7) % 10) / 12 });
}
for (let i = 0; i < 520; i += 1) {
  CROWD.push({
    x: (i * 53.7) % 1280,
    y: 0,
    shade: (i * 29) % 5,
    lift: ((i * 13) % 10) / 10,
  });
}

const CROWD_COLORS = ['#f8fafc', '#fbbf24', '#f87171', '#60a5fa', '#a78bfa', '#34d399'];
const STAND_TOP = 64;
const STAND_HEIGHT = 44;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function drawSky() {
    const sky = ctx.createLinearGradient(0, 0, 0, 130);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(1, '#0f2040');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, 132);
    ctx.fillStyle = '#e2e8f0';
    for (const star of STARS) {
      ctx.globalAlpha = 0.45 + star.r * 0.4;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStands(crowd) {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, STAND_TOP, VIEW.width, STAND_HEIGHT);
    ctx.fillStyle = '#111c33';
    ctx.fillRect(0, STAND_TOP + STAND_HEIGHT - 8, VIEW.width, 8);
    const bounce = crowd * 5;
    for (let i = 0; i < CROWD.length; i += 1) {
      const dot = CROWD[i];
      const y = STAND_TOP + 8 + (dot.x % 26) + (dot.lift * bounce);
      ctx.fillStyle = CROWD_COLORS[dot.shade];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(dot.x, y, 3, 3);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, STAND_TOP + STAND_HEIGHT, VIEW.width, 6);
  }

  function floodlight(x, y, lean) {
    const beam = ctx.createLinearGradient(x, y, x + lean * 260, PITCH.y + 200);
    beam.addColorStop(0, 'rgba(255, 255, 220, 0.20)');
    beam.addColorStop(1, 'rgba(255, 255, 220, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + lean * 300, PITCH.y + 260);
    ctx.lineTo(x + lean * 130, PITCH.y + 260);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 4, y - 6, 8, 26);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(x, y - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y - 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPitch() {
    // Mowing stripes across a dark green pitch.
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#14532d' : '#166534';
      ctx.fillRect(PITCH.x + (i * PITCH.width) / 10, PITCH.y, PITCH.width / 10, PITCH.height);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
    ctx.stroke();
    const centreY = PITCH.y + PITCH.height / 2;
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.width / 2, centreY, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.width / 2, centreY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six yard boxes, both ends.
    for (const side of [0, 1]) {
      const x = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x, x + dir * 150), centreY - 130, 150, 260);
      ctx.strokeRect(Math.min(x, x + dir * 60), centreY - 78, 60, 156);
      ctx.beginPath();
      ctx.arc(x + dir * 105, centreY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + dir * 105, centreY, 58, side === 0 ? -0.95 : Math.PI - 0.95, side === 0 ? 0.95 : Math.PI + 0.95);
      ctx.stroke();
    }
    // Corner arcs.
    for (const cx of [PITCH.x, PITCH.x + PITCH.width]) {
      for (const cy of [PITCH.y, PITCH.y + PITCH.height]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawGoal(x, mouthTop, mouthBottom) {
    const centreY = (mouthTop + mouthBottom) / 2;
    const dir = x < VIEW.width / 2 ? -1 : 1;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
    ctx.fillRect(Math.min(x, x + dir * GOAL.depth), mouthTop, GOAL.depth, mouthBottom - mouthTop);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      const y = mouthTop + ((mouthBottom - mouthTop) * i) / 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * GOAL.depth, y);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i += 1) {
      const gx = x + (dir * GOAL.depth * i) / 3;
      ctx.beginPath();
      ctx.moveTo(gx, mouthTop);
      ctx.lineTo(gx, mouthBottom);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, mouthTop);
    ctx.lineTo(x + dir * GOAL.depth, mouthTop);
    ctx.lineTo(x + dir * GOAL.depth, mouthBottom);
    ctx.lineTo(x, mouthBottom);
    ctx.stroke();
    // Posts glow white under the lights.
    for (const py of [mouthTop, mouthBottom]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, py, GOAL.post + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, centreY, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(player, isActive, isCarrier) {
    const color = TEAM_COLOR[player.team];
    // Soft shadow on the grass.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isActive) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 16);
      ctx.lineTo(player.x - 6, player.y - PLAYER_RADIUS - 7);
      ctx.lineTo(player.x + 6, player.y - PLAYER_RADIUS - 7);
      ctx.closePath();
      ctx.fill();
    }
    // Kit: bright body, white trim, dark shorts, number on the chest.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = player.team === 'azure' ? '#ffffff' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS - 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + 0.5);
    if (player.role === 'keeper') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isCarrier) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isActive && player.stamina < 99) {
      const barW = 34;
      const barY = player.y + PLAYER_RADIUS + 9;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.7)';
      roundRect(ctx, player.x - barW / 2, barY, barW, 5, 2);
      ctx.fill();
      ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#f87171';
      roundRect(ctx, player.x - barW / 2, barY, barW * (player.stamina / 100), 5, 2);
      ctx.fill();
    }
  }

  function drawBall(ball) {
    const groundY = ball.y;
    // A carried ball sits just ahead of the dribbler's feet so it stays visible.
    const offX = ball.carrier ? 12 : 0;
    const offY = ball.carrier ? 10 : 0;
    const drawY = ball.y - ball.z + offY;
    const drawX = ball.x + offX;
    // Shadow stays on the grass and shrinks as the ball rises.
    const shrink = clamp(1 - ball.z / 260, 0.45, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(ball.x + offX, groundY + 4 + offY, BALL_RADIUS * shrink + 2, 3.5 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(drawX, drawY, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(drawX - 1.5, drawY - 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(drawX + 3, drawY + 2.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAimArrow(player, mouse, charge, charging) {
    if (!player) return;
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    const length = 34 + charge * 46;
    const x2 = player.x + Math.cos(angle) * length;
    const y2 = player.y + Math.sin(angle) * length;
    ctx.strokeStyle = charging ? '#facc15' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = charging ? 4 : 3;
    ctx.beginPath();
    ctx.moveTo(player.x + Math.cos(angle) * (PLAYER_RADIUS + 6), player.y + Math.sin(angle) * (PLAYER_RADIUS + 6));
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = charging ? '#facc15' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x2 + Math.cos(angle) * 9, y2 + Math.sin(angle) * 9);
    ctx.lineTo(x2 + Math.cos(angle + 2.6) * 7, y2 + Math.sin(angle + 2.6) * 7);
    ctx.lineTo(x2 + Math.cos(angle - 2.6) * 7, y2 + Math.sin(angle - 2.6) * 7);
    ctx.closePath();
    ctx.fill();
    if (charging) {
      const barW = 64;
      const barX = player.x - barW / 2;
      const barY = player.y - PLAYER_RADIUS - 30;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
      roundRect(ctx, barX - 2, barY - 2, barW + 4, 10, 4);
      ctx.fill();
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, '#4ade80');
      grad.addColorStop(0.6, '#facc15');
      grad.addColorStop(1, '#ef4444');
      ctx.fillStyle = grad;
      roundRect(ctx, barX, barY, barW * charge, 6, 3);
      ctx.fill();
    }
  }

  function drawScoreboard(state) {
    const w = 470;
    const h = 46;
    const x = (VIEW.width - w) / 2;
    const y = 10;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.fillText('AZU', x + 52, y + h / 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${state.score.azure} - ${state.score.ember}`, x + 150, y + h / 2 + 1);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillText('EMB', x + 248, y + h / 2 + 1);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 300, y + 10);
    ctx.lineTo(x + 300, y + h - 10);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(formatClock(state.clock), x + 385, y + h / 2 + 1);
  }

  function drawHint(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = '14px system-ui, sans-serif';
    const text = state.screen === SCREEN_PLAY
      ? 'WASD move   Mouse aim   Hold Click / Space to shoot   X pass   Shift sprint   P pause   H help'
      : 'Press Enter or click to kick off';
    ctx.fillText(text, VIEW.width / 2, VIEW.height - 14);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 16);
    ctx.stroke();
  }

  function drawTitle(state) {
    panel(340, 190, 600, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('NIGHT LEAGUE  •  UNDER THE FLOODLIGHTS', 640, 232);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('AZURE vs EMBER', 640, 300);
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('AZURE', 520, 352);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('vs', 640, 352);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillText('EMBER', 760, 352);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Five a side. Two minutes. One floodlit pitch.', 640, 398);
    ctx.fillText('First to the final whistle takes the night.', 640, 424);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('Press ENTER or CLICK to kick off', 640, 478);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('H for help   •   M to mute', 640, 504);
  }

  function drawGoalBanner(state) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.fillRect(0, 250, VIEW.width, 150);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText('GOAL!', 640, 320);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    const scorer = state.lastGoal === 'azure' ? TEAM_NAME.azure : TEAM_NAME.ember;
    ctx.fillText(`${scorer} scores  •  ${TEAM_LABEL.azure} ${state.score.azure} - ${state.score.ember} ${TEAM_LABEL.ember}`, 640, 368);
  }

  function drawFulltime(state) {
    const azu = state.score.azure;
    const emb = state.score.ember;
    const result = azu > emb ? 'AZURE WINS THE NIGHT' : azu < emb ? 'EMBER WINS THE NIGHT' : 'DEAD LEVEL UNDER THE LIGHTS';
    const color = azu > emb ? TEAM_COLOR.azure : azu < emb ? TEAM_COLOR.ember : '#facc15';
    panel(330, 170, 620, 360);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FULL TIME', 640, 212);
    ctx.fillStyle = color;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(result, 640, 268);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText(`${TEAM_LABEL.azure} ${azu}  -  ${emb} ${TEAM_LABEL.ember}`, 640, 344);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '17px system-ui, sans-serif';
    const goalWord = (n) => (n === 1 ? 'goal' : 'goals');
    ctx.fillText(`Azure  ${azu} ${goalWord(azu)}  •  Ember  ${emb} ${goalWord(emb)}`, 640, 392);
    ctx.fillText('Two minutes of floodlit football, done.', 640, 420);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('Press R or ENTER to play again', 640, 478);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(440, 280, 400, 160);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('P to resume   •   R to restart', 640, 378);
  }

  function drawHelp() {
    panel(360, 150, 560, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', 640, 196);
    ctx.fillStyle = '#ffffff';
    ctx.font = '17px system-ui, sans-serif';
    const lines = [
      'WASD or Arrow Keys  -  move your player',
      'Mouse  -  aim your shot and passes',
      'Hold Click or Space  -  charge a shot, release to shoot',
      'X or Right Click  -  pass to a teammate',
      'Shift  -  sprint (drains stamina, shown under you)',
      'Yellow ring  -  the player you control',
      'When defending, control switches to the Azure',
      'player nearest the ball automatically',
      'P pause   •   M mute   •   R restart   •   H help',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 240 + i * 32));
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('Press H to close', 640, 240 + lines.length * 32 + 8);
  }

  function draw(state, mouse, screen) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawSky();
    drawStands(state.crowd);
    floodlight(30, 30, 1);
    floodlight(VIEW.width - 30, 30, -1);
    drawPitch();
    const centreY = PITCH.y + PITCH.height / 2;
    drawGoal(PITCH.x, centreY - GOAL.mouth / 2, centreY + GOAL.mouth / 2);
    drawGoal(PITCH.x + PITCH.width, centreY - GOAL.mouth / 2, centreY + GOAL.mouth / 2);
    floodlight(30, 30, 1);
    floodlight(VIEW.width - 30, 30, -1);
    const active = state.players[state.activeIndex];
    for (const player of state.players) {
      drawPlayer(player, player === active && screen !== SCREEN_TITLE, state.ball.carrier === player);
    }
    drawBall(state.ball);
    if (screen === SCREEN_PLAY && active && state.ball.carrier === active) {
      drawAimArrow(active, mouse, state.charge, state.charging);
    }
    drawScoreboard(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    if (screen === SCREEN_GOAL) drawGoalBanner(state);
    if (screen === SCREEN_FULLTIME) drawFulltime(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (state.help) drawHelp();
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) drawHint(state);
    if (state.muted) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('MUTED (M)', VIEW.width - 14, 26);
    }
  }

  return { draw, setView: () => {} };
}
