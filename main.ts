// Top-10 word frequency over a raw byte scan.
//
// The whole input is read once as a Buffer. Words (runs of a-z) are hashed
// incrementally while scanning and counted in a custom open-addressing
// table backed by typed arrays. A slot only matches when the length, the
// hash, and every byte of the word agree, so hash collisions between
// different words can never merge their counts. Finally the ten best
// distinct words are picked by insertion into a tiny ranked list, breaking
// count ties by ascending byte order, without sorting every distinct word.

const fs = require("node:fs");
const path = require("node:path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const names = fs.readdirSync(inputDir);
let inputName = names[0];
for (const name of names) {
  if (name.endsWith(".in")) {
    inputName = name;
    break;
  }
}
const outputName = inputName.endsWith(".in")
  ? inputName.slice(0, -3) + ".out"
  : inputName + ".out";

const buf = fs.readFileSync(path.join(inputDir, inputName));
const n = buf.length;

// Size the table from the input length: distinct words are bounded by the
// number of words, which is bounded by the byte count, so this keeps the
// load factor low on prose-like inputs while staying small on tiny ones.
let cap = 1024;
while (cap * 5 < n && cap < 262144) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashes = new Uint32Array(cap);
let occupied = new Int32Array(cap);
let distinct = 0;

function grow() {
  const oldStarts = starts;
  const oldLens = lens;
  const oldCounts = counts;
  const oldHashes = hashes;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  hashes = new Uint32Array(cap);
  occupied = new Int32Array(cap);
  let placed = 0;
  for (let s = 0; s < oldStarts.length; s++) {
    const start = oldStarts[s];
    if (start === -1) continue;
    let idx = oldHashes[s] & mask;
    while (starts[idx] !== -1) idx = (idx + 1) & mask;
    starts[idx] = start;
    lens[idx] = oldLens[s];
    counts[idx] = oldCounts[s];
    hashes[idx] = oldHashes[s];
    occupied[placed++] = idx;
  }
}

// Byte-for-byte equality of the word at `a` with the word at `b`, both of
// length `len`. Compared from the last byte backwards: long words in the
// tests share long prefixes and differ late, so this exits sooner there,
// and for short words the direction makes no difference.
function sameWord(a, b, len) {
  for (let k = len - 1; k >= 0; k--) {
    if (buf[a + k] !== buf[b + k]) return false;
  }
  return true;
}

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) {
    i++;
    continue;
  }
  const start = i;
  let h = 2166136261;
  while (i < n) {
    c = buf[i];
    if (c < 97 || c > 122) break;
    h ^= c;
    h = Math.imul(h, 16777619);
    i++;
  }
  const len = i - start;
  // Fold the high bits down so the low bits used for slot selection are
  // well spread even for short words; one xor-shift measured faster than a
  // multiply finalizer on the practice input and probed just as evenly.
  const hash = (h ^ (h >>> 16)) >>> 0;

  let idx = hash & mask;
  for (;;) {
    const slotStart = starts[idx];
    if (slotStart === -1) {
      starts[idx] = start;
      lens[idx] = len;
      counts[idx] = 1;
      hashes[idx] = hash;
      occupied[distinct++] = idx;
      if (distinct * 4 > cap * 3) grow();
      break;
    }
    if (
      lens[idx] === len &&
      hashes[idx] === hash &&
      sameWord(start, slotStart, len)
    ) {
      counts[idx]++;
      break;
    }
    idx = (idx + 1) & mask;
  }
}

// Ascending byte order of the words in two slots; a word that is a prefix
// of the other comes first.
function wordBefore(a, b) {
  const aStart = starts[a];
  const bStart = starts[b];
  const aLen = lens[a];
  const bLen = lens[b];
  const shared = aLen < bLen ? aLen : bLen;
  for (let k = 0; k < shared; k++) {
    const d = buf[aStart + k] - buf[bStart + k];
    if (d !== 0) return d < 0;
  }
  return aLen < bLen;
}

// True when slot `a` ranks ahead of slot `b`: higher count, or equal count
// and the word comes first in byte order.
function ranksAhead(a, b) {
  if (counts[a] !== counts[b]) return counts[a] > counts[b];
  return wordBefore(a, b);
}

const top = [];
for (let o = 0; o < distinct; o++) {
  const idx = occupied[o];
  if (top.length === 10 && !ranksAhead(idx, top[9])) continue;
  let pos = top.length < 10 ? top.length : 9;
  while (pos > 0 && ranksAhead(idx, top[pos - 1])) pos--;
  top.splice(pos, 0, idx);
  if (top.length > 10) top.length = 10;
}

let out = "";
for (const idx of top) {
  out += buf.toString("latin1", starts[idx], starts[idx] + lens[idx]);
  out += " " + counts[idx] + "\n";
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, outputName), out);
