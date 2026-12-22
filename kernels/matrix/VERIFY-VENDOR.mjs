// VERIFY-VENDOR.mjs — proves the compliance matrix engine vendored here is BYTE-FOR-BYTE the live product's committed source
// (sjgant80-hub/sovereign-law, src/matrix.mjs, at the commit recorded in VENDOR.json), and writes VENDOR.json. The comparison is
// against the committed blob (git show <commit>:<path>), not a working tree, so a sibling session's uncommitted edits cannot move it.
// Run from the repo root: node kernels/matrix/VERIFY-VENDOR.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const SL = 'C:/Users/sjgan/sovereign-law';
// PINNED commit: the last commit that changed src/matrix.mjs in sovereign-law, the engine its sealed run and its gate (35 of 35) are measured on.
const PIN = 'c950e2c69b8c006fa27011090451fbd9f9216069';
const sha = (b) => createHash('sha256').update(b).digest('hex');
const mine = readFileSync('kernels/matrix/matrix.mjs');
let same = false, theirs = null;
try { theirs = execFileSync('git', ['-C', SL, 'show', `${PIN}:src/matrix.mjs`], { maxBuffer: 64 << 20 }); same = sha(mine) === sha(theirs); } catch { /* the product is not on this machine */ }
const prior = JSON.parse(readFileSync('kernels/matrix/VENDOR.json', 'utf8'));
if (theirs === null) { console.log(`the pinned product is not on this machine: the recorded hash is ${prior.sha256.slice(0, 12)}, this file is ${sha(mine).slice(0, 12)}${sha(mine) === prior.sha256 ? ' (the same)' : ' (DIFFERENT)'}`); process.exit(sha(mine) === prior.sha256 ? 0 : 1); }
writeFileSync('kernels/matrix/VENDOR.json', JSON.stringify({ note: prior.note, source: 'sjgant80-hub/sovereign-law', file: 'src/matrix.mjs', commit: PIN, sha256: sha(mine), count: same ? 1 : 0 }, null, 1) + '\n');
console.log(`byte-identical to sovereign-law@${PIN.slice(0, 12)} src/matrix.mjs: ${same ? '1 / 1' : '0 / 1 (DIFFERS)'}`);
process.exit(same ? 0 : 1);
