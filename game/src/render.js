import { createScene } from './scene3d.js';
import { createHud } from './hud.js';

export function createRenderer(sceneCanvas, hudCanvas) {
  const scene = createScene(sceneCanvas);
  const hud = createHud(hudCanvas);
  return {
    draw(state, mouse, screen) {
      scene.sync(state, screen);
      hud.draw(state, mouse, screen, scene.project);
    },
  };
}
