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

function formatClock(state) {
  const elapsed = clamp((state.matchSeconds - state.clock) / state.matchSeconds, 0, 1) * 90 * 60;
  const total = Math.floor(elapsed);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
function halfLabel(state) {
  if (state.screen === SCREEN_FULLTIME) return 'FULL TIME';
  return (state.matchSeconds - state.clock) / state.matchSeconds < 0.5 ? '1ST HALF' : '2ND HALF';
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
      ['AZURE CITY', '#0070D1', '#FFFFFF'],
      ['NIGHT LEAGUE', DEEP, CREAM],
      ['EMBER UNITED', '#C2410C', '#FFFFFF'],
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
        const bx = x + 18 + i * 27;
        ctx.fillStyle = SKIN[(i + (team === 'ember' ? 2 : 0)) % SKIN.length];
        ctx.beginPath();
        ctx.arc(bx + 6, 653, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 2 ? CREAM : TEAM_COLOR[team];
        ctx.fillRect(bx, 657, 12, 8);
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
    const referee = player.role === 'referee';
    const skin = SKIN[seed % SKIN.length];
    const hair = ['#17110D', '#3B2416', '#6B4423', '#111111', '#2A1A12'][seed % 5];
    const kit = referee ? '#111111' : keeper ? (player.team === 'azure' ? '#0B2A4A' : '#FFF7ED') : TEAM_COLOR[player.team];
    const trim = referee ? YELLOW : keeper ? TEAM_COLOR[player.team] : TEAM_TRIM[player.team];
    const shorts = referee ? '#111111' : player.team === 'azure' ? '#0B2A4A' : '#111111';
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
      ctx.moveTo(player.x, player.y - 43);
      ctx.lineTo(player.x - 7, player.y - 53);
      ctx.lineTo(player.x + 7, player.y - 53);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.translate(player.x, player.y - bob);
    ctx.scale(1.22, 1.22);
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
    if (referee) {
      ctx.fillStyle = YELLOW;
      ctx.fillRect(X(-2), -16, X(4), 24);
    } else if (keeper) {
      ctx.fillStyle = trim;
      ctx.fillRect(-12, -6, 24, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(X(-11), -16, X(4), 24);
    } else if (player.team === 'azure') {
      // Azure City: white sash over sky, navy side panels.
      ctx.fillStyle = 'rgba(11,42,74,0.85)';
      ctx.fillRect(X(6), -16, X(6), 24);
      ctx.fillRect(X(-12), -16, X(3), 24);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.moveTo(X(-12), 2);
      ctx.lineTo(X(2), -16);
      ctx.lineTo(X(8), -16);
      ctx.lineTo(X(-5), 7);
      ctx.closePath();
      ctx.fill();
    } else {
      // Ember United: black chest band and fine cream pinstripes on orange.
      ctx.strokeStyle = 'rgba(255,247,237,0.55)';
      ctx.lineWidth = 1.1;
      for (const stripe of [-8, -4, 4, 8]) {
        ctx.beginPath();
        ctx.moveTo(X(stripe), -16);
        ctx.lineTo(X(stripe * 0.8), 7);
        ctx.stroke();
      }
      ctx.fillStyle = '#111111';
      ctx.fillRect(-12, -7, 24, 5);
      ctx.fillStyle = CREAM;
      ctx.fillRect(-12, -2.6, 24, 1.2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(X(6), -16, X(6), 24);
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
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
    ctx.strokeStyle = referee ? YELLOW : player.team === 'azure' ? '#0B2A4A' : '#111111';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -13, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    if (!referee) {
      ctx.fillStyle = player.team === 'azure' ? '#0070D1' : '#111111';
      ctx.beginPath();
      ctx.moveTo(X(-7.5), -11);
      ctx.lineTo(X(-4.5), -11);
      ctx.lineTo(X(-6), -7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(X(-6), -9.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    leg(1, false);
    arm(1, false);

    // Neck, face and deterministic hair. Generic features only, no real likeness.
    const skinShade = 'rgba(90,45,20,0.28)';
    ctx.fillStyle = skin;
    ctx.fillRect(-3, -18, 6, 7);
    ctx.fillStyle = skinShade;
    ctx.fillRect(X(1), -18, X(2), 6);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(-7, -21.5, 2.1, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -21.5, 2.1, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinShade;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(-7, -21.5, 1.1, -0.8, 1.4);
    ctx.arc(7, -21.5, 1.1, Math.PI - 1.4, Math.PI + 0.8);
    ctx.stroke();
    // Face shape with jaw and cheek shading.
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(0, -22.5, 7.3, 8.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skinShade;
    ctx.beginPath();
    ctx.ellipse(X(4.6), -20.5, 2.7, 5.2, flip * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(X(-3.4), -25, 2.4, 3.6, flip * -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,35,15,0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, -19.5, 5.4, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
    // Facial hair for some players: beard or moustache, drawn under the mouth.
    const facialHair = seed % 5;
    if (!referee && facialHair === 0) {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(0, -16.8, 5.6, 3.8, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.quadraticCurveTo(0, -19.5, -5.6, -16.8);
      ctx.fill();
    } else if (!referee && facialHair === 2) {
      ctx.strokeStyle = hair;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(X(-2.8), -18.4);
      ctx.quadraticCurveTo(0, -17.4, X(2.8), -18.4);
      ctx.stroke();
    }
    // Eyes look toward movement, brows tighten at speed or in celebration.
    const look = flip * clamp(Math.abs(player.vx || 0) / 220, 0.25, 1);
    const browLift = celebrate ? -0.7 : run > 0.75 ? 0.55 : 0;
    for (const side of [-1, 1]) {
      const ex = side * 2.9;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, -23.2, 1.65, 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1F130C';
      ctx.beginPath();
      ctx.arc(ex + look * 0.65, -23.2, 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + look * 0.65 + 0.25, -23.55, 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hair;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(ex - 1.9, -25.7 + browLift + (side === flip ? 0.35 : 0));
      ctx.lineTo(ex + 1.9, -25.9 + browLift + (side === flip ? -0.15 : 0.2));
      ctx.stroke();
    }
    // Nose and mouth: open when sprinting or celebrating, calm otherwise.
    ctx.strokeStyle = 'rgba(90,45,20,0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X(0.4), -22.6);
    ctx.lineTo(X(1.1), -20.4);
    ctx.quadraticCurveTo(X(0.2), -19.7, X(-0.8), -20.1);
    ctx.stroke();
    if (celebrate || run > 0.95) {
      ctx.fillStyle = '#5B2118';
      ctx.beginPath();
      ctx.ellipse(0, -17.7, 2.15, celebrate ? 1.75 : 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1.7, -19.1, 3.4, 1);
    } else {
      ctx.strokeStyle = 'rgba(90,35,25,0.85)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(0, -18.9, 2.5, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }
    // Six deterministic hairstyles.
    ctx.fillStyle = hair;
    const style = seed % 6;
    if (style === 0) {
      ctx.beginPath();
      ctx.ellipse(0, -28.2, 7.2, 4.4, 0, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(X(4), -25.6, X(-7.2), -26.4);
      ctx.closePath();
      ctx.fill();
    } else if (style === 1) {
      ctx.beginPath();
      ctx.ellipse(X(-1), -28.6, 6.6, 3.9, flip * -0.18, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(X(6.8), -24.8, X(3.5), -27.2);
      ctx.quadraticCurveTo(X(-3), -25.4, X(-7.4), -26.2);
      ctx.closePath();
      ctx.fill();
    } else if (style === 2) {
      ctx.beginPath();
      ctx.moveTo(X(-3.2), -27.5);
      ctx.quadraticCurveTo(X(-1), -35.5, X(2.8), -34);
      ctx.quadraticCurveTo(X(4.6), -29.5, X(3.2), -27.2);
      ctx.quadraticCurveTo(0, -28.6, X(-3.2), -27.5);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -27.8, 7, 3.2, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (style === 3) {
      ctx.beginPath();
      ctx.ellipse(0, -28.4, 7.1, 4.1, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(X(-4.8), -31.8, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 4) {
      for (const bump of [-5.2, -2.6, 0, 2.6, 5.2]) {
        ctx.beginPath();
        ctx.arc(bump, -28.7 - Math.abs(bump) * -0.18, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(0, -27.6, 7.2, 3.4, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(X(2.5), -28.8, 5.2, 3.2, flip * 0.22, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(X(-7.2), -27.5, X(2), 4.5);
      ctx.fillRect(X(5.2), -27.5, X(2), 4.5);
    }
    ctx.restore();

    if (!referee) label(String(player.number), player.x, player.y - bob - 2, 12, keeper && player.team === 'ember' ? '#7C2D12' : player.team === 'azure' && !keeper ? '#0B2A4A' : '#FFFFFF', 'center', 900, UI);
    if (isActive && player.name) {
      const tag = `${player.number} ${player.name.toUpperCase()}`;
      ctx.font = `800 13px ${UI}`;
      const tw = ctx.measureText(tag).width + 18;
      pathPanel(player.x - tw / 2, player.y - 78, tw, 20, 6);
      ctx.fillStyle = 'rgba(11,19,43,0.92)';
      ctx.fill();
      ctx.strokeStyle = YELLOW;
      ctx.lineWidth = 1;
      ctx.stroke();
      label(tag, player.x, player.y - 67, 13, '#FFFFFF', 'center', 800, UI);
    }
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
        ctx.fillStyle = ball.surgeShot ? `rgba(91,192,222,${0.16 + (5 - i) * 0.09})` : `rgba(255,255,255,${0.05 + (5 - i) * 0.035})`;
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
    if (ball.surgeShot) {
      ctx.fillStyle = 'rgba(91,192,222,0.42)';
      ctx.beginPath();
      ctx.arc(drawX, drawY, BALL_RADIUS + 9 + Math.sin(frame * 0.6) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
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
      const y = player.y + 38;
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
    label(TEAM_LABEL.azure, x + 102, y + 26, 30, TEAM_COLOR.azure);
    label(`${state.score.azure} - ${state.score.ember}`, x + 205, y + 26, 34, '#FFFFFF');
    label(TEAM_LABEL.ember, x + 305, y + 26, 30, TEAM_COLOR.ember);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 398, y + 9);
    ctx.lineTo(x + 398, y + 42);
    ctx.stroke();
    label(formatClock(state), x + 486, y + 23, 34, YELLOW);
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
    const possession = stats.azure.possession + stats.ember.possession < 0.01 ? 50 : Math.round((stats.azure.possession / totalPossession) * 100);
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
    label(`TACTIC ${state.tactic.toUpperCase()}  1/2/3`, 1070, 23, 16, '#FFFFFF');
    label(`CHAIN x${state.passChain}   BEST x${state.bestChain}`, 1070, 46, 15, CREAM);
  }

  function drawPassTrail(state) {
    if (!state.passTrail || state.passTrail.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(91,192,222,0.55)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(state.passTrail[0].x, state.passTrail[0].y + 12);
    for (const point of state.passTrail.slice(1)) ctx.lineTo(point.x, point.y + 12);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const point of state.passTrail) {
      ctx.fillStyle = 'rgba(250,204,21,0.8)';
      ctx.beginPath();
      ctx.arc(point.x, point.y + 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawReferee(state) {
    const x = clamp(state.ball.x - 150, PITCH.x + 55, PITCH.x + PITCH.width - 55);
    const y = clamp(state.ball.y + 155, PITCH.y + 55, PITCH.y + PITCH.height - 45);
    drawPlayer({
      team: 'azure', role: 'referee', number: 0, name: '', x, y,
      vx: state.ball.vx * 0.25, vy: state.ball.vy * 0.2, stamina: 100,
    }, false, false, false);
  }

  function drawTicker(state, screen) {
    const x = 202;
    const y = 660;
    const w = 876;
    pathPanel(x, y, w, 50, 12);
    ctx.fillStyle = 'rgba(11,19,43,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.stroke();
    ctx.fillStyle = YELLOW;
    ctx.fillRect(x + 12, y + 8, 4, 34);
    const text = screen === SCREEN_PLAY
      ? 'WASD MOVE   MOUSE AIM   HOLD SHOOT   X PASS   SHIFT SPRINT   1/2/3 TACTIC   P PAUSE   H HELP'
      : screen === SCREEN_TITLE
        ? 'ENTER OR CLICK TO KICK OFF    H HELP    M MUTE'
        : screen === SCREEN_FULLTIME
          ? 'R OR ENTER TO PLAY AGAIN'
          : 'NIGHT LEAGUE    AZURE CITY VS EMBER UNITED';
    label(state.commentary || 'Night League Final', 640, y + 15, 17, CREAM);
    label(text, 640, y + 37, 14, 'rgba(255,255,255,0.88)');
    if (state.muted) label('MUTED', x + w - 48, y + 15, 14, YELLOW);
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
    crest('azure', 320, 226, 24);
    crest('ember', 960, 226, 24);
    label('NIGHT LEAGUE FINAL', 640, 166, 19, CREAM);
    label('AZURE CITY vs EMBER UNITED', 640, 220, 45, '#FFFFFF');
    ctx.fillStyle = TEAM_COLOR.azure;
    ctx.fillRect(430, 258, 150, 5);
    ctx.fillStyle = TEAM_COLOR.ember;
    ctx.fillRect(700, 258, 150, 5);
    label('FIVE A SIDE. TWO MINUTES. ONE FLOODLIT PITCH.', 640, 284, 21, 'rgba(255,255,255,0.9)');
    label('BUILD FLOODLIGHT SURGE WITH PASSES, TACKLES AND SHOTS ON TARGET', 640, 308, 16, TEAM_COLOR.azure);
    label('PRESS ENTER OR CLICK TO KICK OFF', 640, 336, 24, YELLOW);
  }

  function drawGoalBanner(state) {
    const accent = TEAM_COLOR[state.lastGoal] || YELLOW;
    panel(300, 242, 680, 172, accent);
    label('GOAL!', 640, 305, 96, accent);
    const scorer = state.lastScorer || (state.lastGoal === 'azure' ? TEAM_NAME.azure : TEAM_NAME.ember);
    label(`${scorer.toUpperCase()} SCORES    ${TEAM_LABEL.azure} ${state.score.azure} - ${state.score.ember} ${TEAM_LABEL.ember}`, 640, 375, 30, '#FFFFFF');
  }

  function drawFulltime(state) {
    const azu = state.score.azure;
    const emb = state.score.ember;
    const winner = azu > emb ? 'azure' : azu < emb ? 'ember' : null;
    const result = winner ? `${TEAM_NAME[winner].toUpperCase()} WINS THE NIGHT` : 'DEAD LEVEL UNDER THE LIGHTS';
    panel(292, 126, 696, 372, winner ? TEAM_COLOR[winner] : YELLOW);
    label('FULL TIME', 640, 158, 19, CREAM);
    label(result, 640, 202, 42, winner ? TEAM_COLOR[winner] : YELLOW);
    crest('azure', 430, 262, 26);
    crest('ember', 850, 262, 26);
    label(`${TEAM_LABEL.azure} ${azu} - ${emb} ${TEAM_LABEL.ember}`, 640, 262, 56, '#FFFFFF');
    const a = state.stats.azure;
    const e = state.stats.ember;
    const possession = Math.round((a.possession / Math.max(1, a.possession + e.possession)) * 100);
    const rows = [
      [`${possession}%`, 'POSSESSION', `${100 - possession}%`],
      [`${a.passesComp}/${a.passesAtt}`, 'PASSES', `${e.passesComp}/${e.passesAtt}`],
      [`${a.shots}`, 'SHOTS', `${e.shots}`],
      [`${a.onTarget}`, 'ON TARGET', `${e.onTarget}`],
      [`${a.saves}`, 'SAVES', `${e.saves}`],
      [`x${state.bestChain}`, 'BEST AZURE CITY CHAIN', '-'],
    ];
    rows.forEach(([left, name, right], i) => {
      const y = 316 + i * 25;
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(392, y - 11, 496, 22);
      }
      label(left, 500, y, 18, TEAM_COLOR.azure);
      label(name, 640, y, 15, 'rgba(255,255,255,0.82)');
      label(right, 780, y, 18, TEAM_COLOR.ember);
    });
    label('PRESS R OR ENTER TO PLAY AGAIN', 640, 476, 22, YELLOW);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7,13,34,0.58)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(440, 272, 400, 176);
    label('PAUSED', 640, 330, 58, '#FFFFFF');
    label('P RESUME    R RESTART', 640, 392, 22, CREAM);
  }

  function drawHelp() {
    panel(330, 108, 620, 496);
    label('HOW TO PLAY', 640, 150, 42, YELLOW);
    const rows = [
      ['MOVE', 'WASD or Arrow Keys'],
      ['AIM', 'Mouse'],
      ['SHOOT', 'Hold Click or Space, release'],
      ['PASS', 'X or Right Click'],
      ['SPRINT', 'Shift, stamina shown below you'],
      ['CONTROL', 'Yellow ring and marker'],
      ['DEFENCE', 'Control switches to nearest Azure City player'],
      ['SURGE', 'Passes, tackles, shots on target light pips'],
      ['TACTIC', '1 Press, 2 Balanced, 3 Counter'],
      ['MATCH', 'P pause, M mute, R restart, H help'],
    ];
    rows.forEach(([key, value], i) => {
      const y = 198 + i * 36;
      label(key, 420, y, 19, TEAM_COLOR.azure, 'left');
      label(value, 555, y, 19, '#FFFFFF', 'left', 600, UI);
    });
    label('PRESS H TO CLOSE', 640, 578, 20, YELLOW);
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
    drawPassTrail(state);
    drawReferee(state);
    const active = state.players[state.activeIndex];
    const winner = state.score.azure > state.score.ember ? 'azure' : state.score.ember > state.score.azure ? 'ember' : null;
    const ordered = [...state.players].sort((a, b) => a.y - b.y);
    for (const player of ordered) {
      const celebrate = (screen === SCREEN_GOAL && player.team === state.lastGoal)
        || (screen === SCREEN_FULLTIME && player.team === winner);
      drawPlayer(player, player === active && screen === SCREEN_PLAY, state.ball.carrier === player, celebrate);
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
    drawSideChips(state);
    if (screen === SCREEN_TITLE) drawTitle();
    if (screen === SCREEN_GOAL) drawGoalBanner(state);
    if (screen === SCREEN_FULLTIME) drawFulltime(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (state.help) drawHelp();
    drawTicker(state, screen);
  }

  return { draw, setView: () => {} };
}
