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
    ctx.fillRect(0, 0, 256, style === 3 ? 42 : 54);
    ctx.beginPath();
    ctx.ellipse(64, 58, 48, style === 1 ? 26 : 17, 0, 0, Math.PI * 2);
    ctx.fill();
    if (style !== 2) ctx.fillRect(150, 42, 106, style === 0 ? 82 : 48);
    if (style === 1) {
      ctx.beginPath();
      ctx.ellipse(64, 42, 31, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(22, 132, 9, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(106, 132, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hair;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(34, 104);
    ctx.lineTo(56, 100);
    ctx.moveTo(72, 100);
    ctx.lineTo(94, 104);
    ctx.stroke();
    for (const x of [47, 81]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(x, 120, 11.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1B120B';
      ctx.beginPath();
      ctx.arc(x, 120, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,45,20,0.65)';
    ctx.lineWidth = 5;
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
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 154, 15, 0.25, Math.PI - 0.25);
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
    new THREE.BoxGeometry(0.45, 0.46, 0.27),
    [sideKit, sideKit, shirtMat, shortsMat, front, back],
  );
  torso.position.y = 0.86;
  torso.castShadow = true;
  body.add(torso);
  body.add(box(0.46, 0.22, 0.29, shortsMat, 0, 0.58, 0));

  const head = new THREE.Group();
  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 28, 20),
    new THREE.MeshLambertMaterial({ map: faceTexture(seed, skin, hair) }),
  );
  skull.scale.set(0.94, 1.08, 0.98);
  skull.castShadow = true;
  head.add(skull);
  const hairStyle = Math.floor(hash(seed + 5) * 4);
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.213, 28, 14, 0, Math.PI * 2, 0, Math.PI * (hairStyle === 2 ? 0.3 : 0.4)),
    material(hair),
  );
  hairCap.scale.set(0.96, 1.02, 1);
  hairCap.position.set(0, 0.032, -0.02);
  hairCap.rotation.x = hairStyle === 1 ? -0.3 : -0.14;
  head.add(hairCap);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skinMat);
    ear.scale.set(0.55, 1, 0.75);
    ear.position.set(side * 0.19, -0.015, 0.01);
    head.add(ear);
  }
  head.position.y = 1.28;
  body.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.13, 12), skinMat);
  neck.position.y = 1.07;
  body.add(neck);

  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 10), shirtMat);
    pad.position.set(side * 0.24, 1.04, 0);
    body.add(pad);
  }
  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 1.02, 0);
    shoulder.add(limb(0.078, 0.19, shirtMat));
    const elbow = new THREE.Group();
    elbow.position.y = -0.19;
    elbow.add(limb(0.06, 0.22, skinMat));
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(keeper ? 0.088 : 0.064, 12, 10),
      keeper ? material('#FACC15') : skinMat,
    );
    hand.position.y = -0.26;
    elbow.add(hand);
    shoulder.add(elbow);
    shoulder.rotation.z = side * 0.14;
    body.add(shoulder);
    arms.push({ shoulder, elbow, side });
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, 0.56, 0);
    hip.add(limb(0.092, 0.26, skinMat));
    const knee = new THREE.Group();
    knee.position.y = -0.26;
    knee.add(limb(0.068, 0.26, material(socks)));
    const boot = box(0.105, 0.07, 0.24, material('#14100D'), 0, -0.29, 0.055);
    knee.add(boot);
    hip.add(knee);
    body.add(hip);
    legs.push({ hip, knee, side });
  }

  group.userData = {
    body, head, arms, legs, phase: hash(seed + 21) * 6.28,
    facing: player.team === 'azure' ? Math.PI / 2 : -Math.PI / 2, lastX: null, lastY: null, lastTime: null, pose: null,
  };
  return group;
}

function angleLerp(a, b, t) {
  let diff = (b - a) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function smooth(current, target, alpha) {
  return current + (target - current) * alpha;
}

function kickCurve(progress, power) {
  if (progress < 0.24) return -0.95 * power * (progress / 0.24);
  if (progress < 0.52) return -0.95 * power + (2.15 * power) * ((progress - 0.24) / 0.28);
  return 1.2 * power * (1 - (progress - 0.52) / 0.48);
}

export function posePlayerModel(model, player, time, celebrate, facePoint, dive = 0, context = {}) {
  const u = model.userData;
  const speed = Math.hypot(player.vx || 0, player.vy || 0);
  const dt = u.lastTime === null ? 1 / 60 : Math.min(0.05, Math.max(0.001, time - u.lastTime));
  u.lastTime = time;
  if (u.lastX !== null) {
    u.phase += Math.hypot(player.x - u.lastX, player.y - u.lastY) * (context.hasBall ? 0.068 : 0.058);
  }
  u.lastX = player.x;
  u.lastY = player.y;
  const run = Math.min(1, speed / 285);
  const jog = Math.min(1, speed / 190);
  const swing = Math.sin(u.phase) * (0.08 + jog * 0.52 + run * 0.34);
  const keeper = player.role === 'keeper';
  const action = player.action || 'idle';
  const progress = player.actionDuration > 0 ? Math.min(1, (player.actionTime || 0) / player.actionDuration) : 0;
  const power = Math.max(0.35, player.actionPower || 0.6);

  let targetFacing = u.facing;
  if (action === 'slide' || action === 'tackle' || action === 'shot' || action === 'pass' || action === 'through') {
    targetFacing = Math.atan2(player.actionDirX || 0, player.actionDirY || 0);
  } else if (speed > 24) targetFacing = Math.atan2(player.vx, player.vy);
  else if (facePoint) targetFacing = Math.atan2(facePoint.x - player.x, facePoint.y - player.y);
  u.facing = angleLerp(u.facing, targetFacing, 1 - Math.exp(-dt * 13));
  model.rotation.y = u.facing;

  const target = {
    bodyY: Math.abs(Math.cos(u.phase)) * (0.018 + run * 0.05) + Math.sin(time * 2 + u.phase) * 0.006,
    bodyPitch: run * 0.2,
    bodyRoll: Math.sin(u.phase) * run * 0.045,
    headYaw: Math.max(-0.85, Math.min(0.85, -0.58 * Math.atan2(Math.sin(u.facing), Math.cos(u.facing))))
      + Math.sin(time * 0.7 + u.phase) * 0.06 * (1 - run),
    arms: u.arms.map((arm) => ({
      shoulderX: swing * arm.side * (context.hasBall ? 0.72 : 1),
      shoulderZ: arm.side * (0.16 + run * 0.12),
      elbowX: -0.28 - run * 0.62,
    })),
    legs: u.legs.map((leg) => ({
      hipX: -swing * leg.side,
      hipZ: 0,
      kneeX: Math.max(0, -Math.cos(u.phase) * leg.side) * (0.18 + jog * 0.48 + run * 0.55),
    })),
  };

  if (speed < 18 && !celebrate && action === 'idle') {
    target.bodyY = Math.sin(time * 2.1 + u.phase) * 0.008;
    target.bodyPitch = 0.025;
    target.arms.forEach((arm, i) => {
      arm.shoulderX = Math.sin(time * 1.7 + u.phase + i) * 0.05;
      arm.shoulderZ = u.arms[i].side * 0.18;
      arm.elbowX = -0.22;
    });
    target.legs.forEach((leg, i) => {
      leg.hipX = u.legs[i].side * 0.035;
      leg.hipZ = u.legs[i].side * 0.035;
      leg.kneeX = 0.07;
    });
  }
  if (keeper && speed < 70 && action === 'idle') {
    target.bodyY = -0.055 + Math.sin(time * 3.2 + u.phase) * 0.012;
    target.bodyPitch = 0.24;
    target.arms.forEach((arm, i) => {
      arm.shoulderX = -0.78;
      arm.shoulderZ = u.arms[i].side * 0.58;
      arm.elbowX = -0.38;
    });
    target.legs.forEach((leg, i) => {
      leg.hipX = u.legs[i].side * 0.08;
      leg.hipZ = u.legs[i].side * 0.19;
      leg.kneeX = 0.42;
    });
  }
  if (context.charging || action === 'charge') {
    const charge = Math.max(0.15, context.charge || player.actionPower || 0.3);
    target.bodyY = -0.025;
    target.bodyPitch = 0.12 + charge * 0.1;
    target.bodyRoll = -0.14 - charge * 0.16;
    target.legs[1].hipX = 0.45 + charge * 0.72;
    target.legs[1].kneeX = 0.55 + charge * 0.75;
    target.legs[0].hipX = -0.18;
    target.legs[0].kneeX = 0.28;
    target.arms[0].shoulderX = -0.65;
    target.arms[1].shoulderX = 0.55;
  }
  if (action === 'pass' || action === 'through' || action === 'shot') {
    const kick = kickCurve(progress, action === 'shot' ? 0.75 + power * 0.55 : 0.55 + power * 0.35);
    target.bodyY = Math.sin(progress * Math.PI) * 0.035;
    target.bodyPitch = 0.16 + Math.max(0, kick) * 0.13;
    target.bodyRoll = -kick * 0.14;
    target.legs[1].hipX = -kick;
    target.legs[1].kneeX = progress < 0.24 ? 0.85 : Math.max(0.08, 0.85 - progress * 1.15);
    target.legs[0].hipX = kick * 0.24;
    target.legs[0].kneeX = 0.24;
    target.arms[0].shoulderX = -kick * 0.55;
    target.arms[1].shoulderX = kick * 0.45;
    target.arms.forEach((arm, i) => { arm.shoulderZ = u.arms[i].side * 0.34; });
  }
  if (action === 'tackle') {
    const lunge = Math.sin(progress * Math.PI);
    target.bodyY = -0.09 * lunge;
    target.bodyPitch = 0.18 + lunge * 0.34;
    target.legs[1].hipX = -0.95 * lunge;
    target.legs[1].kneeX = 0.12;
    target.legs[0].hipX = 0.55 * lunge;
    target.legs[0].kneeX = 0.72 * lunge;
    target.arms.forEach((arm, i) => {
      arm.shoulderX = 0.55 * lunge;
      arm.shoulderZ = u.arms[i].side * (0.24 + lunge * 0.28);
    });
  }
  if (action === 'slide') {
    const down = Math.min(1, progress / 0.22) * (progress > 0.78 ? Math.max(0, 1 - (progress - 0.78) / 0.22) : 1);
    target.bodyY = -0.42 * down;
    target.bodyPitch = -0.62 * down;
    target.bodyRoll = 0.22 * down;
    target.legs[1].hipX = -1.42 * down;
    target.legs[1].kneeX = 0.05;
    target.legs[0].hipX = -0.72 * down;
    target.legs[0].hipZ = -0.34 * down;
    target.legs[0].kneeX = 0.92 * down;
    target.arms[0].shoulderX = 0.85 * down;
    target.arms[0].shoulderZ = -0.72 * down;
    target.arms[1].shoulderX = -0.35 * down;
    target.arms[1].shoulderZ = 0.58 * down;
  }
  if ((player.recoverTimer || 0) > 0 && action === 'idle') {
    const recover = Math.min(1, player.recoverTimer / 0.45);
    target.bodyY = -0.13 * recover;
    target.bodyPitch = 0.34 * recover;
    target.legs.forEach((leg) => { leg.kneeX = Math.max(leg.kneeX, 0.52 * recover); });
    target.arms.forEach((arm) => { arm.shoulderX += 0.35 * recover; });
  }
  if (dive || action === 'keeperDive' || action === 'keeperCatch') {
    const side = dive || Math.sign(player.actionDirY || 1) || 1;
    target.bodyY = 0.13;
    target.bodyPitch = 0.08;
    target.bodyRoll = -side * 0.92;
    target.arms.forEach((arm, i) => {
      arm.shoulderX = -2.55;
      arm.shoulderZ = u.arms[i].side * 0.34;
      arm.elbowX = -0.12;
    });
    target.legs.forEach((leg, i) => {
      leg.hipX = u.legs[i].side * 0.28;
      leg.hipZ = u.legs[i].side * 0.22;
      leg.kneeX = 0.3;
    });
  }
  if (celebrate) {
    target.bodyY = Math.abs(Math.sin(time * 7 + u.phase)) * 0.1;
    target.bodyPitch = -0.06;
    target.bodyRoll = Math.sin(time * 5 + u.phase) * 0.08;
    target.arms.forEach((arm, i) => {
      arm.shoulderX = -0.28 + Math.sin(time * 8 + i) * 0.16;
      arm.shoulderZ = u.arms[i].side * 2.72;
      arm.elbowX = -0.22;
    });
    target.legs.forEach((leg, i) => {
      leg.hipX = u.legs[i].side * 0.18;
      leg.hipZ = u.legs[i].side * 0.12;
      leg.kneeX = 0.24;
    });
  }

  if (!u.pose) u.pose = JSON.parse(JSON.stringify(target));
  const alpha = 1 - Math.exp(-dt * (action === 'slide' || action === 'shot' ? 22 : 15));
  const pose = u.pose;
  pose.bodyY = smooth(pose.bodyY, target.bodyY, alpha);
  pose.bodyPitch = smooth(pose.bodyPitch, target.bodyPitch, alpha);
  pose.bodyRoll = smooth(pose.bodyRoll, target.bodyRoll, alpha);
  pose.headYaw = smooth(pose.headYaw, target.headYaw, alpha);
  pose.arms.forEach((arm, i) => {
    arm.shoulderX = smooth(arm.shoulderX, target.arms[i].shoulderX, alpha);
    arm.shoulderZ = smooth(arm.shoulderZ, target.arms[i].shoulderZ, alpha);
    arm.elbowX = smooth(arm.elbowX, target.arms[i].elbowX, alpha);
  });
  pose.legs.forEach((leg, i) => {
    leg.hipX = smooth(leg.hipX, target.legs[i].hipX, alpha);
    leg.hipZ = smooth(leg.hipZ, target.legs[i].hipZ, alpha);
    leg.kneeX = smooth(leg.kneeX, target.legs[i].kneeX, alpha);
  });

  u.body.position.y = pose.bodyY;
  u.body.rotation.x = pose.bodyPitch;
  u.body.rotation.z = pose.bodyRoll;
  u.head.rotation.y = pose.headYaw;
  u.arms.forEach((arm, i) => {
    arm.shoulder.rotation.x = pose.arms[i].shoulderX;
    arm.shoulder.rotation.z = pose.arms[i].shoulderZ;
    arm.elbow.rotation.x = pose.arms[i].elbowX;
  });
  u.legs.forEach((leg, i) => {
    leg.hip.rotation.x = pose.legs[i].hipX;
    leg.hip.rotation.z = pose.legs[i].hipZ;
    leg.knee.rotation.x = pose.legs[i].kneeX;
  });
}
