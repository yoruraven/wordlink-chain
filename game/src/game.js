// Wordlink's state: screens, rounds, the chain rule, the golden letter, scoring.
// Pure logic, no DOM: the renderer reads this state, input calls these methods.
import {
  CHAIN_BONUS, GRID_SIZE, HINTS_PER_ROUND, HINT_COST, MAX_WORD, MIN_WORD,
  ROUNDS, ROUND_SECONDS, SHUFFLES_PER_ROUND, wordPoints,
} from './config.js';
import { createRandom } from './random.js';
import { dealGrid, findWord, isWord, pathIsLegal, pathWord } from './grid.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const GOLDEN_LETTERS = 'AEIOURNSTLCDPMHGBF';

// Deal grids until one holds at least one playable word under `opts`, so a
// round never opens (and a shuffle never lands) on a board with no move. After
// a few tries it keeps the last deal rather than looping forever.
function dealPlayable(random, opts) {
  let tiles = dealGrid(random);
  for (let tries = 0; tries < 10; tries += 1) {
    if (findWord(tiles, opts) !== null) return tiles;
    tiles = dealGrid(random);
  }
  return tiles;
}

// A vowel-heavy golden letter keeps every round playable; rare letters (J Q X Z)
// never become golden, so no round is starved of words.
function pickGolden(random, previous) {
  let letter = previous;
  while (letter === previous) letter = GOLDEN_LETTERS[random.int(GOLDEN_LETTERS.length)];
  return letter;
}

export function createGame(seed) {
  const random = createRandom(seed);
  const game = {
    seed,
    screen: SCREEN_TITLE,
    round: 1,
    timeLeft: ROUND_SECONDS,
    score: 0,
    wordsFound: [],
    usedWords: new Set(),
    chain: 0,
    bestChain: 0,
    longestWord: '',
    golden: 'E',
    requiredStart: null,
    tiles: [],
    path: [],
    message: 'Press START and spell your first word.',
    messageKind: '',
    shufflesLeft: SHUFFLES_PER_ROUND,
    hintsLeft: HINTS_PER_ROUND,
    hintPath: [],
    roundScores: [],
    totalWords: 0,
    rejected: 0,
    submitted: 0,
    best: 0,
    tickAcc: 0,

    start() {
      this.screen = SCREEN_PLAY;
      this.round = 1;
      this.score = 0;
      this.wordsFound = [];
      this.usedWords = new Set();
      this.chain = 0;
      this.bestChain = 0;
      this.longestWord = '';
      this.totalWords = 0;
      this.rejected = 0;
      this.submitted = 0;
      this.roundScores = [];
      this.startRound(1, null);
      return this;
    },

    startRound(round, previousGolden) {
      this.round = round;
      this.timeLeft = ROUND_SECONDS;
      this.golden = pickGolden(random, previousGolden);
      this.requiredStart = null;
      this.tiles = dealPlayable(random, { mustContain: this.golden.toLowerCase(), used: this.usedWords });
      this.path = [];
      this.hintPath = [];
      this.shufflesLeft = SHUFFLES_PER_ROUND;
      this.hintsLeft = HINTS_PER_ROUND;
      this.message = `Round ${round}: every word must hold the golden letter ${this.golden}.`;
      this.messageKind = 'info';
    },

    endRound() {
      this.roundScores.push({ round: this.round, score: this.score, words: this.totalWords });
      if (this.round >= ROUNDS) {
        this.screen = SCREEN_OVER;
        this.message = '';
        return 'over';
      }
      this.startRound(this.round + 1, this.golden);
      return 'next';
    },

    // One frame of time: the timer only runs while playing.
    tick(dt) {
      if (this.screen !== SCREEN_PLAY) return null;
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        return this.endRound();
      }
      return null;
    },

    currentWord() {
      return pathWord(this.path, this.tiles);
    },

    // Why this word cannot be submitted, or '' when it can.
    rejectReason(word) {
      if (word.length < MIN_WORD) return `Too short — words need ${MIN_WORD}+ letters.`;
      if (word.length > MAX_WORD) return `Too long — words cap at ${MAX_WORD} letters.`;
      if (!isWord(word)) return `"${word.toUpperCase()}" is not in the word list.`;
      if (this.usedWords.has(word)) return `"${word.toUpperCase()}" was already played.`;
      if (this.requiredStart !== null && word[0] !== this.requiredStart) {
        return `The chain needs a word starting with ${this.requiredStart.toUpperCase()}.`;
      }
      if (!word.includes(this.golden.toLowerCase())) {
        return `Every word must hold the golden letter ${this.golden}.`;
      }
      return '';
    },

    // Add a tile to the path: only neighbours of the last tile, and only once.
    addTile(index) {
      if (this.screen !== SCREEN_PLAY) return false;
      if (this.path.includes(index)) return false;
      if (this.path.length > 0) {
        const last = this.path[this.path.length - 1];
        const [lr, lc] = [Math.floor(last / GRID_SIZE), last % GRID_SIZE];
        const [r, c] = [Math.floor(index / GRID_SIZE), index % GRID_SIZE];
        if (Math.abs(r - lr) > 1 || Math.abs(c - lc) > 1) return false;
      }
      if (this.path.length >= MAX_WORD) return false;
      this.path.push(index);
      this.hintPath = [];
      return true;
    },

    // Type a letter: take a neighbouring tile holding it, if there is one.
    typeLetter(letter) {
      if (this.screen !== SCREEN_PLAY) return false;
      const lower = letter.toLowerCase();
      const options = this.path.length === 0
        ? this.tiles.map((_, i) => i)
        : (() => {
          const last = this.path[this.path.length - 1];
          const [lr, lc] = [Math.floor(last / GRID_SIZE), last % GRID_SIZE];
          return this.tiles.map((_, i) => i).filter((i) => {
            const [r, c] = [Math.floor(i / GRID_SIZE), i % GRID_SIZE];
            return Math.abs(r - lr) <= 1 && Math.abs(c - lc) <= 1;
          });
        })();
      const pick = options.find((i) => !this.path.includes(i)
        && this.tiles[i].letter.toLowerCase() === lower);
      if (pick === undefined) return false;
      this.path.push(pick);
      this.hintPath = [];
      return true;
    },

    backspace() {
      this.path.pop();
      return true;
    },

    clearPath() {
      this.path = [];
      this.hintPath = [];
    },

    submitWord() {
      if (this.screen !== SCREEN_PLAY) return null;
      const word = this.currentWord();
      this.submitted += 1;
      if (!pathIsLegal(this.path) || this.path.length === 0) {
        this.message = 'Pick neighbouring tiles to spell a word.';
        this.messageKind = 'bad';
        this.rejected += 1;
        this.clearPath();
        return { ok: false };
      }
      const reason = this.rejectReason(word);
      if (reason !== '') {
        this.message = reason;
        this.messageKind = 'bad';
        this.rejected += 1;
        this.chain = 0;
        this.clearPath();
        return { ok: false, reason };
      }
      const starCount = this.path.filter((i) => this.tiles[i].star).length;
      let points = wordPoints(word.length, starCount);
      const chained = this.requiredStart !== null;
      if (chained) points += CHAIN_BONUS * this.chain;
      this.score += points;
      this.chain += 1;
      this.bestChain = Math.max(this.bestChain, this.chain);
      this.totalWords += 1;
      this.usedWords.add(word);
      this.wordsFound.unshift({ word, points, round: this.round, chained, star: starCount > 0 });
      if (word.length > this.longestWord.length) this.longestWord = word;
      this.requiredStart = word[word.length - 1];
      this.message = `+${points} — ${word.toUpperCase()}${chained ? ` keeps the chain going (×${this.chain})` : ''}${starCount > 0 ? ' ★ star tile doubled it' : ''}`;
      this.messageKind = 'good';
      this.clearPath();
      return { ok: true, word, points };
    },

    shuffle() {
      if (this.screen !== SCREEN_PLAY || this.shufflesLeft <= 0) return false;
      this.shufflesLeft -= 1;
      this.tiles = dealPlayable(random, {
        startLetter: this.requiredStart,
        mustContain: this.golden.toLowerCase(),
        used: this.usedWords,
      });
      this.clearPath();
      this.message = `Grid shuffled — ${this.shufflesLeft} shuffle${this.shufflesLeft === 1 ? '' : 's'} left this round.`;
      this.messageKind = 'info';
      return true;
    },

    hint() {
      if (this.screen !== SCREEN_PLAY || this.hintsLeft <= 0) return null;
      const path = findWord(this.tiles, {
        startLetter: this.requiredStart,
        mustContain: this.golden.toLowerCase(),
        used: this.usedWords,
      });
      if (path === null) {
        this.message = 'No word fits this grid — shuffle it.';
        this.messageKind = 'bad';
        return null;
      }
      this.hintsLeft -= 1;
      this.score = Math.max(0, this.score - HINT_COST);
      this.hintPath = path;
      this.message = `Hint (−${HINT_COST} pts): ${pathWord(path, this.tiles).toUpperCase()} is on the board — tap its numbered tiles in order.`;
      this.messageKind = 'info';
      return path;
    },

    accuracy() {
      if (this.submitted === 0) return 100;
      return Math.round(((this.submitted - this.rejected) / this.submitted) * 100);
    },
  };
  game.tiles = dealGrid(random);
  return game;
}
