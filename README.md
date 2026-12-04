# wordlink-chain

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yoruraven/wordlink-chain/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yoruraven/wordlink-chain/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Wordlink is an original word game that runs offline in a desktop browser: spell words on a 5×5 letter grid, but every word must hold the round's golden letter — and every word after the first must start with the last letter of the word before it. Three rounds of 75 seconds, longer words pay more, star tiles double a word, and each chained word adds a growing bonus. A 2,086-word dictionary, a hint button and a shuffle keep every round playable.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Click neighbouring tiles (or type the letters), Enter submits, Backspace undoes a tile, Esc clears. Shuffle and Hint are limited to 2 per round; a hint costs 15 points.

Screenshots in `screenshots/` are real renders of the game, staged with `?shot=start|play|chain|end&seed=1`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=k2s9sfx3&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
