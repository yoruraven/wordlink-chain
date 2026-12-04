// The letter grid: dealing tiles, adjacency, path rules, and the word search the
// hint button and the screenshot autopilot share.
import { GRID_SIZE, LETTER_BAG, STAR_TILES_PER_GRID } from './config.js';
import { WORDS } from './words.js';

export const DICTIONARY = new Set(WORDS.trim().split(/\s+/));
const PREFIXES = new Set();
for (const word of DICTIONARY) {
  for (let i = 1; i < word.length; i += 1) PREFIXES.add(word.slice(0, i));
}

export function isWord(text) {
  return DICTIONARY.has(text);
}

export function indexOf(row, col) {
  return row * GRID_SIZE + col;
}

export function rowCol(index) {
  return [Math.floor(index / GRID_SIZE), index % GRID_SIZE];
}

export function neighbours(index) {
  const [row, col] = rowCol(index);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) out.push(indexOf(r, c));
    }
  }
  return out;
}

// Deal a fresh grid: letters from the weighted bag, star tiles on distinct cells.
export function dealGrid(random) {
  const letters = [];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    letters.push(LETTER_BAG[random.int(LETTER_BAG.length)]);
  }
  const stars = new Set();
  while (stars.size < STAR_TILES_PER_GRID) stars.add(random.int(letters.length));
  return letters.map((letter, i) => ({ letter, star: stars.has(i) }));
}

// A path is legal when every step moves to a neighbouring, unused tile.
export function pathIsLegal(path) {
  const seen = new Set();
  for (let i = 0; i < path.length; i += 1) {
    if (seen.has(path[i])) return false;
    seen.add(path[i]);
    if (i > 0 && !neighbours(path[i - 1]).includes(path[i])) return false;
  }
  return true;
}

export function pathWord(path, tiles) {
  return path.map((i) => tiles[i].letter.toLowerCase()).join('');
}

// Depth-first search for a playable word on this grid: one that starts with
// `startLetter` (or any letter when null), contains `mustContain` (or any word
// when null), is not in `used`, and is at least `minLength` long. Returns the
// path, or null when the grid holds no such word.
export function findWord(tiles, { startLetter = null, mustContain = null, used = new Set(), minLength = 3 }) {
  const visited = new Array(tiles.length).fill(false);
  const path = [];
  function dfs(word) {
    if (word.length >= minLength && (startLetter === null || word[0] === startLetter)
      && (mustContain === null || word.includes(mustContain)) && !used.has(word) && isWord(word)) {
      return [...path];
    }
    if (word.length >= 8 || !PREFIXES.has(word)) return null;
    const last = path[path.length - 1];
    for (const next of neighbours(last)) {
      if (visited[next]) continue;
      visited[next] = true;
      path.push(next);
      const found = dfs(word + tiles[next].letter.toLowerCase());
      if (found) return found;
      path.pop();
      visited[next] = false;
    }
    return null;
  }
  for (let start = 0; start < tiles.length; start += 1) {
    const first = tiles[start].letter.toLowerCase();
    if (startLetter !== null && first !== startLetter) continue;
    visited[start] = true;
    path.push(start);
    const found = dfs(first);
    if (found) return found;
    path.pop();
    visited[start] = false;
  }
  return null;
}
