import { SHOT_BASE, SHOT_EXTRA, SHOT_LIFT, BALL_GRAVITY, PITCH, TEAM_COLOR, TEAM_LABEL, TEAM_NAME, VIEW } from './config.js';
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const DISPLAY = '"Arial Narrow", "Liberation Sans Narrow", "Noto Sans Condensed", sans-serif';
const UI = 'Inter, "Noto Sans", system-ui, sans-serif';
const CREAM = '#F4D6B0';
const YELLOW = '#FACC15';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatClock(state) {
  if (state.goldenGoal) return '90:00';
  const elapsed = clamp((state.matchSeconds - state.clock) / state.matchSeconds, 0, 1) * 90 * 60;
  const total = Math.floor(elapsed);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function halfLabel(state) {
  if (state.screen === SCREEN_FULLTIME) return 'FULL TIME';
  if (state.goldenGoal) return 'GOLDEN GOAL';
  return (state.matchSeconds - state.clock) / state.matchSeconds < 0.5 ? '1ST HALF' : '2ND HALF';
}

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function pathPanel(x, y, w, h, cut = 14) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
  }

  function panel(x, y, w, h, accent = YELLOW) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    pathPanel(x, y, w, h);
    ctx.fillStyle = 'rgba(11, 19, 43, 0.94)';
    ctx.fill();
    ctx.restore();
    pathPanel(x, y, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x + 7, y + 7);
    ctx.lineTo(x + 7, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function label(text, x, y, size, color = '#FFFFFF', align = 'center', weight = 700, font = DISPLAY) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  function crest(team, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    if (team === 'azure') {
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.78, -size * 0.25);
      ctx.lineTo(size * 0.48, size);
      ctx.lineTo(-size * 0.48, size);
      ctx.lineTo(-size * 0.78, -size * 0.25);
      ctx.closePath();
      ctx.fillStyle = TEAM_COLOR.azure;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.78, -size * 0.25);
      ctx.lineTo(0, size * 0.35);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    } else {
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.72, size * 0.72);
      ctx.lineTo(0, size * 0.42);
      ctx.lineTo(-size * 0.72, size * 0.72);
      ctx.closePath();
      ctx.fillStyle = TEAM_COLOR.ember;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.45);
      ctx.lineTo(size * 0.34, size * 0.48);
      ctx.lineTo(0, size * 0.22);
      ctx.lineTo(-size * 0.34, size * 0.48);
      ctx.closePath();
      ctx.fillStyle = CREAM;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawScoreboard(state) {
    const x = 348;
    const y = 8;
    const w = 584;
    const h = 54;
    pathPanel(x, y, w, h, 16);
    ctx.fillStyle = 'rgba(11,19,43,0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.fillRect(x + 8, y + 7, 5, 34);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillRect(x + w - 13, y + 7, 5, 34);
    crest('azure', x + 43, y + 25, 17);
    crest('ember', x + 352, y + 25, 17);
    label(TEAM_LABEL.azure, x + 102, y + 26, 30, TEAM_COLOR.azure);
    label(`${state.score.azure} - ${state.score.ember}`, x + 205, y + 26, 34, '#FFFFFF');
    label(TEAM_LABEL.ember, x + 305, y + 26, 30, TEAM_COLOR.ember);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 398, y + 9);
    ctx.lineTo(x + 398, y + 42);
    ctx.stroke();
    label(formatClock(state), x + 486, y + 23, 34, state.goldenGoal ? '#EF4444' : YELLOW);
    label(halfLabel(state), x + 486, y + 43, 10, 'rgba(255,255,255,0.78)');
    const ballShare = clamp(0.5 + ((state.ball.x - 640) / PITCH.width) * 0.38
      + (state.possession === 'azure' ? 0.08 : state.possession === 'ember' ? -0.08 : 0), 0.08, 0.92);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillRect(x + 18, y + h - 6, w - 36, 4);
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.fillRect(x + 18, y + h - 6, (w - 36) * ballShare, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 18 + (w - 36) * ballShare - 1, y + h - 8, 2, 8);
  }

  function drawSideChips(state) {
    const stats = state.stats;
    const totalPossession = Math.max(1, stats.azure.possession + stats.ember.possession);
    const possession = stats.azure.possession + stats.ember.possession < 0.01
      ? 50 : Math.round((stats.azure.possession / totalPossession) * 100);
    for (const x of [90, 950]) {
      pathPanel(x, 8, 240, 54, 12);
      ctx.fillStyle = 'rgba(11,19,43,0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    label(`POS ${possession}%   SHOTS ${stats.azure.shots}-${stats.ember.shots}`, 210, 23, 16, '#FFFFFF');
    label('SURGE', 122, 46, 13, TEAM_COLOR.azure, 'left');
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(176 + i * 18, 46, 6, 0, Math.PI * 2);
      ctx.fillStyle = i < state.surge ? (state.surge === 5 ? YELLOW : TEAM_COLOR.azure) : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.stroke();
    }
    label(state.surge === 5 ? 'READY' : `+${state.surge * 6}%`, 292, 46, 14, state.surge === 5 ? YELLOW : CREAM);
    label(`${state.tactic.toUpperCase()} · 1-3-2-1 · 1/2/3`, 1070, 23, 15, '#FFFFFF');
    label(`CHAIN x${state.passChain}   BEST x${state.bestChain}`, 1070, 46, 15, CREAM);
  }

  function drawMatchLog(state, screen) {
    const log = (state.log || []).slice(0, 3).map((entry) => {
      const at = formatClock({ ...state, clock: entry.at, goldenGoal: false });
      return `${at}  ${entry.text}`;
    });
    if (screen === SCREEN_TITLE || log.length < 1) return;
    pathPanel(84, 548, 318, 30 + log.length * 16, 10);
    ctx.fillStyle = 'rgba(11,19,43,0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.stroke();
    label('MATCH LOG', 100, 562, 11.5, YELLOW, 'left');
    log.forEach((line, i) => {
      label(line.length > 47 ? `${line.slice(0, 47)}...` : line, 100, 580 + i * 16, 11.5,
        i === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.62)', 'left', 600, UI);
    });
  }

  function drawActiveTag(state, screen, project) {
    const active = state.players[state.activeIndex];
    if (screen !== SCREEN_PLAY || !active) return;
    const head = project(active.x, active.y, 2.0);
    const text = `${active.number} ${active.name.toUpperCase()}`;
    ctx.font = `800 15px ${DISPLAY}`;
    const w = ctx.measureText(text).width + 18;
    pathPanel(head.x - w / 2, head.y - 34, w, 22, 6);
    ctx.fillStyle = 'rgba(11,19,43,0.92)';
    ctx.fill();
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    label(text, head.x, head.y - 22, 15, '#FFFFFF');
    const feet = project(active.x, active.y, 0);
    ctx.fillStyle = 'rgba(11,19,43,0.85)';
    ctx.fillRect(feet.x - 26, feet.y + 8, 52, 6);
    ctx.fillStyle = active.stamina > 35 ? '#4ADE80' : '#EF4444';
    ctx.fillRect(feet.x - 25, feet.y + 9, 50 * clamp(active.stamina / 100, 0, 1), 4);
  }

  function drawAim(state, mouse, screen, project) {
    const active = state.players[state.activeIndex];
    if (screen !== SCREEN_PLAY || !active || state.ball.carrier !== active) return;
    const angle = Math.atan2(mouse.y - active.y, mouse.x - active.x);
    const from = project(active.x + Math.cos(angle) * 24, active.y + Math.sin(angle) * 24, 0.12);
    const length = 46 + state.charge * 62;
    const to = project(active.x + Math.cos(angle) * length, active.y + Math.sin(angle) * length, 0.12);
    ctx.strokeStyle = state.charging ? YELLOW : 'rgba(255,255,255,0.92)';
    ctx.lineWidth = state.charging ? 4 : 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);
    if (state.charging) {
      // Dotted arc previews the charged shot using the same speed and gravity as the ball.
      const power = 0.25 + state.charge * 0.75;
      const speed = (SHOT_BASE + SHOT_EXTRA * power) * (1 + state.surge * 0.06);
      const vz = SHOT_LIFT * (0.5 + power * 0.5);
      ctx.fillStyle = 'rgba(250,204,21,0.9)';
      for (let i = 1; i <= 9; i += 1) {
        const t = i * 0.045;
        const px = active.x + Math.cos(angle) * speed * t;
        const py = active.y + Math.sin(angle) * speed * t;
        const height = Math.max(0, (vz * t - 0.5 * BALL_GRAVITY * t * t) / 50);
        const point = project(px, py, 0.18 + height);
        ctx.beginPath();
        ctx.arc(point.x, point.y, 4.6 - i * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      const feet = project(active.x, active.y, 0);
      pathPanel(feet.x - 39, feet.y + 18, 78, 13, 5);
      ctx.fillStyle = 'rgba(11,19,43,0.9)';
      ctx.fill();
      ctx.fillStyle = state.charge > 0.78 ? '#EF4444' : state.charge > 0.45 ? YELLOW : '#4ADE80';
      ctx.fillRect(feet.x - 36, feet.y + 21, 72 * state.charge, 7);
    }
  }

  function drawMinimap(state, screen) {
    if (screen !== SCREEN_PLAY && screen !== SCREEN_GOAL) return;
    const x = 1046;
    const y = 540;
    const w = 150;
    const h = 86;
    pathPanel(x, y, w, h, 9);
    ctx.fillStyle = 'rgba(11,19,43,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();
    label('RADAR', x + 12, y + 12, 10, YELLOW, 'left');
    const px = x + 10;
    const py = y + 22;
    const pw = w - 20;
    const ph = h - 32;
    ctx.fillStyle = 'rgba(16,84,60,0.92)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, ph);
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py);
    ctx.lineTo(px + pw / 2, py + ph);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + ph / 2, 9, 0, Math.PI * 2);
    ctx.stroke();
    const mapX = (value) => px + ((value - PITCH.x) / PITCH.width) * pw;
    const mapY = (value) => py + ((value - PITCH.y) / PITCH.height) * ph;
    for (const player of state.players) {
      ctx.beginPath();
      ctx.arc(mapX(player.x), mapY(player.y), player === state.players[state.activeIndex] ? 4 : 3, 0, Math.PI * 2);
      ctx.fillStyle = player === state.players[state.activeIndex] ? YELLOW : TEAM_COLOR[player.team];
      ctx.fill();
      ctx.strokeStyle = 'rgba(11,19,43,0.9)';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(mapX(state.ball.x), mapY(state.ball.y), 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.stroke();
  }

  function drawTicker(state, screen) {
    const x = 230;
    const y = 662;
    const w = 820;
    pathPanel(x, y, w, 50, 12);
    ctx.fillStyle = 'rgba(11,19,43,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.stroke();
    ctx.fillStyle = YELLOW;
    ctx.fillRect(x + 12, y + 8, 4, 34);
    const text = screen === SCREEN_PLAY
      ? 'WASD MOVE  AIM MOUSE  HOLD SHOOT  X PASS  Q THROUGH  F TACKLE  C SLIDE  SHIFT SPRINT  H HELP'
      : screen === SCREEN_TITLE
        ? 'ENTER OR CLICK TO KICK OFF    H HELP    M MUTE'
        : screen === SCREEN_FULLTIME
          ? 'R OR ENTER TO PLAY AGAIN'
          : 'NIGHT LEAGUE    AZURE CITY VS EMBER UNITED';
    label(state.commentary || 'Night League Final', 640, y + 15, 17, CREAM);
    label(text, 640, y + 37, 13.5, 'rgba(255,255,255,0.88)');
    if (state.muted) label('MUTED', x + w - 48, y + 15, 14, YELLOW);
  }

  function drawTitle() {
    panel(286, 104, 708, 224, TEAM_COLOR.azure);
    crest('azure', 320, 198, 24);
    crest('ember', 960, 198, 24);
    label('NIGHT LEAGUE FINAL', 640, 138, 19, CREAM);
    label('AZURE CITY vs EMBER UNITED', 640, 192, 45, '#FFFFFF');
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.fillRect(430, 230, 150, 5);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillRect(700, 230, 150, 5);
    label('SEVEN A SIDE. TWO MINUTES. ONE FLOODLIT PITCH.', 640, 256, 21, 'rgba(255,255,255,0.9)');
    label('BUILD FLOODLIGHT SURGE WITH PASSES, TACKLES AND SHOTS ON TARGET', 640, 280, 16, TEAM_COLOR.azure);
    label('PRESS ENTER OR CLICK TO KICK OFF', 640, 308, 24, YELLOW);
  }

  function drawGoalBanner(state) {
    const accent = TEAM_COLOR[state.lastGoal] || YELLOW;
    panel(300, 176, 680, 164, accent);
    label(state.goldenGoal ? 'GOLDEN GOAL!' : 'GOAL!', 640, 238, state.goldenGoal ? 76 : 96, accent);
    const scorer = state.lastScorer || (state.lastGoal === 'azure' ? TEAM_NAME.azure : TEAM_NAME.ember);
    label(`${scorer.toUpperCase()} SCORES    ${TEAM_LABEL.azure} ${state.score.azure} - ${state.score.ember} ${TEAM_LABEL.ember}`, 640, 308, 30, '#FFFFFF');
  }

  function drawFulltime(state) {
    const azu = state.score.azure;
    const emb = state.score.ember;
    const winner = azu > emb ? 'azure' : azu < emb ? 'ember' : null;
    const result = winner ? `${TEAM_NAME[winner].toUpperCase()} WINS THE NIGHT` : 'DEAD LEVEL UNDER THE LIGHTS';
    panel(292, 112, 696, 372, winner ? TEAM_COLOR[winner] : YELLOW);
    label('FULL TIME', 640, 144, 19, CREAM);
    label(result, 640, 188, 42, winner ? TEAM_COLOR[winner] : YELLOW);
    crest('azure', 430, 248, 26);
    crest('ember', 850, 248, 26);
    label(`${TEAM_LABEL.azure} ${azu} - ${emb} ${TEAM_LABEL.ember}`, 640, 248, 56, '#FFFFFF');
    const a = state.stats.azure;
    const e = state.stats.ember;
    const possession = Math.round((a.possession / Math.max(1, a.possession + e.possession)) * 100);
    const rows = [
      [`${possession}%`, 'POSSESSION', `${100 - possession}%`],
      [`${a.passesComp}/${a.passesAtt}`, 'PASSES', `${e.passesComp}/${e.passesAtt}`],
      [`${a.shots}`, 'SHOTS', `${e.shots}`],
      [`${a.onTarget}`, 'ON TARGET', `${e.onTarget}`],
      [`${a.saves}`, 'SAVES', `${e.saves}`],
      [`${a.corners || 0}`, 'CORNERS', `${e.corners || 0}`],
      [`${a.tackles || 0}`, 'TACKLES', `${e.tackles || 0}`],
      [`${a.cards || 0}`, 'YELLOW CARDS', `${e.cards || 0}`],
      [`x${state.bestChain}`, 'BEST AZURE CITY CHAIN', '-'],
    ];
    rows.forEach(([left, name, right], i) => {
      const y = 282 + i * 19;
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(392, y - 11, 496, 22);
      }
      label(left, 500, y, 18, TEAM_COLOR.azure);
      label(name, 640, y, 15, 'rgba(255,255,255,0.82)');
      label(right, 780, y, 18, TEAM_COLOR.ember);
    });
    label('PRESS R OR ENTER TO PLAY AGAIN', 640, 462, 22, YELLOW);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7,13,34,0.58)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(440, 272, 400, 176);
    label('PAUSED', 640, 330, 58, '#FFFFFF');
    label('P RESUME    R RESTART', 640, 392, 22, CREAM);
  }

  function drawHelp() {
    panel(330, 66, 620, 580);
    label('HOW TO PLAY', 640, 104, 42, YELLOW);
    const rows = [
      ['MOVE', 'WASD or Arrow Keys'],
      ['AIM', 'Mouse, dotted arc shows shot flight'],
      ['SHOOT', 'Hold Click or Space, release'],
      ['PASS', 'X or Right Click'],
      ['THROUGH', 'Q plays the ball into space'],
      ['SPRINT', 'Shift, stamina shown below you'],
      ['TACKLE', 'F standing tackle, C sliding tackle'],
      ['SURGE', 'Passes, tackles, shots on target light pips'],
      ['TACTIC', '1 Press, 2 Balanced, 3 Counter'],
      ['RESTARTS', 'Throw-ins, corners, free kicks, goal kicks'],
      ['DISCIPLINE', 'Mistimed slides can draw a yellow card'],
      ['TIEBREAK', 'Level at 90:00 goes to golden goal'],
      ['MATCH', 'P pause, M mute, R restart, H help'],
    ];
    rows.forEach(([key, value], i) => {
      const y = 148 + i * 34;
      label(key, 420, y, 19, TEAM_COLOR.azure, 'left');
      label(value, 555, y, 19, '#FFFFFF', 'left', 600, UI);
    });
    label('PRESS H TO CLOSE', 640, 618, 20, YELLOW);
  }

  function drawVignette() {
    const shade = ctx.createRadialGradient(640, 360, 330, 640, 360, 790);
    shade.addColorStop(0, 'rgba(11,19,43,0)');
    shade.addColorStop(1, 'rgba(3,7,18,0.42)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function draw(state, mouse, screen, project) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawVignette();
    drawAim(state, mouse, screen, project);
    drawActiveTag(state, screen, project);
    drawMatchLog(state, screen);
    drawMinimap(state, screen);
    drawScoreboard(state);
    drawSideChips(state);
    if (screen === SCREEN_TITLE) drawTitle();
    if (screen === SCREEN_GOAL) drawGoalBanner(state);
    if (screen === SCREEN_FULLTIME) drawFulltime(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (state.help) drawHelp();
    drawTicker(state, screen);
  }

  return { draw };
}
