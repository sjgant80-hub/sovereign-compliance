import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// the engine is imported, not rebuilt: every vendored file is the bytes its record pins. CI has no other repository to compare against,
// so this holds each file to its hash; kernels/*/VERIFY-VENDOR.mjs holds the hash to the committed live product, on a machine that has it.
const sha = (p) => createHash('sha256').update(readFileSync(new URL(`../${p}`, import.meta.url))).digest('hex');
test('every file of the cite-or-refuse kernel is the bytes its hash record pins', () => {
  const rec = JSON.parse(readFileSync(new URL('../kernels/defensible/VENDOR-HASHES.json', import.meta.url), 'utf8'));
  assert.equal(rec.source, 'sjgant80-hub/defensible-review');
  assert.equal(rec.commit, '9363786180d3c87b5dc65571576d800737606cef');
  assert.equal(Object.keys(rec.files).length, 25);
  assert.equal(rec.count, 25);
  for (const [f, h] of Object.entries(rec.files)) assert.equal(sha(`kernels/defensible/${f}`), h, `${f} is not the vendored file`);
});
test('the compliance matrix engine is the bytes its record pins, and the bytes sovereign-law sealed', () => {
  const rec = JSON.parse(readFileSync(new URL('../kernels/matrix/VENDOR.json', import.meta.url), 'utf8'));
  assert.equal(rec.source, 'sjgant80-hub/sovereign-law');
  assert.equal(rec.commit, 'c950e2c69b8c006fa27011090451fbd9f9216069');
  assert.equal(rec.count, 1);
  assert.equal(sha('kernels/matrix/matrix.mjs'), rec.sha256);
  assert.equal(rec.sha256, '7d8a080a056bed93cf9797d958e1edb31666b0f3a4127ab06b0d5fad4451be0d', 'the hash sovereign-law\'s SEAL.json records for src/matrix.mjs');
});
test('the shared record is the bytes its record pins', () => {
  const rec = JSON.parse(readFileSync(new URL('../kernels/store/VENDOR.json', import.meta.url), 'utf8'));
  assert.equal(rec.source, 'sjgant80-hub/assertion-store');
  assert.equal(rec.commit, 'a95fefbd6dfce69233db14f6f8999733b2795ce3');
  assert.equal(Object.keys(rec.files).length, 16);
  for (const [f, h] of Object.entries(rec.files)) assert.equal(sha(`kernels/store/${f}`), h, `${f} is not the vendored file`);
});
test('the rules of the record are the bytes their pin names', () => {
  const rec = JSON.parse(readFileSync(new URL('../kernels/keep/VENDOR.json', import.meta.url), 'utf8'));
  assert.equal(rec.source, 'sjgant80-hub/defensible-review');
  assert.equal(rec.commit, 'dd7eb6ed251679ae5d5fdf705ea2e3e4dbfe7f65');
  assert.equal(sha('kernels/keep/keep.mjs'), rec.sha256);
});
