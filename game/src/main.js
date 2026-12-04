// Boot and the one loop: the timer ticks in real time while playing, the renderer
// paints every frame. ?seed=N fixes the grids. ?shot=start|play|chain|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createGame } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { sound } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(seed);
const renderer = createRenderer(game);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

game.best = readBest();
let startedOnce = false;

function onStart() {
  if (startedOnce && game.screen === SCREEN_TITLE) {
    // Back from the how-to panel mid-game: resume, do not restart.
    game.screen = SCREEN_PLAY;
    return;
  }
  startedOnce = true;
  game.start();
  sound.round();
}

function onAgain() {
  startedOnce = true;
  game.start();
  sound.round();
}

createInput(game, renderer, onStart, onAgain);

if (shot !== null) {
  const scene = stageShot(shot, game);
  let painted = 0;
  (function paint() {
    renderer.draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  let last = performance.now();
  let savedOver = false;
  (function loop(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    const event = game.tick(dt);
    if (event === 'next') sound.round();
    if (event === 'over') {
      sound.over();
      if (!savedOver) {
        savedOver = true;
        if (game.score > game.best) {
          game.best = game.score;
          saveBest(game.best);
        }
      }
    } else if (game.screen !== SCREEN_OVER) {
      savedOver = false;
    }
    renderer.draw();
    requestAnimationFrame(loop);
  })(last);
}
