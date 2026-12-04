// The screenshot scenes behind ?shot=start|play|chain|end. Each one plays the
// real rules forward from a fresh game with the same seed, steered by the same
// word search the hint button uses, so every frame is what a short game really
// looks like and the same seed always gives the same frame.
import { CHAIN_BONUS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import { findWord, pathWord } from './grid.js';

// Play one valid word from the current grid (shuffling when the grid holds none).
function playWord(game) {
  for (let tries = 0; tries < 8; tries += 1) {
    const path = findWord(game.tiles, {
      startLetter: game.requiredStart,
      mustContain: game.golden.toLowerCase(),
      used: game.usedWords,
    });
    if (path !== null) {
      for (const index of path) game.addTile(index);
      return game.submitWord();
    }
    game.shuffle();
  }
  return null;
}

// Leave a word half-spelled on the board so the shot shows the word in progress.
// Prefers a legal next word; falls back to any word the grid holds.
function startWord(game) {
  const tries = [
    { startLetter: game.requiredStart, mustContain: game.golden.toLowerCase(), used: game.usedWords },
    { startLetter: game.requiredStart, mustContain: null, used: game.usedWords },
    { startLetter: null, mustContain: null, used: new Set() },
  ];
  for (const opts of tries) {
    const path = findWord(game.tiles, opts);
    if (path === null) continue;
    for (const index of path.slice(0, Math.min(3, path.length - 1))) game.addTile(index);
    return true;
  }
  return false;
}

// Run the clock out for this round and move on.
function expireRound(game) {
  game.timeLeft = 0;
  return game.tick(0.01);
}

export function stageShot(name, game) {
  if (name === 'play' || name === 'chain') {
    game.start();
    const words = name === 'chain' ? 5 : 3;
    for (let i = 0; i < words; i += 1) playWord(game);
    startWord(game);
    game.timeLeft = name === 'chain' ? 41 : 52;
    game.message = name === 'chain'
      ? `Chain ×${game.chain} — keep it going, every word adds +${CHAIN_BONUS * game.chain}.`
      : `+${game.score} so far — the chain wants a word starting with ${game.requiredStart?.toUpperCase() ?? 'any letter'}.`;
    game.messageKind = 'good';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    game.start();
    playWord(game);
    playWord(game);
    playWord(game);
    expireRound(game);
    playWord(game);
    playWord(game);
    expireRound(game);
    playWord(game);
    expireRound(game);
    if (game.screen !== SCREEN_OVER) {
      // A stubborn round: expire until the game is over.
      for (let i = 0; i < 4 && game.screen !== SCREEN_OVER; i += 1) expireRound(game);
    }
    return { screen: SCREEN_OVER };
  }
  game.screen = SCREEN_TITLE;
  game.message = 'Press START and spell your first word.';
  game.messageKind = 'info';
  return { screen: SCREEN_TITLE };
}
