// Fixed 1/60 steps keep physics identical at any refresh rate. ?shot= stages a screenshot scene, ?seed= fixes randomness, ?clock= shortens the match.
import { MATCH_SECONDS, PITCH, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const clockParam = Number.parseInt(params.get('clock') ?? '', 10);
const matchSeconds = Number.isInteger(clockParam) && clockParam > 0 ? clockParam : MATCH_SECONDS;

const canvas = document.getElementById('game');
const sceneCanvas = document.getElementById('scene');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random, matchSeconds);
world.random = random;
const renderer = createRenderer(sceneCanvas, canvas);
const input = createInput(canvas);
const audio = createAudio();

world.setEventHandler((event, value) => {
  if (event === 'kick') audio.kick(value || 0.5);
  if (event === 'bounce' || event === 'post') audio.bounce();
  if (event === 'tackle') audio.kick(0.2);
  if (event === 'whistle') audio.whistle(value || 1);
  if (event === 'goal') audio.cheer();
  if (event === 'fulltime') audio.whistle(3);
  if (event === 'click') audio.click();
});

function fitView() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const offsetX = (window.innerWidth - VIEW.width * scale) / 2;
  const offsetY = (window.innerHeight - VIEW.height * scale) / 2;
  for (const layer of [sceneCanvas, canvas]) {
    layer.style.width = `${VIEW.width * scale}px`;
    layer.style.height = `${VIEW.height * scale}px`;
    layer.style.left = `${offsetX}px`;
    layer.style.top = `${offsetY}px`;
  }
  input.setView(scale, offsetX, offsetY);
}
window.addEventListener('resize', fitView);
fitView();

function announce(text) {
  status.textContent = text;
}

function runShot(name) {
  const scene = stageShot(name, world);
  if (name === 'play') {
    input.mouse.x = PITCH.x + PITCH.width - 40;
    input.mouse.y = PITCH.y + PITCH.height / 2 - 20;
  }
  let painted = 0;
  function paint() {
    renderer.draw(world.state, input.mouse, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    const actions = input.takeActions();
    audio.unlock();
    if (actions.has(ACTION_CONFIRM) && world.state.screen === 'title') {
      announce('Kick off. Azure City against Ember United.');
    }
    if (actions.has(ACTION_MUTE)) {
      const muted = audio.toggleMute();
      world.state.muted = muted;
    }
    while (accumulator >= STEP) {
      world.step(STEP, input, actions);
      actions.clear();
      accumulator -= STEP;
    }
    renderer.draw(world.state, input.mouse, world.state.screen);
    const state = world.state;
    if (state.screen === 'fulltime') {
      announce(`Full time. Azure City ${state.score.azure}, Ember United ${state.score.ember}. Press R to play again.`);
    }
  }
  requestAnimationFrame(frame);
}

window.__game = { world, state: world.state, input };

if (shot) runShot(shot);
else runGame();
