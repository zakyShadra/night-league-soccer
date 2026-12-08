import * as THREE from '../vendor/three.module.min.js';
import { GOAL, PITCH, VIEW } from './config.js';
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PLAY } from './world.js';
import { buildPlayerModel, posePlayerModel } from './players3d.js';

const SCALE = 50;
const CROWD_COLORS = ['#F4D6B0', '#5BC0DE', '#F97316', '#FFFFFF', '#94A3B8', '#D97706', '#2B4C7E'];
const SKIN = ['#F1C27D', '#C68642', '#8D5524', '#FFDBAC', '#A9714B'];

// Logical pitch pixels become metres: centre spot is the origin, +y is toward camera.
export function toWorld(x, y, height = 0) {
  return new THREE.Vector3((x - 640) / SCALE, height, (y - 370) / SCALE);
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function pitchTexture() {
  return canvasTexture(1280, 680, (ctx) => {
    ctx.fillStyle = '#0A3527';
    ctx.fillRect(0, 0, 1280, 680);
    const top = PITCH.y - 30;
    for (let i = 0; i < 14; i += 1) {
      ctx.fillStyle = i % 2 ? '#11603F' : '#0E5236';
      ctx.fillRect(PITCH.x + (PITCH.width / 14) * i, top, PITCH.width / 14 + 1, PITCH.height);
    }
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.032)';
      ctx.fillRect(PITCH.x, top + (PITCH.height / 10) * i, PITCH.width, PITCH.height / 10 + 1);
    }
    for (const [x, y, rx, ry] of [[640, 340, 150, 72], [210, 340, 130, 105], [1070, 340, 130, 105]]) {
      const worn = ctx.createRadialGradient(x, y, 8, x, y, rx);
      worn.addColorStop(0, 'rgba(214,190,130,0.13)');
      worn.addColorStop(1, 'rgba(214,190,130,0)');
      ctx.fillStyle = worn;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 5200; i += 1) {
      ctx.fillStyle = hash(i + 3) > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(PITCH.x + hash(i + 1) * PITCH.width, top + hash(i + 701) * PITCH.height, 1.6, 4);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.strokeRect(PITCH.x, top, PITCH.width, PITCH.height);
    ctx.beginPath();
    ctx.moveTo(640, top);
    ctx.lineTo(640, top + PITCH.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 340, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(640, 340, 5, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      const lineX = side < 0 ? PITCH.x : PITCH.x + PITCH.width;
      const boxX = side < 0 ? lineX : lineX - 150;
      const smallX = side < 0 ? lineX : lineX - 62;
      ctx.strokeRect(boxX, 340 - 150, 150, 300);
      ctx.strokeRect(smallX, 340 - 82, 62, 164);
      ctx.beginPath();
      ctx.arc(lineX - side * 104, 340, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lineX - side * 150, 340, 62, side < 0 ? -0.95 : Math.PI - 0.95, side < 0 ? 0.95 : Math.PI + 0.95);
      ctx.stroke();
    }
    for (const [x, y, a] of [[PITCH.x, top, 0], [PITCH.x + PITCH.width, top, Math.PI / 2], [PITCH.x + PITCH.width, top + PITCH.height, Math.PI], [PITCH.x, top + PITCH.height, -Math.PI / 2]]) {
      ctx.beginPath();
      ctx.arc(x, y, 18, a, a + Math.PI / 2);
      ctx.stroke();
    }
  });
}

function boardTexture(text, bg, fg) {
  return canvasTexture(512, 96, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, 0, 512, 8);
    ctx.font = '900 52px "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.fillText(text, 256, 52);
  });
}

function netTexture() {
  const texture = canvasTexture(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 128; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function ballTexture() {
  return canvasTexture(256, 128, (ctx) => {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#111827';
    for (const [x, y] of [[32, 32], [96, 78], [160, 28], [224, 82], [64, 112], [192, 116]]) {
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const px = x + Math.cos(a) * 17;
        const py = y + Math.sin(a) * 17;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 128);
      ctx.stroke();
    }
  });
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(VIEW.width, VIEW.height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#060B1E');
  scene.fog = new THREE.Fog('#060B1E', 34, 58);
  const camera = new THREE.PerspectiveCamera(43.5, VIEW.width / VIEW.height, 0.1, 90);
  camera.position.set(0, 10.25, 18.35);

  scene.add(new THREE.HemisphereLight('#BCD8FF', '#173B2A', 1.08));
  const key = new THREE.DirectionalLight('#FFF3D6', 2.25);
  key.position.set(7, 16, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -15;
  key.shadow.camera.right = 15;
  key.shadow.camera.top = 11;
  key.shadow.camera.bottom = -11;
  key.shadow.camera.far = 45;
  key.shadow.bias = -0.0004;
  scene.add(key);
  const fill = new THREE.DirectionalLight('#8FC7FF', 0.95);
  fill.position.set(-9, 11, -7);
  scene.add(fill);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 44),
    new THREE.MeshLambertMaterial({ color: '#081226' }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  scene.add(ground);

  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(25.6, 13.6),
    new THREE.MeshLambertMaterial({ map: pitchTexture() }),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  scene.add(pitch);

  const boardMats = [
    new THREE.MeshBasicMaterial({ map: boardTexture('AZURE CITY', '#0070D1', '#FFFFFF') }),
    new THREE.MeshBasicMaterial({ map: boardTexture('NIGHT LEAGUE', '#0B132B', '#F4D6B0') }),
    new THREE.MeshBasicMaterial({ map: boardTexture('EMBER UNITED', '#C2410C', '#FFFFFF') }),
    new THREE.MeshBasicMaterial({ map: boardTexture('FLOODLIT FINAL', '#123B6D', '#FACC15') }),
  ];
  function addBoard(x, z, rotY, index, width = 2.86) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.56, 0.12), boardMats[index % boardMats.length]);
    board.position.set(x, 0.3, z);
    board.rotation.y = rotY;
    scene.add(board);
  }
  for (let i = 0; i < 8; i += 1) addBoard(-10.05 + i * 2.87, -5.92, 0, i);
  for (let i = 0; i < 8; i += 1) addBoard(-10.05 + i * 2.87, 5.92, Math.PI, i + 2);
  for (let i = 0; i < 4; i += 1) {
    addBoard(-12.05, -4.3 + i * 2.87, Math.PI / 2, i + 1);
    addBoard(12.05, -4.3 + i * 2.87, -Math.PI / 2, i + 3);
  }

  const crowd = new THREE.Group();
  scene.add(crowd);
  function buildCrowd() {
    const spots = [];
    for (let tier = 0; tier < 7; tier += 1) {
      const z = -7.1 - tier * 0.62;
      const y = 0.75 + tier * 0.52;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(27.5, 0.5, 0.72),
        new THREE.MeshLambertMaterial({ color: tier % 2 ? '#16233F' : '#1C2C4E' }),
      );
      step.position.set(0, y - 0.42, z);
      crowd.add(step);
      for (let x = -13.2; x <= 13.2; x += 0.42) {
        if (hash(x * 10 + tier * 91) > 0.16) spots.push([x + hash(x + tier) * 0.12, y, z]);
      }
    }
    for (const side of [-1, 1]) {
      for (let tier = 0; tier < 6; tier += 1) {
        const x = side * (13.1 + tier * 0.62);
        const y = 0.75 + tier * 0.52;
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.5, 12.6),
          new THREE.MeshLambertMaterial({ color: tier % 2 ? '#16233F' : '#1C2C4E' }),
        );
        step.position.set(x, y - 0.42, -0.6);
        crowd.add(step);
        for (let z = -6.4; z <= 5.2; z += 0.42) {
          if (hash(z * 13 + tier * 57 + side) > 0.2) spots.push([x, y, z + hash(z + tier) * 0.12]);
        }
      }
    }
    const bodies = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.085, 0.135, 0.34, 7),
      new THREE.MeshLambertMaterial({ color: '#FFFFFF' }),
      spots.length,
    );
    const heads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.078, 9, 7),
      new THREE.MeshLambertMaterial({ color: '#FFFFFF' }),
      spots.length,
    );
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    spots.forEach(([x, y, z], i) => {
      matrix.makeTranslation(x, y, z);
      bodies.setMatrixAt(i, matrix);
      bodies.setColorAt(i, color.set(CROWD_COLORS[Math.floor(hash(i + 7) * CROWD_COLORS.length)]));
      matrix.makeTranslation(x, y + 0.27, z);
      heads.setMatrixAt(i, matrix);
      heads.setColorAt(i, color.set(SKIN[Math.floor(hash(i + 31) * SKIN.length)]));
    });
    crowd.add(bodies, heads);
    return { bodies, heads, baseY: spots.map((s) => s[1]), spots };
  }
  const crowdParts = buildCrowd();

  for (const [x, y, z, text, bg] of [
    [-6.8, 1.58, -8.08, 'AZURE CITY', '#0070D1'], [6.8, 1.58, -8.08, 'EMBER UNITED', '#C2410C'],
    [-6.8, 3.12, -9.92, 'NIGHT LEAGUE', '#123B6D'], [6.8, 3.12, -9.92, 'FLOODLIT FINAL', '#7C2D12'],
  ]) {
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 0.3, 0.06),
      new THREE.MeshBasicMaterial({ map: (() => { const t = boardTexture(text, bg, '#FFFFFF'); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; return t; })() }),
    );
    banner.position.set(x, y, z);
    scene.add(banner);
  }
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(28.5, 0.22, 2.4),
    new THREE.MeshLambertMaterial({ color: '#0D1830' }),
  );
  roof.position.set(0, 5.28, -10.65);
  roof.rotation.x = 0.16;
  scene.add(roof);

  function floodlight(x, z) {
    const group = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.11, 4.75, 8),
      new THREE.MeshLambertMaterial({ color: '#334155' }),
    );
    pole.position.y = 2.38;
    group.add(pole);
    const lampTexture = canvasTexture(128, 80, (ctx) => {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 128, 80);
      ctx.fillStyle = '#FFF7CC';
      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 6; c += 1) {
          ctx.beginPath();
          ctx.arc(14 + c * 20, 13 + r * 18, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.94, 0.18),
      [new THREE.MeshLambertMaterial({ color: '#1F2937' }), new THREE.MeshLambertMaterial({ color: '#1F2937' }),
        new THREE.MeshLambertMaterial({ color: '#1F2937' }), new THREE.MeshLambertMaterial({ color: '#1F2937' }),
        new THREE.MeshBasicMaterial({ map: lampTexture }), new THREE.MeshLambertMaterial({ color: '#1F2937' })],
    );
    head.position.y = 4.98;
    group.add(head);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(3.7, 7.4, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#FFE9A8', transparent: true, opacity: 0.115,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    cone.position.y = 2.55;
    group.add(cone);
    group.position.set(x, 0, z);
    group.lookAt(0, 0, 0);
    scene.add(group);
  }
  floodlight(-9.7, -8.15);
  floodlight(9.7, -8.15);

  const netMat = new THREE.MeshBasicMaterial({
    map: netTexture(), transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false,
  });
  const nets = [];
  function buildGoal(side) {
    const group = new THREE.Group();
    const postMat = new THREE.MeshLambertMaterial({ color: '#F8FAFC' });
    const half = GOAL.mouth / SCALE / 2;
    const height = 1.3;
    const depth = 0.84;
    for (const z of [-half, half]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, height, 14), postMat);
      post.position.set(0, height / 2, z);
      post.castShadow = true;
      group.add(post);
      const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, depth, 8), postMat);
      stay.rotation.z = Math.PI / 2;
      stay.position.set(side * depth / 2, height, z);
      group.add(stay);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, half * 2 + 0.1, 14), postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.y = height;
    bar.castShadow = true;
    group.add(bar);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, height), netMat);
    back.rotation.y = Math.PI / 2;
    back.position.set(side * depth, height / 2, 0);
    group.add(back);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(depth, half * 2), netMat);
    top.rotation.x = Math.PI / 2;
    top.rotation.z = Math.PI / 2;
    top.position.set(side * depth / 2, height, 0);
    group.add(top);
    for (const z of [-half, half]) {
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), netMat);
      sideNet.position.set(side * depth / 2, height / 2, z);
      group.add(sideNet);
    }
    group.position.set(side * (PITCH.width / SCALE / 2), 0, 0);
    scene.add(group);
    nets.push(back);
    return group;
  }
  buildGoal(-1);
  buildGoal(1);

  for (const [x, z] of [[-11, -5], [11, -5], [11, 5], [-11, 5]]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.85, 8),
      new THREE.MeshLambertMaterial({ color: '#FACC15' }),
    );
    pole.position.set(x, 0.42, z);
    scene.add(pole);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.22),
      new THREE.MeshBasicMaterial({ color: x < 0 ? '#5BC0DE' : '#F97316', side: THREE.DoubleSide }),
    );
    flag.position.set(x + (x < 0 ? 0.18 : -0.18), 0.76, z);
    scene.add(flag);
  }

  const benchFigures = [];
  function dugout(x, team) {
    const shelter = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.95, 0.7),
      new THREE.MeshLambertMaterial({ color: '#10203E', transparent: true, opacity: 0.92 }),
    );
    shelter.position.set(x, 0.48, -6.95);
    scene.add(shelter);
    for (let i = 0; i < 3; i += 1) {
      const figure = buildPlayerModel(
        { team, role: 'forward', number: 0, name: '', x: 0, y: 0, vx: 0, vy: 0 },
        40 + i + (team === 'ember' ? 9 : 0),
      );
      figure.scale.setScalar(1.02);
      figure.position.set(x - 0.75 + i * 0.75, 0, -6.82);
      figure.rotation.y = 0;
      scene.add(figure);
      benchFigures.push(figure);
    }
  }
  dugout(-4.6, 'azure');
  dugout(4.6, 'ember');

  const tunnel = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.15, 0.5),
    new THREE.MeshLambertMaterial({ color: '#050A18' }),
  );
  tunnel.position.set(0, 0.58, -6.35);
  scene.add(tunnel);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.245, 30, 22),
    new THREE.MeshLambertMaterial({ map: ballTexture() }),
  );
  ball.castShadow = true;
  scene.add(ball);
  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.27, 24),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.012;
  scene.add(ballShadow);

  const trailPositions = new Float32Array(28 * 3);
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trail = new THREE.Line(
    trailGeometry,
    new THREE.LineBasicMaterial({ color: '#7DD3FC', transparent: true, opacity: 0.9 }),
  );
  trail.frustumCulled = false;
  scene.add(trail);
  const trailHistory = [];

  const passLineGeometry = new THREE.BufferGeometry();
  passLineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
  const passLine = new THREE.Line(
    passLineGeometry,
    new THREE.LineDashedMaterial({ color: '#7DD3FC', dashSize: 0.18, gapSize: 0.13, transparent: true, opacity: 0.85 }),
  );
  passLine.frustumCulled = false;
  scene.add(passLine);

  const activeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.43, 36),
    new THREE.MeshBasicMaterial({ color: '#FACC15', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }),
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.02;
  scene.add(activeRing);
  const activeMarker = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.26, 4),
    new THREE.MeshBasicMaterial({ color: '#FACC15' }),
  );
  activeMarker.rotation.x = Math.PI;
  scene.add(activeMarker);

  const confettiCount = 420;
  const confettiPositions = new Float32Array(confettiCount * 3);
  const confettiColors = new Float32Array(confettiCount * 3);
  const confettiSeeds = [];
  const confettiPalette = ['#5BC0DE', '#F97316', '#FFFFFF', '#FACC15', '#F4D6B0'];
  for (let i = 0; i < confettiCount; i += 1) {
    confettiSeeds.push({ x: (hash(i + 1) - 0.5) * 24, y: hash(i + 51) * 7, z: (hash(i + 101) - 0.35) * 13, speed: 0.7 + hash(i + 151) });
    const color = new THREE.Color(confettiPalette[i % confettiPalette.length]);
    confettiColors.set([color.r, color.g, color.b], i * 3);
  }
  const confettiGeometry = new THREE.BufferGeometry();
  confettiGeometry.setAttribute('position', new THREE.BufferAttribute(confettiPositions, 3));
  confettiGeometry.setAttribute('color', new THREE.BufferAttribute(confettiColors, 3));
  const confetti = new THREE.Points(confettiGeometry, new THREE.PointsMaterial({
    size: 0.17, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false,
  }));
  confetti.frustumCulled = false;
  scene.add(confetti);

  const models = new Map();
  const referee = buildPlayerModel(
    { team: 'azure', role: 'referee', number: 0, name: '', x: 0, y: 0, vx: 0, vy: 0 }, 77,
  );
  referee.scale.setScalar(1.42);
  scene.add(referee);
  let frame = 0;
  const clockStart = performance.now();

  function modelFor(player, index) {
    const keyName = `${player.team}-${player.number}`;
    if (!models.has(keyName)) {
      const model = buildPlayerModel(player, index);
      model.scale.setScalar(1.42);
      models.set(keyName, model);
      scene.add(model);
    }
    return models.get(keyName);
  }

  function project(x, y, height = 0) {
    const point = toWorld(x, y, height).project(camera);
    return { x: ((point.x + 1) / 2) * VIEW.width, y: ((1 - point.y) / 2) * VIEW.height };
  }

  function sync(state, screen) {
    frame += 1;
    const time = (performance.now() - clockStart) / 1000;
    const winner = state.score.azure > state.score.ember ? 'azure'
      : state.score.ember > state.score.azure ? 'ember' : null;

    state.players.forEach((player, index) => {
      const model = modelFor(player, index);
      const pos = toWorld(player.x, player.y);
      model.position.copy(pos);
      const celebrate = (screen === SCREEN_GOAL && player.team === state.lastGoal)
        || (screen === SCREEN_FULLTIME && player.team === winner);
      const facePoint = player.role === 'keeper' ? state.ball : null;
      let dive = 0;
      if (player.role === 'keeper' && !state.ball.carrier) {
        const heading = player.team === 'azure' ? state.ball.vx < -420 : state.ball.vx > 420;
        const dist = Math.hypot(state.ball.x - player.x, state.ball.y - player.y);
        if (heading && dist < 300) dive = Math.sign(state.ball.y - player.y) || 1;
      }
      posePlayerModel(model, player, time, celebrate, facePoint, dive, {
        hasBall: state.ball.carrier === player,
        charging: state.charging && state.players[state.activeIndex] === player,
        charge: state.charge,
      });
    });

    const refX = Math.max(PITCH.x + 55, Math.min(PITCH.x + PITCH.width - 55, state.ball.x - 150));
    const refY = Math.max(PITCH.y + 55, Math.min(PITCH.y + PITCH.height - 45, state.ball.y + 155));
    referee.position.copy(toWorld(refX, refY));
    posePlayerModel(referee, {
      x: refX, y: refY, vx: state.ball.vx * 0.22, vy: state.ball.vy * 0.18, role: 'referee', team: 'azure',
    }, time, false, state.ball);
    benchFigures.forEach((figure, i) => {
      posePlayerModel(figure, {
        x: figure.position.x * SCALE + 640, y: figure.position.z * SCALE + 370,
        vx: 0, vy: 1, role: 'forward', team: i < 3 ? 'azure' : 'ember',
      }, time, state.crowd > 0.55, null);
      figure.rotation.y = 0;
    });

    const carrier = state.ball.carrier;
    let ballX = state.ball.x;
    let ballY = state.ball.y;
    if (carrier) {
      const model = models.get(`${carrier.team}-${carrier.number}`);
      const facing = model ? model.userData.facing : 0;
      const dribble = 0.44 + Math.sin(time * 9) * 0.035;
      ballX += Math.sin(facing) * dribble * SCALE;
      ballY += Math.cos(facing) * dribble * SCALE;
    }
    const ballPos = toWorld(ballX, ballY, 0.245 + state.ball.z / SCALE);
    ball.position.copy(ballPos);
    const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
    ball.rotation.x += state.ball.vy / SCALE * 0.055;
    ball.rotation.z -= state.ball.vx / SCALE * 0.055;
    ballShadow.position.x = ballPos.x;
    ballShadow.position.z = ballPos.z;
    const shadowScale = Math.max(0.45, 1 - state.ball.z / 260);
    ballShadow.scale.setScalar(shadowScale);
    ballShadow.material.opacity = 0.36 * shadowScale;
    ball.material.emissive.set(state.ball.surgeShot ? '#B45309' : '#000000');

    if (ballSpeed > 260 || state.ball.surgeShot) {
      trailHistory.unshift(ballPos.clone());
      if (trailHistory.length > 28) trailHistory.pop();
    } else if (trailHistory.length) {
      trailHistory.pop();
    }
    trailHistory.forEach((point, i) => trailPositions.set([point.x, point.y, point.z], i * 3));
    trailGeometry.setDrawRange(0, trailHistory.length);
    trailGeometry.attributes.position.needsUpdate = true;
    trail.material.color.set(state.ball.surgeShot ? '#FACC15' : '#E0F2FE');

    const passPoints = state.passTrail || [];
    passPoints.slice(0, 8).forEach((point, i) => {
      const pos = toWorld(point.x, point.y, 0.035);
      passLineGeometry.attributes.position.setXYZ(i, pos.x, pos.y, pos.z);
    });
    passLineGeometry.setDrawRange(0, Math.min(8, passPoints.length));
    passLineGeometry.attributes.position.needsUpdate = true;
    passLine.computeLineDistances();

    const active = state.players[state.activeIndex];
    const showActive = screen === SCREEN_PLAY && active;
    activeRing.visible = Boolean(showActive);
    activeMarker.visible = Boolean(showActive);
    if (showActive) {
      const pos = toWorld(active.x, active.y);
      activeRing.position.x = pos.x;
      activeRing.position.z = pos.z;
      activeRing.scale.setScalar(1 + Math.sin(time * 6) * 0.07);
      activeMarker.position.set(pos.x, 2.15 + Math.sin(time * 5) * 0.07, pos.z);
      activeMarker.rotation.y = time * 2.4;
    }

    const lift = state.crowd || 0;
    crowdParts.bodies.material.color.setScalar(0.88 + lift * 0.24);
    if (lift > 0.04 || crowdParts.waving) {
      crowdParts.waving = lift > 0.04;
      const matrix = new THREE.Matrix4();
      crowdParts.spots.forEach(([x, y, z], i) => {
        const wave = lift * (0.1 + 0.09 * Math.sin(time * 7 + x * 0.55 + z * 0.4));
        matrix.makeTranslation(x, y + Math.max(0, wave), z);
        crowdParts.bodies.setMatrixAt(i, matrix);
        matrix.makeTranslation(x, y + 0.27 + Math.max(0, wave), z);
        crowdParts.heads.setMatrixAt(i, matrix);
      });
      crowdParts.bodies.instanceMatrix.needsUpdate = true;
      crowdParts.heads.instanceMatrix.needsUpdate = true;
    }

    const showConfetti = screen === SCREEN_GOAL || screen === SCREEN_FULLTIME;
    confetti.visible = showConfetti;
    if (showConfetti) {
      confettiSeeds.forEach((seed, i) => {
        const y = 6.8 - ((seed.y + time * seed.speed * 1.5) % 6.8);
        confettiPositions.set([seed.x + Math.sin(time * 2 + i) * 0.22, y, seed.z], i * 3);
      });
      confettiGeometry.attributes.position.needsUpdate = true;
    }

    nets.forEach((net, i) => {
      const hit = screen === SCREEN_GOAL
        && ((i === 0 && state.lastGoal === 'ember') || (i === 1 && state.lastGoal === 'azure'));
      net.scale.set(1, 1, hit ? 1 + Math.sin(time * 18) * 0.08 * lift : 1);
    });

    const ballWorldX = (state.ball.x - 640) / SCALE;
    const goalLift = screen === SCREEN_GOAL || screen === SCREEN_FULLTIME ? 0.85 : 0;
    const goalDrift = screen === SCREEN_GOAL ? (state.lastGoal === 'azure' ? 1.7 : -1.7) : ballWorldX * 0.14;
    camera.position.x += (goalDrift - camera.position.x) * 0.045;
    camera.position.y += ((10.25 + goalLift) - camera.position.y) * 0.045;
    camera.position.z += ((18.35 + goalLift * 0.8) - camera.position.z) * 0.045;
    camera.lookAt(ballWorldX * 0.05, 0.05, -0.28);
    renderer.render(scene, camera);
  }

  return { sync, project };
}
