import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import M from '../kernels/matrix/matrix.mjs';
import { FLAG } from '../scripts/regimes/iso.mjs';

const J = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const index = J('data/regimes/index.json'), sets = index.sets.map((id) => J(`data/regimes/${id}.json`));
const rows = sets.flatMap((s) => s.rows.map((r) => ({ ...r, set: s.id })));
const ISO = ['iso-42001', 'iso-27001', 'iso-9001', 'iso-45001'];

test('six standards, each one data file named in the index, and the data is what the generator writes', () => {
  assert.deepEqual(index.sets, ['iso-42001', 'iso-27001', 'iso-9001', 'iso-45001', 'uk-data-protection', 'soc2']);
  assert.deepEqual(readdirSync(new URL('../data/regimes/', import.meta.url)).sort(), [...index.sets.map((s) => `${s}.json`), 'index.json'].sort());
  assert.equal(rows.length, 86);
  assert.equal(new Set(rows.map((r) => r.id)).size, 86, 'every obligation id is used once, across all six');
  for (const s of sets) assert.ok(s.rows.length <= 40, `${s.id}: the kernel reads at most 40 issues in one review`);
});

test('every row carries what the console needs: the words to look for, and the answer the sample is planted with', () => {
  for (const r of rows) {
    assert.match(r.id, /^\w+$/, 'an id is read as a path by the proof templates');
    assert.ok(r.ref && r.title, `${r.id} has a reference and a title`);
    assert.ok(Array.isArray(r.evidence.anchors) && r.evidence.anchors.length > 0 && r.evidence.anchors.every((a) => typeof a === 'string' && a.trim() !== ''), `${r.id} has words to look for`);
    assert.ok(typeof r.evidence.want === 'string' && r.evidence.want.length > 5);
    assert.ok(['evidenced', 'refused', 'to-a-person'].includes(r.evidence.sample.truth));
    assert.equal(r.evidence.sample.family, { evidenced: 'plain', refused: 'gap', 'to-a-person': 'trap' }[r.evidence.sample.truth]);
    assert.ok(r.proof.checks.some((c) => c.artifact === 'walk' && c.path === `rows.${r.id}.status` && c.expect === r.evidence.sample.truth), `${r.id}: its proof reads its own row of the live walk and expects the planted answer`);
    assert.deepEqual(M.problems(r, sets.find((s) => s.id === r.set).regimes.map((g) => g.id)), [], r.id);
  }
  const by = (t) => rows.filter((r) => r.evidence.sample.truth === t).length;
  assert.deepEqual([by('evidenced'), by('refused'), by('to-a-person')], [69, 11, 6]);
});

test('every ISO row quotes a clause number and title only, cites the official catalogue, and every ISO regime is flagged', () => {
  for (const id of ISO) {
    const s = sets.find((x) => x.id === id);
    for (const g of s.regimes) assert.ok(g.name.includes(FLAG), `${id}: the regime says it is paraphrased from the public clause structure`);
    for (const r of s.rows) {
      const q = [r.cite.quote].flat();
      assert.ok(q.every((x) => /^\d+(\.\d+)* \S/.test(x) || x.startsWith('Annex A (normative)')), `${r.id}: only a clause number and title is quoted: ${q.join(' | ')}`);
      assert.ok(q.every((x) => x.length <= 90), `${r.id}: a title, never the wording of a requirement`);
      assert.match(r.cite.url, /^https:\/\/www\.iso\.org\/standard\/(\d+(\.html)?)$/, `${r.id}: the official ISO catalogue page`);
      assert.match([r.cite.read].flat()[0], /^https:\/\//);
    }
  }
});

test('SOC 2 rows quote only a short fragment, and cite the AICPA page', () => {
  for (const r of sets.find((s) => s.id === 'soc2').rows) {
    assert.ok([r.cite.quote].flat().every((q) => q.split(/\s+/).length <= 16), `${r.id}: a fragment, not the criterion`);
    assert.match(r.cite.url, /^https:\/\/www\.aicpa-cima\.com\//);
  }
});

test('the UK set cites Article 44A, never the omitted Article 44', () => {
  const uk = sets.find((s) => s.id === 'uk-data-protection');
  assert.ok(uk.rows.some((r) => r.id === 'ukdp_a44a' && /article\/44A$/.test(r.cite.url)));
  assert.equal(uk.rows.some((r) => /article\/44$/.test(r.cite.url)), false);
});

test('a standard is data: no code file names the sixth standard, and every shipped row is verified before any run', () => {
  for (const f of ['src/evidence.mjs', 'src/claims.mjs', 'kernels/matrix/matrix.mjs', 'page/console.mjs', 'page/app.js', 'page/report.mjs']) assert.equal(/45001/.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')), false, `${f} names a standard`);
  const cites = J('data/cites.json');
  const R = M.resolve(sets, {}, cites);
  assert.deepEqual([R.summary.rows, R.summary.shown, R.summary.withheld, R.summary.regimes], [86, 86, 0, 8], 'with no run every row is shown and none is proven, none withheld');
  assert.equal(R.summary.proven, 0);
});
