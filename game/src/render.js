// Everything on screen: a televised night final drawn from the existing match state.
// Canvas paths only, with no images, external fonts, or network requests.
import { GOAL, PITCH, PLAYER_RADIUS, BALL_RADIUS, TEAM_COLOR, TEAM_LABEL, TEAM_NAME, TEAM_TRIM, VIEW } from './config.js';
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const DISPLAY = '"Arial Narrow", "Liberation Sans Narrow", "Noto Sans Condensed", sans-serif';
const UI = 'Inter, "Noto Sans", system-ui, sans-serif';
const NIGHT = '#0B132B';
const DEEP = '#1C2541';
const SLATE = '#3A506B';
const CREAM = '#F4D6B0';
const YELLOW = '#FACC15';
const CROWD_COLORS = ['#F4D6B0', '#5BC0DE', '#F97316', '#FFFFFF', '#94A3B8', '#D97706'];
const SKIN = ['#F1C27D', '#C68642', '#8D5524', '#FFDBAC', '#A9714B'];

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const GRASS = Array.from({ length: 1100 }, (_, i) => ({
  x: PITCH.x + hash(i + 1) * PITCH.width,
  y: PITCH.y + hash(i + 701) * PITCH.height,
  lean: hash(i + 1401) * 5 - 2.5,
  light: hash(i + 2101) > 0.55,
}));
const CONFETTI = Array.from({ length: 150 }, (_, i) => ({
  x: hash(i + 31) * VIEW.width,
  y: hash(i + 431) * 600,
  size: 4 + hash(i + 831) * 6,
  spin: hash(i + 1231) * Math.PI,
  speed: 0.7 + hash(i + 1631) * 1.6,
}));

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  let frame = 0;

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
    const color = TEAM_COLOR[team];
    ctx.save();
    ctx.translate(x, y);
    if (team === 'azure') {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.78, -size * 0.25);
      ctx.lineTo(size * 0.48, size);
      ctx.lineTo(-size * 0.48, size);
      ctx.lineTo(-size * 0.78, -size * 0.25);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.78, -size * 0.25);
      ctx.lineTo(0, size * 0.35);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-size * 0.42, size * 0.48);
      ctx.lineTo(size * 0.42, size * 0.48);
      ctx.lineTo(0, size * 0.88);
      ctx.closePath();
      ctx.fillStyle = '#0070D1';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.72, size * 0.72);
      ctx.lineTo(0, size * 0.42);
      ctx.lineTo(-size * 0.72, size * 0.72);
      ctx.closePath();
      ctx.fillStyle = color;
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

  function crowdDot(x, y, seed, lift) {
    const bounce = lift * (2 + hash(seed + 9) * 5) * (0.55 + 0.45 * Math.sin(frame * 0.32 + seed));
    ctx.fillStyle = CROWD_COLORS[Math.floor(hash(seed + 3) * CROWD_COLORS.length)];
    ctx.globalAlpha = 0.52 + hash(seed + 5) * 0.42;
    ctx.fillRect(x, y - bounce, 4, 5);
    ctx.fillStyle = SKIN[Math.floor(hash(seed + 7) * SKIN.length)];
    ctx.fillRect(x + 0.7, y - 3 - bounce, 2.6, 2.6);
  }

  function drawCrowd(state) {
    const lift = state.crowd || 0;
    for (let row = 0; row < 4; row += 1) {
      for (let x = 6; x < VIEW.width; x += 11) {
        crowdDot(x + hash(row * 300 + x) * 4, 64 + row * 10, row * 1000 + x, lift);
      }
    }
    for (const sideX of [8, VIEW.width - 78]) {
      for (let y = 132; y < 612; y += 15) {
        for (let col = 0; col < 6; col += 1) {
          crowdDot(sideX + col * 12 + hash(y + col) * 3, y, y * 3 + col + sideX, lift);
        }
      }
    }
    for (let x = 8; x < VIEW.width; x += 12) {
      if (x > 190 && x < 1090) continue;
      crowdDot(x, 654 + (x % 36), x + 9000, lift);
      crowdDot(x + 5, 690 + (x % 18), x + 12000, lift);
    }
    ctx.globalAlpha = 1;
  }

  function board(x, y, w, text, bg, fg) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, 17);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y, w, 2);
    label(text, x + w / 2, y + 9, 13, fg);
  }

  function drawBoards() {
    const words = [
      ['AZURE', '#0070D1', '#FFFFFF'],
      ['NIGHT LEAGUE', DEEP, CREAM],
      ['EMBER', '#C2410C', '#FFFFFF'],
      ['FLOODLIT FINAL', SLATE, '#FFFFFF'],
    ];
    for (let i = 0; i < 8; i += 1) {
      const item = words[i % words.length];
      board(PITCH.x + i * 137.5, 102, 135, item[0], item[1], item[2]);
      const lower = words[(i + 2) % words.length];
      board(PITCH.x + i * 137.5, 622, 135, lower[0], lower[1], lower[2]);
    }
  }

  function floodlight(x, lean) {
    const beam = ctx.createLinearGradient(x, 38, x + lean * 330, 500);
    beam.addColorStop(0, 'rgba(244, 214, 176, 0.24)');
    beam.addColorStop(1, 'rgba(244, 214, 176, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, 38);
    ctx.lineTo(x + lean * 390, 560);
    ctx.lineTo(x + lean * 130, 610);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, 116);
    ctx.lineTo(x, 48);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 13, 58 + i * 14);
      ctx.lineTo(x + 13, 72 + i * 14);
      ctx.stroke();
    }
    ctx.fillStyle = DEEP;
    ctx.fillRect(x - 25, 18, 50, 30);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 25, 18, 50, 30);
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        ctx.fillStyle = '#FFF7D6';
        ctx.beginPath();
        ctx.arc(x - 16 + col * 11, 27 + row * 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawStadium(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#070D22');
    sky.addColorStop(0.22, NIGHT);
    sky.addColorStop(1, '#07101F');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    ctx.fillStyle = '#16213D';
    ctx.fillRect(0, 54, VIEW.width, 52);
    ctx.fillStyle = '#101A33';
    ctx.fillRect(0, 120, 84, 500);
    ctx.fillRect(VIEW.width - 84, 120, 84, 500);
    ctx.fillRect(0, 640, VIEW.width, 80);
    ctx.strokeStyle = 'rgba(255,255,255,0.13)';
    ctx.lineWidth = 1;
    for (const y of [64, 76, 88, 100]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    for (const x of [22, 42, 62, VIEW.width - 62, VIEW.width - 42, VIEW.width - 22]) {
      ctx.beginPath();
      ctx.moveTo(x, 120);
      ctx.lineTo(x, 620);
      ctx.stroke();
    }
    drawCrowd(state);

    // Dugouts and tunnel blocks in the lower margin.
    for (const [x, team] of [[250, 'azure'], [842, 'ember']]) {
      ctx.fillStyle = 'rgba(11,19,43,0.92)';
      ctx.fillRect(x, 644, 188, 24);
      ctx.fillStyle = TEAM_COLOR[team];
      ctx.fillRect(x, 644, 188, 4);
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = i % 2 ? CREAM : TEAM_COLOR[team];
        ctx.fillRect(x + 18 + i * 27, 654, 12, 9);
      }
    }
    ctx.fillStyle = '#050A18';
    ctx.fillRect(598, 642, 84, 30);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.strokeRect(598, 642, 84, 30);
    label('TUNNEL', 640, 657, 12, 'rgba(255,255,255,0.72)');

    floodlight(42, 1);
    floodlight(VIEW.width - 42, -1);
  }

  function drawPitch() {
    ctx.fillStyle = '#072E22';
    ctx.fillRect(PITCH.x - 14, PITCH.y - 8, PITCH.width + 28, PITCH.height + 16);
    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#10543C' : '#177245';
      ctx.fillRect(PITCH.x + (i * PITCH.width) / 12, PITCH.y, PITCH.width / 12 + 1, PITCH.height);
    }
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(PITCH.x, PITCH.y + (i * PITCH.height) / 6, PITCH.width, PITCH.height / 6);
    }
    ctx.lineWidth = 1;
    for (const blade of GRASS) {
      ctx.strokeStyle = blade.light ? 'rgba(190,242,200,0.13)' : 'rgba(4,47,32,0.2)';
      ctx.beginPath();
      ctx.moveTo(blade.x, blade.y);
      ctx.lineTo(blade.x + blade.lean, blade.y - 3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(244,214,176,0.045)';
    for (const [x, y, rx, ry] of [
      [640, 370, 118, 58], [205, 370, 92, 96], [1075, 370, 92, 96], [640, 145, 210, 24], [640, 596, 210, 24],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.94)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    ctx.beginPath();
    ctx.moveTo(640, PITCH.y);
    ctx.lineTo(640, PITCH.y + PITCH.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 370, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(640, 370, 4, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [0, 1]) {
      const x = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x, x + dir * 152), 238, 152, 264);
      ctx.strokeRect(Math.min(x, x + dir * 62), 292, 62, 156);
      ctx.beginPath();
      ctx.arc(x + dir * 106, 370, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + dir * 106, 370, 58, side === 0 ? -0.95 : Math.PI - 0.95, side === 0 ? 0.95 : Math.PI + 0.95);
      ctx.stroke();
    }
    for (const [cx, cy, sx, sy] of [
      [PITCH.x, PITCH.y, 1, 1], [PITCH.x + PITCH.width, PITCH.y, -1, 1],
      [PITCH.x, PITCH.y + PITCH.height, 1, -1], [PITCH.x + PITCH.width, PITCH.y + PITCH.height, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = YELLOW;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy + sy * 22);
      ctx.stroke();
      ctx.fillStyle = sx > 0 ? TEAM_COLOR.azure : TEAM_COLOR.ember;
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 22);
      ctx.lineTo(cx + sx * 16, cy + sy * 17);
      ctx.lineTo(cx, cy + sy * 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.94)';
      ctx.lineWidth = 3;
    }
  }

  function drawGoal(x, top, bottom, ripple) {
    const dir = x < VIEW.width / 2 ? -1 : 1;
    const backX = x + dir * GOAL.depth;
    const wave = ripple * Math.sin(frame * 0.55) * 4;
    ctx.fillStyle = 'rgba(226,232,240,0.2)';
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(backX, top + 9);
    ctx.lineTo(backX + dir * wave, bottom - 9);
    ctx.lineTo(x, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.62)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i += 1) {
      const y = top + ((bottom - top) * i) / 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(backX + dir * wave * Math.sin(i), y + (i < 4 ? 5 : -5));
      ctx.stroke();
    }
    for (let i = 1; i < 4; i += 1) {
      const gx = x + (dir * GOAL.depth * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, top + i * 2.2);
      ctx.lineTo(gx + dir * wave * (i / 4), bottom - i * 2.2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(backX, top + 9);
    ctx.lineTo(backX, bottom - 9);
    ctx.lineTo(x, bottom);
    ctx.stroke();
    for (const py of [top, bottom]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, py, GOAL.post + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = YELLOW;
      ctx.beginPath();
      ctx.arc(x, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer(player, isActive, isCarrier, celebrate) {
    const speed = Math.hypot(player.vx || 0, player.vy || 0);
    const run = clamp(speed / 240, 0, 1.2);
    const seed = player.number + (player.team === 'ember' ? 17 : 0);
    const phase = frame * (0.16 + run * 0.34) + seed * 1.93;
    const swing = Math.sin(phase);
    const breathe = Math.sin(frame * 0.055 + seed) * (1 - Math.min(run, 1));
    const flip = Math.abs(player.vx || 0) > 8 ? Math.sign(player.vx) : player.team === 'azure' ? 1 : -1;
    const keeper = player.role === 'keeper';
    const skin = SKIN[seed % SKIN.length];
    const hair = ['#17110D', '#3B2416', '#6B4423', '#111111', '#2A1A12'][seed % 5];
    const kit = keeper ? CREAM : TEAM_COLOR[player.team];
    const trim = keeper ? TEAM_COLOR[player.team] : TEAM_TRIM[player.team];
    const shorts = player.team === 'azure' ? '#0B2A4A' : '#431407';
    const bob = Math.abs(Math.cos(phase)) * run * 2.2 + breathe * 0.7 - (celebrate ? Math.abs(Math.sin(frame * 0.16 + seed)) * 4 : 0);
    const lean = clamp((player.vy || 0) / 1100, -0.16, 0.16) + flip * run * 0.07;

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(player.x + 3, player.y + 25, 18 + run * 3, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isActive || isCarrier) {
      ctx.strokeStyle = isActive ? YELLOW : 'rgba(255,255,255,0.9)';
      ctx.lineWidth = isActive ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 24, isActive ? 24 : 20, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isActive) {
      ctx.fillStyle = YELLOW;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 38);
      ctx.lineTo(player.x - 7, player.y - 48);
      ctx.lineTo(player.x + 7, player.y - 48);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.translate(player.x, player.y - bob);
    ctx.scale(1.12, 1.12);
    ctx.rotate(lean);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const X = (value) => value * flip;

    function limb(points, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(X(points[0][0]), points[0][1]);
      for (let i = 1; i < points.length; i += 1) ctx.lineTo(X(points[i][0]), points[i][1]);
      ctx.stroke();
    }
    function boot(x, y) {
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.ellipse(X(x), y, 5.2, 2.7, flip * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = trim;
      ctx.fillRect(X(x) - 3, y - 2.4, 6, 1.6);
    }
    function leg(side, far) {
      const stride = celebrate ? side * 4 : swing * side * (4 + run * 10);
      const lift = celebrate ? 0 : Math.max(0, Math.cos(phase + (side > 0 ? 0 : Math.PI))) * run * 5;
      const hip = [side * 5, 9];
      const knee = [side * 6 + stride * 0.55, 17 - lift * 0.45];
      const foot = [side * 6 + stride, 25 - lift];
      limb([hip, knee], far ? skin : skin, 5.2);
      limb([knee, foot], far ? trim : '#FFFFFF', 4.4);
      boot(foot[0] + flip * 2, foot[1] + 1);
    }
    function arm(side, far) {
      const shoulder = [side * 10, -10 + breathe * 0.4];
      let elbow;
      let hand;
      if (celebrate) {
        elbow = [side * 15, -18];
        hand = [side * 18, -29 - Math.sin(frame * 0.18 + seed + side) * 2];
      } else if (keeper) {
        elbow = [side * 15, -3];
        hand = [side * 18, 5 + breathe];
      } else {
        const reach = -swing * side * (2 + run * 7);
        elbow = [side * 14 + reach * 0.45, -2];
        hand = [side * 13 + reach, 7 - run * 2];
      }
      limb([shoulder, elbow], far ? trim : kit, 5);
      limb([elbow, hand], skin, 4.2);
      ctx.fillStyle = keeper ? YELLOW : skin;
      ctx.beginPath();
      ctx.arc(X(hand[0]), hand[1], keeper ? 4.6 : 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    leg(-1, true);
    arm(-1, true);

    // Shorts and tapered torso give the sprite a human silhouette.
    ctx.fillStyle = shorts;
    ctx.beginPath();
    ctx.moveTo(-10, 3);
    ctx.lineTo(10, 3);
    ctx.lineTo(9, 14);
    ctx.lineTo(2, 14);
    ctx.lineTo(0, 8);
    ctx.lineTo(-2, 14);
    ctx.lineTo(-9, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-10, 3, 20, 2.4);

    const torso = ctx.createLinearGradient(-12, -14, 12, 6);
    torso.addColorStop(0, kit);
    torso.addColorStop(0.58, kit);
    torso.addColorStop(1, trim);
    ctx.fillStyle = torso;
    ctx.beginPath();
    ctx.moveTo(X(-11), -12);
    ctx.quadraticCurveTo(0, -16 - breathe * 0.5, X(11), -12);
    ctx.lineTo(X(8), 5);
    ctx.quadraticCurveTo(0, 8, X(-8), 5);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = player.team === 'azure' ? 'rgba(255,255,255,0.92)' : CREAM;
    if (player.team === 'azure') ctx.fillRect(X(-3), -16, X(6), 24);
    else {
      ctx.beginPath();
      ctx.moveTo(X(-12), 5);
      ctx.lineTo(X(4), -16);
      ctx.lineTo(X(11), -16);
      ctx.lineTo(X(-4), 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(X(5), -16, X(7), 24);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    for (const fold of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(X(fold), -11);
      ctx.quadraticCurveTo(X(fold + swing * 1.5), -2, X(fold * 0.75), 5);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(5,10,24,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(X(-11), -12);
    ctx.quadraticCurveTo(0, -16 - breathe * 0.5, X(11), -12);
    ctx.lineTo(X(8), 5);
    ctx.quadraticCurveTo(0, 8, X(-8), 5);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -13, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    leg(1, false);
    arm(1, false);

    // Neck, head, ears and deterministic hair styles.
    ctx.fillStyle = skin;
    ctx.fillRect(-3, -18, 6, 6);
    ctx.beginPath();
    ctx.arc(-6.4, -21, 2, 0, Math.PI * 2);
    ctx.arc(6.4, -21, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -22, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.arc(X(3.8), -20, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hair;
    const style = seed % 4;
    if (style === 0) {
      ctx.beginPath();
      ctx.arc(0, -24.5, 6.7, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(0, -28.5, -6.7, -24.5);
      ctx.fill();
    } else if (style === 1) {
      ctx.beginPath();
      ctx.ellipse(0, -27, 5.8, 3.4, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(X(-5), -28, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 2) {
      ctx.beginPath();
      ctx.moveTo(-3, -27);
      ctx.quadraticCurveTo(0, -34, 4, -27);
      ctx.quadraticCurveTo(0, -25, -3, -27);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(X(-1.5), -24, 6.4, Math.PI * 0.95, Math.PI * 1.95);
      ctx.lineTo(X(4), -22);
      ctx.quadraticCurveTo(0, -27, X(-7), -22);
      ctx.fill();
    }
    ctx.restore();

    label(String(player.number), player.x, player.y - bob - 3, 12, player.team === 'azure' ? '#0B2A4A' : '#FFFFFF', 'center', 900, UI);
    if (isActive && player.stamina < 99) {
      const w = 36;
      ctx.fillStyle = 'rgba(11,19,43,0.82)';
      ctx.fillRect(player.x - w / 2, player.y + 31, w, 5);
      ctx.fillStyle = player.stamina > 30 ? '#4ADE80' : '#F87171';
      ctx.fillRect(player.x - w / 2, player.y + 31, w * (player.stamina / 100), 5);
    }
  }

  function drawBall(ball) {
    const speed = Math.hypot(ball.vx || 0, ball.vy || 0);
    const offX = ball.carrier ? 15 : 0;
    const offY = ball.carrier ? 11 : 0;
    const drawX = ball.x + offX;
    const drawY = ball.y - ball.z + offY;
    if (!ball.carrier && speed > 260) {
      const ux = ball.vx / speed;
      const uy = ball.vy / speed;
      for (let i = 5; i >= 1; i -= 1) {
        ctx.fillStyle = `rgba(255,255,255,${0.05 + (5 - i) * 0.035})`;
        ctx.beginPath();
        ctx.arc(drawX - ux * i * 11, drawY - uy * i * 11, BALL_RADIUS - i * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const shrink = clamp(1 - ball.z / 260, 0.42, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(ball.x + offX + ball.z * 0.08, ball.y + 5 + offY, BALL_RADIUS * shrink + 2, 3.6 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(drawX, drawY, BALL_RADIUS + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const spin = (ball.x + ball.y) * 0.045 + frame * clamp(speed / 900, 0, 0.5);
    ctx.fillStyle = '#111111';
    for (let i = 0; i < 5; i += 1) {
      const a = spin + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(drawX + Math.cos(a) * 4.6, drawY + Math.sin(a) * 4.6, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(drawX, drawY, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAimArrow(player, mouse, charge, charging) {
    if (!player) return;
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    const length = 42 + charge * 58;
    ctx.strokeStyle = charging ? YELLOW : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = charging ? 4 : 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(player.x + Math.cos(angle) * 22, player.y + Math.sin(angle) * 22);
    ctx.lineTo(player.x + Math.cos(angle) * length, player.y + Math.sin(angle) * length);
    ctx.stroke();
    ctx.setLineDash([]);
    const x2 = player.x + Math.cos(angle) * (length + 8);
    const y2 = player.y + Math.sin(angle) * (length + 8);
    ctx.fillStyle = charging ? YELLOW : '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 + Math.cos(angle + 2.55) * 10, y2 + Math.sin(angle + 2.55) * 10);
    ctx.lineTo(x2 + Math.cos(angle - 2.55) * 10, y2 + Math.sin(angle - 2.55) * 10);
    ctx.closePath();
    ctx.fill();
    if (charging) {
      const w = 72;
      const x = player.x - w / 2;
      const y = player.y - PLAYER_RADIUS - 34;
      pathPanel(x - 3, y - 3, w + 6, 13, 5);
      ctx.fillStyle = 'rgba(11,19,43,0.88)';
      ctx.fill();
      ctx.fillStyle = charge > 0.78 ? '#EF4444' : charge > 0.45 ? YELLOW : '#4ADE80';
      ctx.fillRect(x, y, w * charge, 7);
    }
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
    label('AZU', x + 102, y + 26, 30, TEAM_COLOR.azure);
    label(`${state.score.azure} - ${state.score.ember}`, x + 205, y + 26, 34, '#FFFFFF');
    label('EMB', x + 305, y + 26, 30, TEAM_COLOR.ember);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 398, y + 9);
    ctx.lineTo(x + 398, y + 42);
    ctx.stroke();
    label(formatClock(state.clock), x + 486, y + 23, 34, YELLOW);
    label(state.screen === SCREEN_FULLTIME ? 'FULL TIME' : 'NIGHT FINAL', x + 486, y + 43, 9, 'rgba(255,255,255,0.72)');

    const ballShare = clamp(0.5 + ((state.ball.x - 640) / PITCH.width) * 0.38
      + (state.possession === 'azure' ? 0.08 : state.possession === 'ember' ? -0.08 : 0), 0.08, 0.92);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillRect(x + 18, y + h - 6, w - 36, 4);
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.fillRect(x + 18, y + h - 6, (w - 36) * ballShare, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 18 + (w - 36) * ballShare - 1, y + h - 8, 2, 8);
  }

  function drawTicker(state, screen) {
    const x = 202;
    const y = 668;
    const w = 876;
    pathPanel(x, y, w, 40, 12);
    ctx.fillStyle = 'rgba(11,19,43,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.stroke();
    ctx.fillStyle = YELLOW;
    ctx.fillRect(x + 12, y + 9, 4, 22);
    const text = screen === SCREEN_PLAY
      ? 'WASD MOVE    MOUSE AIM    HOLD CLICK / SPACE SHOOT    X PASS    SHIFT SPRINT    P PAUSE    H HELP'
      : screen === SCREEN_TITLE
        ? 'ENTER OR CLICK TO KICK OFF    H HELP    M MUTE'
        : screen === SCREEN_FULLTIME
          ? 'R OR ENTER TO PLAY AGAIN'
          : 'NIGHT LEAGUE    AZURE VS EMBER';
    label(text, 640, y + 21, 17, 'rgba(255,255,255,0.92)');
    if (state.muted) label('MUTED', x + w - 48, y + 21, 14, YELLOW);
  }

  function drawConfetti(team) {
    const colors = team === 'ember'
      ? [TEAM_COLOR.ember, '#D97706', CREAM, YELLOW]
      : [TEAM_COLOR.azure, '#0070D1', '#FFFFFF', YELLOW];
    for (let i = 0; i < CONFETTI.length; i += 1) {
      const bit = CONFETTI[i];
      const y = (bit.y + frame * bit.speed * 2.2) % 640;
      const x = bit.x + Math.sin(frame * 0.08 + i) * 14;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(bit.spin + frame * 0.08 * bit.speed);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.88;
      ctx.fillRect(-bit.size / 2, -2, bit.size, 4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle() {
    panel(286, 132, 708, 224, TEAM_COLOR.azure);
    crest('azure', 352, 226, 36);
    crest('ember', 928, 226, 36);
    label('NIGHT LEAGUE FINAL', 640, 166, 19, CREAM);
    label('AZURE vs EMBER', 640, 220, 64, '#FFFFFF');
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.fillRect(430, 258, 150, 5);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillRect(700, 258, 150, 5);
    label('FIVE A SIDE. TWO MINUTES. ONE FLOODLIT PITCH.', 640, 288, 21, 'rgba(255,255,255,0.9)');
    label('PRESS ENTER OR CLICK TO KICK OFF', 640, 328, 24, YELLOW);
  }

  function drawGoalBanner(state) {
    const accent = TEAM_COLOR[state.lastGoal] || YELLOW;
    panel(300, 242, 680, 172, accent);
    label('GOAL!', 640, 305, 96, accent);
    const scorer = state.lastGoal === 'azure' ? TEAM_NAME.azure : TEAM_NAME.ember;
    label(`${scorer.toUpperCase()} SCORES    ${TEAM_LABEL.azure} ${state.score.azure} - ${state.score.ember} ${TEAM_LABEL.ember}`, 640, 375, 30, '#FFFFFF');
  }

  function drawFulltime(state) {
    const azu = state.score.azure;
    const emb = state.score.ember;
    const winner = azu > emb ? 'azure' : azu < emb ? 'ember' : null;
    const result = winner ? `${TEAM_NAME[winner].toUpperCase()} WINS THE NIGHT` : 'DEAD LEVEL UNDER THE LIGHTS';
    panel(292, 150, 696, 318, winner ? TEAM_COLOR[winner] : YELLOW);
    label('FULL TIME', 640, 190, 20, CREAM);
    label(result, 640, 242, 52, winner ? TEAM_COLOR[winner] : YELLOW);
    crest('azure', 408, 326, 30);
    crest('ember', 872, 326, 30);
    label(`${TEAM_LABEL.azure} ${azu} - ${emb} ${TEAM_LABEL.ember}`, 640, 326, 62, '#FFFFFF');
    label(`AZURE ${azu} ${azu === 1 ? 'GOAL' : 'GOALS'}    EMBER ${emb} ${emb === 1 ? 'GOAL' : 'GOALS'}`, 640, 386, 22, 'rgba(255,255,255,0.88)');
    label('PRESS R OR ENTER TO PLAY AGAIN', 640, 432, 24, YELLOW);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7,13,34,0.58)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(440, 272, 400, 176);
    label('PAUSED', 640, 330, 58, '#FFFFFF');
    label('P RESUME    R RESTART', 640, 392, 22, CREAM);
  }

  function drawHelp() {
    panel(330, 132, 620, 448);
    label('HOW TO PLAY', 640, 178, 42, YELLOW);
    const rows = [
      ['MOVE', 'WASD or Arrow Keys'],
      ['AIM', 'Mouse'],
      ['SHOOT', 'Hold Click or Space, release'],
      ['PASS', 'X or Right Click'],
      ['SPRINT', 'Shift, stamina shown below you'],
      ['CONTROL', 'Yellow ring and marker'],
      ['DEFENCE', 'Control switches to nearest Azure player'],
      ['MATCH', 'P pause, M mute, R restart, H help'],
    ];
    rows.forEach(([key, value], i) => {
      const y = 228 + i * 38;
      label(key, 420, y, 19, TEAM_COLOR.azure, 'left');
      label(value, 555, y, 19, '#FFFFFF', 'left', 600, UI);
    });
    label('PRESS H TO CLOSE', 640, 548, 20, YELLOW);
  }

  function drawVignette() {
    const shade = ctx.createRadialGradient(640, 360, 330, 640, 360, 790);
    shade.addColorStop(0, 'rgba(11,19,43,0)');
    shade.addColorStop(1, 'rgba(3,7,18,0.42)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function draw(state, mouse, screen) {
    frame += 1;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawStadium(state);
    drawPitch();
    drawBoards();
    const ripple = screen === SCREEN_GOAL ? Math.max(0.25, state.crowd || 0) : 0;
    drawGoal(PITCH.x, 295, 445, state.lastGoal === 'ember' ? ripple : 0);
    drawGoal(PITCH.x + PITCH.width, 295, 445, state.lastGoal === 'azure' ? ripple : 0);
    const active = state.players[state.activeIndex];
    const winner = state.score.azure > state.score.ember ? 'azure' : state.score.ember > state.score.azure ? 'ember' : null;
    const ordered = [...state.players].sort((a, b) => a.y - b.y);
    for (const player of ordered) {
      const celebrate = (screen === SCREEN_GOAL && player.team === state.lastGoal)
        || (screen === SCREEN_FULLTIME && player.team === winner);
      drawPlayer(player, player === active && screen !== SCREEN_TITLE, state.ball.carrier === player, celebrate);
    }
    drawBall(state.ball);
    if (screen === SCREEN_PLAY && active && state.ball.carrier === active) {
      drawAimArrow(active, mouse, state.charge, state.charging);
    }
    drawVignette();
    if (screen === SCREEN_GOAL) drawConfetti(state.lastGoal);
    if (screen === SCREEN_FULLTIME) {
      drawConfetti(winner || 'azure');
      if (!winner) drawConfetti('ember');
    }
    drawScoreboard(state);
    if (screen === SCREEN_TITLE) drawTitle();
    if (screen === SCREEN_GOAL) drawGoalBanner(state);
    if (screen === SCREEN_FULLTIME) drawFulltime(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (state.help) drawHelp();
    drawTicker(state, screen);
  }

  return { draw, setView: () => {} };
}
