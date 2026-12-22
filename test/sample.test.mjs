import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDoc, buildBundle } from '../kernels/defensible/src/read.mjs';
import { reviewBundle } from '../kernels/defensible/src/review.mjs';
import { makeReceipt } from '../kernels/defensible/src/receipt.mjs';
import E from '../src/evidence.mjs';

const J = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const files = J('sample/manifest.json').files, org = J('sample/org.json'), key = J('sample/key.json');
const bundle = buildBundle(files.map((n) => readDoc(n, new Uint8Array(readFileSync(new URL(`../sample/evidence/${n}`, import.meta.url))))));
const index = J('data/regimes/index.json'), sets = index.sets.map((id) => J(`data/regimes/${id}.json`));
const ORG = { name: org.name, identifiers: [org.name, ...org.identifiers] };
const run = (set, terms = {}) => { const b = E.briefFor(set, { ...ORG, terms }), review = reviewBundle(bundle, b.brief); return { b, review, results: E.mapEvidence(set, review.findings, b.brief) }; };

test('the sample evidence maps exactly as planted, for every standard: evidenced, refused, or sent to a person', () => {
  let n = 0;
  for (const set of sets) {
    const { results } = run(set);
    for (const r of results) { n++; assert.equal(r.status, set.rows.find((x) => x.id === r.id).evidence.sample.truth, `${set.id}/${r.id}`); }
    for (const r of results.filter((x) => x.status === 'evidenced')) assert.ok(r.cites.length > 0 && r.cites.every((c) => c.name && c.page >= 1 && c.text), r.id);
  }
  assert.equal(n, 86);
});

test('the sample holds a scan, a generic template that names no one, and a denial: none counts as evidence', () => {
  assert.equal(bundle.docs.length, 35);
  assert.deepEqual(key.unread.map((f) => bundle.docs.find((d) => d.name === f).state), ['unread']);
  const { results, review } = run(sets.find((s) => s.id === 'iso-27001'));
  for (const f of key.decoys) assert.equal(review.findings.find((x) => x.name === f).call, 'not-relevant', 'a template with no organisation name is nobody\'s evidence');
  assert.equal(results.some((r) => r.cites.some((c) => key.decoys.includes(c.name))), false);
  const monitoring = results.find((r) => r.id === 'i27001_a8_16');
  assert.equal(monitoring.status, 'to-a-person');
  assert.match(monitoring.doubts[0].text, /do not operate a SIEM/);
  assert.deepEqual([review.summary.unreadFiles, review.summary.unreadPages], [0, 1], 'one page, a scan, is one a person must open');
});

test('the four records written in other words are the open red: the proposer misses them, and the officer\'s own words find them', () => {
  for (const h of key.hard) {
    const set = sets.find((s) => s.id === h.set), plain = run(set).review.findings.find((f) => f.name === h.file);
    assert.equal(plain.issues.includes(h.row), false, `${h.file} is a planted miss`);
  }
  const words = { i27001_a8_15: ['running list of every sign-in'] };
  const own = run(sets.find((s) => s.id === 'iso-27001'), words);
  assert.equal(own.review.findings.find((f) => f.name === 'notes/who-did-what.txt').issues.includes('i27001_a8_15'), true);
});

test('the sample pack the auditor tab opens is the real thing: it re-runs clean against the sample files', () => {
  const pack = J('sample/pack/evidence-pack-iso-27001.json'), receipt = J('sample/pack/compliance-receipt-iso-27001.json');
  const v = E.verifyPack(pack, receipt, bundle);
  assert.equal(v.ok, true, JSON.stringify(v.checks.filter((c) => !c.ok)));
  assert.equal(pack.bundle.hash, bundle.hash);
  assert.ok(receipt.signoffs.length > 0 && pack.acks.length > 0);
  const bad = JSON.parse(JSON.stringify(pack)); bad.obligations.find((o) => o.status === 'refused').status = 'evidenced';
  assert.equal(E.verifyPack(bad, receipt, bundle).ok, false, 'a pack altered after export fails');
});

test('the same files and words give the byte-identical machine record', () => {
  const set = sets.find((s) => s.id === 'soc2'), a = run(set), b = run(set), eng = { kernels: 'x' };
  const ra = makeReceipt({ bundle, protocol: a.b.brief, findings: a.review.findings, engine: eng }), rb = makeReceipt({ bundle, protocol: b.b.brief, findings: b.review.findings, engine: eng });
  assert.equal(ra.head, rb.head);
});
