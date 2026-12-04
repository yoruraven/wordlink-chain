// The renderer: builds the tile buttons once, then paints the whole state —
// score, timer, golden letter, chain letter, found words, messages — every frame.
import { GRID_SIZE, ROUND_SECONDS, ROUNDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

function el(id) {
  return document.getElementById(id);
}

export function createRenderer(game) {
  const gridEl = el('grid');
  const tiles = [];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    button.dataset.index = String(i);
    gridEl.appendChild(button);
    tiles.push(button);
  }

  const roundDots = [];
  const roundsEl = el('rounds');
  for (let r = 1; r <= ROUNDS; r += 1) {
    const dot = document.createElement('span');
    dot.className = 'round-dot';
    dot.textContent = String(r);
    roundsEl.appendChild(dot);
    roundDots.push(dot);
  }

  let lastFoundKey = '';
  let lastMessage = '';

  function draw() {
    const g = game;
    el('stat-score').textContent = String(g.score);
    el('stat-words').textContent = String(g.totalWords);
    el('stat-chain').textContent = `×${g.chain}`;
    el('stat-best').textContent = String(Math.max(g.best, g.score));
    el('round-num').textContent = String(g.round);
    el('timer-text').textContent = `${Math.ceil(g.timeLeft)}s`;
    const fill = el('timer-fill');
    fill.style.width = `${Math.max(0, (g.timeLeft / ROUND_SECONDS) * 100)}%`;
    fill.classList.toggle('low', g.timeLeft <= 10);
    roundDots.forEach((dot, i) => {
      dot.classList.toggle('now', g.screen === SCREEN_PLAY && i + 1 === g.round);
      dot.classList.toggle('done', i + 1 < g.round || g.screen === SCREEN_OVER);
    });

    const word = g.currentWord();
    const wordEl = el('current-word');
    wordEl.textContent = word === '' ? '— pick tiles —' : word.toUpperCase();
    wordEl.classList.toggle('empty', word === '');

    g.tiles.forEach((tile, i) => {
      const button = tiles[i];
      button.textContent = tile.letter;
      button.classList.toggle('star', tile.star);
      button.classList.toggle('picked', g.path.includes(i));
      button.classList.toggle('hint', g.hintPath.includes(i));
      button.dataset.hintOrder = g.hintPath.includes(i) ? String(g.hintPath.indexOf(i) + 1) : '';
    });

    el('golden-letter').textContent = g.golden;
    el('chain-letter').textContent = g.requiredStart === null
      ? 'ANY LETTER' : g.requiredStart.toUpperCase();
    el('chain-note').textContent = g.requiredStart === null
      ? 'First word is free — then each word starts with the last letter of the one before it.'
      : `Your last word ended in ${g.requiredStart.toUpperCase()} — the next one must start there.`;

    const messageEl = el('message');
    if (g.message !== lastMessage) {
      messageEl.textContent = g.message;
      messageEl.className = `message ${g.messageKind}`;
      lastMessage = g.message;
    }

    el('shuffle-left').textContent = `(${g.shufflesLeft})`;
    el('hint-left').textContent = `(${g.hintsLeft})`;
    el('btn-shuffle').disabled = g.screen !== SCREEN_PLAY || g.shufflesLeft <= 0;
    el('btn-hint').disabled = g.screen !== SCREEN_PLAY || g.hintsLeft <= 0;
    el('btn-submit').disabled = g.screen !== SCREEN_PLAY || g.path.length === 0;
    el('btn-clear').disabled = g.screen !== SCREEN_PLAY || g.path.length === 0;

    const key = g.wordsFound.map((w) => w.word).join('|');
    if (key !== lastFoundKey) {
      lastFoundKey = key;
      const list = el('found-list');
      list.innerHTML = '';
      if (g.wordsFound.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'No words yet — spell one!';
        list.appendChild(li);
      } else {
        for (const found of g.wordsFound.slice(0, 8)) {
          const li = document.createElement('li');
          const w = document.createElement('span');
          w.className = 'w';
          w.textContent = found.word;
          const p = document.createElement('span');
          p.className = 'p';
          p.textContent = `+${found.points}${found.chained ? ' ·chain' : ''}${found.star ? ' ★' : ''}`;
          li.append(w, p);
          list.appendChild(li);
        }
      }
    }

    el('title-screen').classList.toggle('hidden', g.screen !== SCREEN_TITLE);
    el('over-screen').classList.toggle('hidden', g.screen !== SCREEN_OVER);
    el('title-best').textContent = String(g.best);
    if (g.screen === SCREEN_OVER) {
      el('final-score').textContent = String(g.score);
      el('final-words').textContent = String(g.totalWords);
      el('final-longest').textContent = g.longestWord === '' ? '—' : g.longestWord.toUpperCase();
      el('final-chain').textContent = `×${g.bestChain}`;
      el('final-accuracy').textContent =
        `Accuracy: ${g.accuracy()}% · ${g.submitted} tries, ${g.rejected} rejected · Best score: ${Math.max(g.best, g.score)}`;
    }
    el('status').textContent = g.message;
  }

  return { draw, tiles };
}
