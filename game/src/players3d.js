import * as THREE from '../vendor/three.module.min.js';

const SKIN = ['#F1C27D', '#C68642', '#8D5524', '#FFDBAC', '#A9714B', '#6B4423'];
const HAIR = ['#17110C', '#2B1B10', '#4A2C14', '#0D0D0F', '#6B4423', '#111827'];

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
  texture.anisotropy = 4;
  return texture;
}

// Sphere UV puts the face at u 0.25, so features are drawn around x 64 of 256.
function faceTexture(seed, skin, hair) {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(118, 0, 20, 256);
    ctx.fillRect(238, 0, 18, 256);
    const style = Math.floor(hash(seed + 5) * 4);
    ctx.fillStyle = hair;
    ctx.fillRect(0, 0, 256, style === 3 ? 58 : 76);
    ctx.beginPath();
    ctx.ellipse(64, 78, 46, style === 1 ? 30 : 20, 0, 0, Math.PI * 2);
    ctx.fill();
    if (style !== 2) ctx.fillRect(146, 60, 92, style === 0 ? 96 : 58);
    if (style === 1) {
      ctx.beginPath();
      ctx.ellipse(64, 52, 30, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(22, 132, 9, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(106, 132, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hair;
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(38, 108);
    ctx.lineTo(56, 105);
    ctx.moveTo(72, 105);
    ctx.lineTo(90, 108);
    ctx.stroke();
    for (const x of [47, 81]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(x, 121, 9.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1B120B';
      ctx.beginPath();
      ctx.arc(x, 121, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,45,20,0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 126);
    ctx.lineTo(60, 143);
    ctx.lineTo(68, 145);
    ctx.stroke();
    const beard = hash(seed + 11) > 0.55;
    if (beard) {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(64, 172, 34, 30, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(34, 140, 8, 34);
      ctx.fillRect(86, 140, 8, 34);
    }
    ctx.strokeStyle = beard ? '#E8B4A0' : '#8A4B3A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(64, 154, 13, 0.25, Math.PI - 0.25);
    ctx.stroke();
  });
}

function crestMark(ctx, team, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  if (team === 'azure') {
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.78, -size * 0.25);
    ctx.lineTo(size * 0.48, size);
    ctx.lineTo(-size * 0.48, size);
    ctx.lineTo(-size * 0.78, -size * 0.25);
    ctx.fillStyle = '#FFFFFF';
  } else {
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.72, size * 0.72);
    ctx.lineTo(0, size * 0.42);
    ctx.lineTo(-size * 0.72, size * 0.72);
    ctx.fillStyle = '#F4D6B0';
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function kitTexture(player, back, side = false) {
  return canvasTexture(256, 256, (ctx) => {
    const keeper = player.role === 'keeper';
    const referee = player.role === 'referee';
    if (referee) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#111111';
      for (let x = 18; x < 256; x += 52) ctx.fillRect(x, 0, 24, 256);
    } else if (player.team === 'azure') {
      ctx.fillStyle = keeper ? '#123B6D' : '#5BC0DE';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#102A4C';
      ctx.fillRect(0, 0, 30, 256);
      ctx.fillRect(226, 0, 30, 256);
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-0.62);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-190, -30, 380, 60);
      ctx.fillStyle = '#0070D1';
      ctx.fillRect(-190, 30, 380, 10);
      ctx.restore();
    } else {
      ctx.fillStyle = keeper ? '#F4D6B0' : '#F97316';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(244,214,176,0.75)';
      ctx.lineWidth = 5;
      for (let x = 24; x < 256; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      ctx.fillStyle = '#17110C';
      ctx.fillRect(0, 74, 256, 58);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillRect(0, 236, 256, 20);
    if (!back && !side && !referee) crestMark(ctx, player.team, 58, 52, 22);
    if (player.number && !side) {
      ctx.font = `900 ${back ? 118 : 74}px "Arial Narrow", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = player.team === 'azure' ? '#102A4C' : '#17110C';
      const y = back ? 128 : 176;
      ctx.strokeText(String(player.number), 128, y);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(String(player.number), 128, y);
    }
  });
}

function material(color) {
  return new THREE.MeshLambertMaterial({ color });
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

function limb(radius, length, mat) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius, length, 10), mat);
  mesh.position.y = -length / 2;
  return mesh;
}

export function buildPlayerModel(player, index) {
  const seed = index * 17 + player.number * 3 + (player.team === 'ember' ? 101 : 7);
  const skin = SKIN[Math.floor(hash(seed + 1) * SKIN.length)];
  const hair = HAIR[Math.floor(hash(seed + 2) * HAIR.length)];
  const keeper = player.role === 'keeper';
  const referee = player.role === 'referee';
  const shirt = referee ? '#FACC15' : keeper
    ? (player.team === 'azure' ? '#123B6D' : '#F4D6B0')
    : (player.team === 'azure' ? '#5BC0DE' : '#F97316');
  const shorts = referee ? '#111111' : player.team === 'azure' ? '#102A4C' : '#17110C';
  const socks = referee ? '#111111' : player.team === 'azure' ? '#EAF7FD' : '#F97316';
  const skinMat = material(skin);
  const shirtMat = material(shirt);
  const shortsMat = material(shorts);

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const front = new THREE.MeshLambertMaterial({ map: kitTexture(player, false) });
  const back = new THREE.MeshLambertMaterial({ map: kitTexture(player, true) });
  const sideKit = new THREE.MeshLambertMaterial({ map: kitTexture(player, false, true) });
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.37, 0.42, 0.22),
    [sideKit, sideKit, shirtMat, shortsMat, front, back],
  );
  torso.position.y = 0.84;
  torso.castShadow = true;
  body.add(torso);
  body.add(box(0.38, 0.2, 0.24, shortsMat, 0, 0.58, 0));

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 24, 18),
    new THREE.MeshLambertMaterial({ map: faceTexture(seed, skin, hair) }),
  );
  head.position.y = 1.21;
  head.castShadow = true;
  body.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 10), skinMat);
  neck.position.y = 1.05;
  body.add(neck);

  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), shirtMat);
    pad.position.set(side * 0.2, 1.02, 0);
    body.add(pad);
  }
  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 1.0, 0);
    shoulder.add(limb(0.062, 0.17, shirtMat));
    const elbow = new THREE.Group();
    elbow.position.y = -0.17;
    elbow.add(limb(0.048, 0.2, skinMat));
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(keeper ? 0.075 : 0.052, 12, 10),
      keeper ? material('#FACC15') : skinMat,
    );
    hand.position.y = -0.23;
    elbow.add(hand);
    shoulder.add(elbow);
    shoulder.rotation.z = side * 0.14;
    body.add(shoulder);
    arms.push({ shoulder, elbow, side });
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, 0.56, 0);
    hip.add(limb(0.075, 0.24, skinMat));
    const knee = new THREE.Group();
    knee.position.y = -0.24;
    knee.add(limb(0.055, 0.24, material(socks)));
    const boot = box(0.09, 0.06, 0.2, material('#14100D'), 0, -0.27, 0.045);
    knee.add(boot);
    hip.add(knee);
    body.add(hip);
    legs.push({ hip, knee, side });
  }

  group.userData = {
    body, head, arms, legs, phase: hash(seed + 21) * 6.28,
    facing: player.team === 'azure' ? Math.PI / 2 : -Math.PI / 2, lastX: null, lastY: null,
  };
  return group;
}

function angleLerp(a, b, t) {
  let diff = (b - a) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function posePlayerModel(model, player, time, celebrate, facePoint, dive = 0) {
  const u = model.userData;
  const speed = Math.hypot(player.vx || 0, player.vy || 0);
  if (u.lastX !== null) {
    u.phase += Math.hypot(player.x - u.lastX, player.y - u.lastY) * 0.055;
  }
  u.lastX = player.x;
  u.lastY = player.y;
  const run = Math.min(1, speed / 210);
  const swing = Math.sin(u.phase) * (0.18 + run * 0.72);
  const keeper = player.role === 'keeper';

  let targetFacing = u.facing;
  if (speed > 24) targetFacing = Math.atan2(player.vx, player.vy);
  else if (facePoint) targetFacing = Math.atan2(facePoint.x - player.x, facePoint.y - player.y);
  u.facing = angleLerp(u.facing, targetFacing, 0.22);
  model.rotation.y = u.facing;

  const bounce = celebrate ? Math.abs(Math.sin(time * 7 + u.phase)) * 0.09 : Math.abs(Math.cos(u.phase)) * 0.045 * run;
  u.body.position.y = bounce + (keeper && speed < 30 ? -0.045 : 0) + Math.sin(time * 2 + u.phase) * 0.006 + (dive ? 0.14 : 0);
  u.body.rotation.x = run * 0.17;
  u.body.rotation.z = dive ? -dive * 0.95 : 0;
  u.head.rotation.y = Math.sin(time * 0.7 + u.phase) * 0.08 * (1 - run);

  for (const arm of u.arms) {
    if (dive) {
      arm.shoulder.rotation.x = -2.6;
      arm.shoulder.rotation.z = arm.side * 0.35;
      arm.elbow.rotation.x = -0.15;
    } else if (celebrate) {
      arm.shoulder.rotation.x = -0.25;
      arm.shoulder.rotation.z = arm.side * 2.75;
      arm.elbow.rotation.x = -0.25;
    } else if (keeper && speed < 60) {
      arm.shoulder.rotation.x = -0.72;
      arm.shoulder.rotation.z = arm.side * 0.62;
      arm.elbow.rotation.x = -0.35;
    } else {
      arm.shoulder.rotation.x = swing * arm.side;
      arm.shoulder.rotation.z = arm.side * (0.14 + run * 0.1);
      arm.elbow.rotation.x = -0.35 - run * 0.55;
    }
  }
  for (const leg of u.legs) {
    if (celebrate) {
      leg.hip.rotation.x = leg.side * 0.16;
      leg.knee.rotation.x = 0.22;
    } else if (keeper && speed < 60) {
      leg.hip.rotation.x = leg.side * 0.08;
      leg.hip.rotation.z = leg.side * 0.17;
      leg.knee.rotation.x = 0.38;
    } else {
      leg.hip.rotation.z = 0;
      leg.hip.rotation.x = -swing * leg.side;
      leg.knee.rotation.x = Math.max(0, -Math.cos(u.phase) * leg.side) * (0.25 + run * 0.85);
    }
  }
}
