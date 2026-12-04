// Wordlink: every number that shapes a game lives here, so tuning is one edit.
// 3 rounds, 75 seconds each. A word needs 3+ letters, must start with the last
// letter of the previous word (the chain), and must contain the round's golden letter.
export const GRID_SIZE = 5;
export const ROUNDS = 3;
export const ROUND_SECONDS = 75;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const STAR_TILES_PER_GRID = 3;
export const SHUFFLES_PER_ROUND = 3;
export const HINTS_PER_ROUND = 2;
export const HINT_COST = 15;
export const CHAIN_BONUS = 5;
export const BEST_KEY = 'wordlink-best';
export const STORAGE_ROUNDS = 'wordlink-rounds';

// Letter frequencies for dealing tiles: common letters show up more often.
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

// Points for a word of each length: longer words pay more than linearly.
export function wordPoints(length, starCount) {
  const base = [0, 0, 0, 10, 18, 30, 46, 66, 90][length] ?? 90 + (length - 8) * 30;
  return base * (starCount > 0 ? 2 : 1);
}
