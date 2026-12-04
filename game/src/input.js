// Input: mouse clicks on tiles, typing letters to pick matching neighbours,
// Enter to submit, Backspace to undo a tile, Esc to clear the word.
import { sound } from './sound.js';

export function createInput(game, renderer, onStart, onAgain) {
  const grid = document.getElementById('grid');
  let mouseDown = false;

  function pick(index) {
    if (game.addTile(index)) sound.tile();
  }

  grid.addEventListener('pointerdown', (event) => {
    const target = event.target.closest('.tile');
    if (!target) return;
    mouseDown = true;
    pick(Number(target.dataset.index));
  });
  grid.addEventListener('pointerover', (event) => {
    if (!mouseDown) return;
    const target = event.target.closest('.tile');
    if (!target) return;
    pick(Number(target.dataset.index));
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  function submit() {
    const result = game.submitWord();
    if (result === null) return;
    if (result.ok) sound.word(game.chain);
    else {
      sound.reject();
      for (const tile of renderer.tiles) tile.classList.add('shake');
      window.setTimeout(() => {
        for (const tile of renderer.tiles) tile.classList.remove('shake');
      }, 320);
    }
  }

  document.getElementById('btn-submit').addEventListener('click', submit);
  document.getElementById('btn-clear').addEventListener('click', () => game.clearPath());
  document.getElementById('btn-shuffle').addEventListener('click', () => {
    if (game.shuffle()) sound.round();
  });
  document.getElementById('btn-hint').addEventListener('click', () => { game.hint(); });
  document.getElementById('btn-start').addEventListener('click', onStart);
  document.getElementById('btn-again').addEventListener('click', onAgain);

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen !== 'play') {
      if ((event.key === 'Enter' || event.key === ' ') && game.screen === 'title') {
        event.preventDefault();
        onStart();
      }
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      if (game.typeLetter(event.key)) sound.tile();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      game.backspace();
    } else if (event.key === 'Escape') {
      game.clearPath();
    }
  });
}
