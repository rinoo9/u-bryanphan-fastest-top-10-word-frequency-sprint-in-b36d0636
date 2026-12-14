# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rinoo9/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rinoo9/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty above: find the ten most frequent words in a
text and write them with their counts, as fast as possible.

## How it works

`main.ts` (plain JavaScript, Node.js standard library only) reads the single
input file from `MAKEFUN_INPUT_DIR` (falling back to `/input`) as one raw
Buffer and scans it byte by byte. Each run of `a-z` is a word; everything
else is separator whitespace. Words are hashed incrementally during the
scan and counted in a custom open-addressing hash table backed by typed
arrays (start offset, length, count, hash per slot).

A slot only counts as the same word when the length, the hash, and every
byte agree, so different words that collide under the hash — including
crafted collision pairs — are never merged, and words like `constructor`
count correctly. Counts are 32-bit, words of any length work, and the table
doubles if the load factor ever gets high.

The answer is selected without sorting every distinct word: each distinct
word is insertion-ranked into a list of at most ten, ordered by count
descending and then by ascending byte order for ties, so ties at the tenth
place resolve exactly as specified. The result is written to the matching
`.out` file in `MAKEFUN_OUTPUT_DIR` (falling back to `/output`).

## Run

```sh
node main.ts
```

with `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` set, or with the input
mounted at `/input` and the answer expected at `/output`.

## License

MIT — see [LICENSE](LICENSE).
