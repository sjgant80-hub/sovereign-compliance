import { test } from 'node:test';
import assert from 'node:assert/strict';
import K from '../src/claims.mjs';

const GOOD = () => ({
  format: 'sovereign-compliance-run/1',
  s1: { toolLoaded: true, sampleMapped: true, citeOrRefuseSeen: true, packExported: true, offOriginDataCalls: 0 },
  engine: { kernelFiles: 25, kernelIdentical: 25, matrixIdentical: true },
  s3: { numbers: 20, sourced: 20, invented: 0 },
  s4: { plain: { planted: 69, found: 69 }, gaps: { planted: 11, refused: 11 }, traps: { planted: 6, routed: 6 }, invented: 0 },
  s5: { hard: { planted: 4, found: 3 } },
  s6: { verified: true, checks: 8, failed: 0, tamperCaught: true },
  s7: { contactFields: ['name', 'organisation', 'email'], clientDataFields: 0 },
  s8: { pageLaw: 'pass', credits: 2, hedging: 0, pricing: 0, demo: 0 },
  s9: { rows: 86, shown: 86, proven: 86, unbacked: 0, withheld: 0, regimes: 6 },
});
const clone = (x) => JSON.parse(JSON.stringify(x));
const mut = (f) => { const r = clone(GOOD()); f(r); return r; };
const one = (run, id) => K.verdicts(run).find((x) => x.id === id);

test('with no run every claim is pending: never passed, never failed, by default', () => {
  for (const bad of [null, undefined, 7, 'x', {}, [], { format: 'other/1', s1: {}, s8: {} }, { format: 'sovereign-compliance-run/1' }, { format: 'sovereign-compliance-run/1', s1: {} }, { format: 'sovereign-compliance-run/1', s8: {} }, { format: 'sovereign-compliance-run/1', s1: [], s8: {} }]) {
    assert.deepEqual(K.verdicts(bad).map((v) => v.pass), Array(9).fill(null), JSON.stringify(bad));
    assert.deepEqual(K.receipts(bad), []);
    for (const v of K.verdicts(bad)) assert.equal(v.result, 'the run has not been made');
  }
  assert.deepEqual(K.verdicts(null).map((v) => [v.id, v.name, v.bar]), K.CLAIMS.map((c) => [c.id, c.name, c.bar]));
  assert.deepEqual(K.CLAIMS.map((c) => c.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9']);
});

test('the good run: every claim passes, and says in words what it measured', () => {
  assert.deepEqual(K.verdicts(GOOD()).map((v) => [v.id, v.pass, v.result]), [
    ['S1', true, 'console loaded yes, evidence mapped yes, cite-or-refuse seen yes, pack and receipt exported yes, off-origin calls carrying the files 0'],
    ['S2', true, '25 of 25 kernel files and the matrix engine byte-identical to the products they come from'],
    ['S3', true, '20 of 20 numbers carry a source, 0 invented'],
    ['S4', true, '69 of 69 planted records found, 11 of 11 planted gaps refused, 6 of 6 planted traps sent to a person, 0 citations invented'],
    ['S5', true, '3 of 4 planted records in other words found'],
    ['S6', true, '8 checks re-run on the pack, 0 failed; a pack altered after export caught'],
    ['S7', true, 'contact fields: name, organisation, email; fields taking customer data: 0'],
    ['S8', true, 'page law pass; credits both verbatim, hedging 0, pricing 0, framing 0'],
    ['S9', true, '86 of 86 obligations proven on the record, each quoting a verified primary source; 0 withheld'],
  ]);
});

test('S1: each part of the working tool must hold, and no call may carry a file', () => {
  const fails = (f, text) => { const v = one(mut(f), 'S1'); assert.equal(v.pass, false, text); return v.result; };
  assert.match(fails((r) => { r.s1.toolLoaded = false; }, 'not loaded'), /^console loaded no, evidence mapped yes/);
  assert.match(fails((r) => { r.s1.sampleMapped = 'yes'; }, 'only true counts'), /evidence mapped no, cite-or-refuse seen yes/);
  assert.match(fails((r) => { r.s1.citeOrRefuseSeen = false; }, 'no cite-or-refuse'), /cite-or-refuse seen no, pack and receipt exported yes/);
  assert.match(fails((r) => { r.s1.packExported = false; }, 'no pack'), /pack and receipt exported no, off-origin/);
  assert.match(fails((r) => { r.s1.offOriginDataCalls = 1; }, 'a call'), /carrying the files 1$/);
  assert.match(fails((r) => { delete r.s1.offOriginDataCalls; }, 'unmeasured'), /carrying the files \?$/);
  assert.match(fails((r) => { r.s1.offOriginDataCalls = '0'; }, 'text is not a count'), /carrying the files \?$/);
  assert.match(fails((r) => { r.s1.offOriginDataCalls = -1; }, 'negative'), /carrying the files \?$/);
});

test('S2: every kernel file and the matrix engine are identical, and some files were counted', () => {
  const fails = (f) => { const v = one(mut(f), 'S2'); assert.equal(v.pass, false); return v.result; };
  assert.equal(fails((r) => { r.engine.kernelIdentical = 24; }), '24 of 25 kernel files and the matrix engine byte-identical to the products they come from');
  assert.equal(fails((r) => { r.engine.matrixIdentical = false; }), '25 of 25 kernel files and the matrix engine not identical to the products they come from');
  assert.equal(fails((r) => { r.engine.kernelFiles = 0; r.engine.kernelIdentical = 0; }), '0 of 0 kernel files and the matrix engine byte-identical to the products they come from');
  assert.equal(fails((r) => { delete r.engine; }), '? of ? kernel files and the matrix engine not identical to the products they come from');
  assert.equal(fails((r) => { r.engine.kernelFiles = 26; }), '25 of 26 kernel files and the matrix engine byte-identical to the products they come from');
});

test('S3: every number is sourced and none is invented', () => {
  const fails = (f) => { const v = one(mut(f), 'S3'); assert.equal(v.pass, false); return v.result; };
  assert.equal(fails((r) => { r.s3.sourced = 19; }), '19 of 20 numbers carry a source, 0 invented');
  assert.equal(fails((r) => { r.s3.invented = 1; }), '20 of 20 numbers carry a source, 1 invented');
  assert.equal(fails((r) => { r.s3.numbers = 0; r.s3.sourced = 0; }), '0 of 0 numbers carry a source, 0 invented');
  assert.equal(fails((r) => { delete r.s3.invented; }), '20 of 20 numbers carry a source, 0 invented');
  assert.equal(fails((r) => { delete r.s3; }), '? of ? numbers carry a source, 0 invented');
});

test('S4: the planted records are found, the gaps refused, the traps sent to a person, and nothing invented', () => {
  const fails = (f) => { const v = one(mut(f), 'S4'); assert.equal(v.pass, false); return v.result; };
  assert.match(fails((r) => { r.s4.plain.found = 68; }), /^68 of 69 planted records found, 11 of 11/);
  assert.match(fails((r) => { r.s4.gaps.refused = 10; }), /10 of 11 planted gaps refused, 6 of 6/);
  assert.match(fails((r) => { r.s4.traps.routed = 5; }), /5 of 6 planted traps sent to a person, 0 citations/);
  assert.match(fails((r) => { r.s4.invented = 2; }), /planted traps sent to a person, 2 citations invented$/);
  assert.match(fails((r) => { r.s4.plain.found = 70; }), /^70 of 69 planted records found/, 'more than planted is not as planted');
  assert.match(fails((r) => { r.s4.plain = { planted: 0, found: 0 }; }), /^0 of 0 planted records found/);
  assert.match(fails((r) => { r.s4.gaps = { planted: 0, refused: 0 }; }), /0 of 0 planted gaps refused/);
  assert.match(fails((r) => { r.s4.traps = { planted: 0, routed: 0 }; }), /0 of 0 planted traps/);
  assert.match(fails((r) => { delete r.s4.invented; }), /\? citations invented$/);
  assert.match(fails((r) => { delete r.s4; }), /^\? of \? planted records found, \? of \? planted gaps refused, \? of \? planted traps sent to a person, \? citations invented$/);
});

test('S5: at least half of the records written in other words are found, and the number is shown whatever it is', () => {
  const at = (found, planted = 4) => one(mut((r) => { r.s5.hard = { planted, found }; }), 'S5');
  assert.deepEqual([at(4).pass, at(3).pass, at(2).pass, at(1).pass, at(0).pass], [true, true, true, false, false]);
  assert.equal(at(0).result, '0 of 4 planted records in other words found');
  assert.equal(at(2).pass, true, 'exactly half is half');
  assert.equal(at(1, 3).pass, false);
  assert.equal(at(2, 3).pass, true);
  assert.equal(at(0, 0).pass, false, 'nothing planted proves nothing');
  assert.equal(at(0, 0).result, '0 of 0 planted records in other words found');
  assert.equal(one(mut((r) => { delete r.s5; }), 'S5').pass, false);
  assert.equal(one(mut((r) => { delete r.s5; }), 'S5').result, '? of ? planted records in other words found');
  assert.equal(one(mut((r) => { r.s5.hard = { planted: 4, found: 'many' }; }), 'S5').pass, false);
  assert.equal(one(mut((r) => { r.s5.hard = { planted: 4, found: -2 }; }), 'S5').pass, false, 'a negative count is not a count');
});

test('S6: an auditor re-runs the pack, every check passes, and an altered pack is caught', () => {
  const fails = (f) => { const v = one(mut(f), 'S6'); assert.equal(v.pass, false); return v.result; };
  assert.equal(fails((r) => { r.s6.verified = false; }), '8 checks re-run on the pack, 0 failed; a pack altered after export caught');
  assert.equal(fails((r) => { r.s6.checks = 0; }), '0 checks re-run on the pack, 0 failed; a pack altered after export caught');
  assert.equal(fails((r) => { r.s6.failed = 1; }), '8 checks re-run on the pack, 1 failed; a pack altered after export caught');
  assert.equal(fails((r) => { r.s6.tamperCaught = false; }), '8 checks re-run on the pack, 0 failed; a pack altered after export not caught');
  assert.equal(fails((r) => { delete r.s6; }), '? checks re-run on the pack, ? failed; a pack altered after export not caught');
  assert.equal(fails((r) => { r.s6.verified = 'yes'; }), '8 checks re-run on the pack, 0 failed; a pack altered after export caught');
});

test('S7: the contact path takes a name, an organisation and an email, and nothing else', () => {
  const fails = (f) => { const v = one(mut(f), 'S7'); assert.equal(v.pass, false); return v.result; };
  assert.equal(fails((r) => { r.s7.contactFields.push('evidence'); }), 'contact fields: name, organisation, email, evidence; fields taking customer data: 0');
  assert.equal(fails((r) => { r.s7.contactFields = []; }), 'contact fields: none; fields taking customer data: 0');
  assert.equal(fails((r) => { r.s7.clientDataFields = 1; }), 'contact fields: name, organisation, email; fields taking customer data: 1');
  assert.equal(fails((r) => { delete r.s7.clientDataFields; }), 'contact fields: name, organisation, email; fields taking customer data: ?');
  assert.equal(fails((r) => { delete r.s7; }), 'contact fields: none; fields taking customer data: ?');
  assert.equal(one(mut((r) => { r.s7.contactFields = ['Name', 'ORGANISATION', 'Email']; }), 'S7').pass, true, 'the case of a field name is not what is measured');
  assert.equal(one(mut((r) => { r.s7.contactFields = ['name']; }), 'S7').pass, true, 'fewer fields than three is still only those');
  assert.equal(one(mut((r) => { r.s7.contactFields = 'name'; }), 'S7').pass, false, 'fields are a list');
});

test('S8: the live page passes the page law, in full', () => {
  const fails = (f) => { const v = one(mut(f), 'S8'); assert.equal(v.pass, false); return v.result; };
  assert.equal(fails((r) => { r.s8.pageLaw = 'fail'; }), 'page law fail; credits both verbatim, hedging 0, pricing 0, framing 0');
  assert.equal(fails((r) => { delete r.s8.pageLaw; }), 'page law not run; credits both verbatim, hedging 0, pricing 0, framing 0');
  assert.equal(fails((r) => { r.s8.credits = 1; }), 'page law pass; credits 1, hedging 0, pricing 0, framing 0');
  assert.equal(fails((r) => { r.s8.hedging = 2; }), 'page law pass; credits both verbatim, hedging 2, pricing 0, framing 0');
  assert.equal(fails((r) => { r.s8.pricing = 1; }), 'page law pass; credits both verbatim, hedging 0, pricing 1, framing 0');
  assert.equal(fails((r) => { r.s8.demo = 3; }), 'page law pass; credits both verbatim, hedging 0, pricing 0, framing 3');
});

test('S9: every compliance row shown is proven, and none is withheld', () => {
  const fails = (f) => { const v = one(mut(f), 'S9'); assert.equal(v.pass, false); return v.result; };
  assert.equal(fails((r) => { r.s9.proven = 85; }), '85 of 86 obligations proven on the record, each quoting a verified primary source; 0 withheld');
  assert.equal(fails((r) => { r.s9.withheld = 1; }), '86 of 86 obligations proven on the record, each quoting a verified primary source; 1 withheld');
  assert.equal(fails((r) => { r.s9.shown = 0; r.s9.proven = 0; }), '0 of 0 obligations proven on the record, each quoting a verified primary source; 0 withheld');
  assert.equal(fails((r) => { delete r.s9; }), '? of ? obligations proven on the record, each quoting a verified primary source; ? withheld');
  assert.equal(fails((r) => { r.s9.proven = 87; }), '87 of 86 obligations proven on the record, each quoting a verified primary source; 0 withheld');
});

test('a claim whose test cannot read the run is pending, never a pass, and never a throw', () => {
  const run = mut((r) => { r.s7.contactFields = [{ toString() { throw new Error('unreadable'); } }]; });
  const v = one(run, 'S7');
  assert.deepEqual([v.pass, v.result], [null, 'the run could not be read']);
  assert.equal(one(run, 'S1').pass, true, 'the other claims are ruled on as they were');
  const trap = mut((r) => { Object.defineProperty(r, 's4', { get() { throw new Error('x'); }, enumerable: true }); });
  assert.doesNotThrow(() => K.verdicts(trap));
  assert.doesNotThrow(() => K.receipts(trap));
});

test('receipts: the page\'s numbers are counts of the run', () => {
  assert.deepEqual(K.receipts(GOOD()), [
    { was: 'off-origin', now: '0', label: 'calls carrying your files, measured in headless Chrome' },
    { was: 'planted records', now: '69/69', label: 'found with a line that reads back, on the sample evidence set' },
    { was: 'planted gaps', now: '11/11', label: 'refused: no line was invented to fill them' },
    { was: 'in other words', now: '3/4', label: 'planted records written in other words, found by the proposer: the open red' },
    { was: 'byte-for-byte', now: '25/25', label: 'cite-or-refuse kernel files identical to the live product' },
    { was: 'auditor checks', now: '8/8', label: 'passed when a second tab re-ran the pack against the files' },
    { was: 'sourced', now: '20/20', label: 'numbers on the page that trace to a gated result or cited fact' },
    { was: 'obligations', now: '86/86', label: 'compliance rows proven on the record, each quoting a verified primary source' },
  ]);
  const part = mut((r) => { delete r.s1.offOriginDataCalls; delete r.s5; r.s6.failed = 2; delete r.s3; delete r.engine; delete r.s9; r.s4.plain = {}; r.s4.gaps = { planted: 11 }; });
  assert.deepEqual(K.receipts(part), [{ was: 'auditor checks', now: '6/8', label: 'passed when a second tab re-ran the pack against the files' }]);
  assert.deepEqual(K.receipts(mut((r) => { r.s5.hard = { planted: 4, found: 0 }; })).find((x) => x.was === 'in other words'), { was: 'in other words', now: '0/4', label: 'planted records written in other words, found by the proposer: the open red' });
  assert.equal(K.receipts(mut((r) => { delete r.s6.failed; })).some((x) => x.was === 'auditor checks'), false, 'a check count without its failures is not a receipt');
  assert.equal(K.receipts(mut((r) => { delete r.s6.checks; })).some((x) => x.was === 'auditor checks'), false);
});

test('a receipt needs both of its numbers: with either one missing it is not shown', () => {
  const absent = (was, f) => assert.equal(K.receipts(mut(f)).some((x) => x.was === was), false, was);
  for (const k of ['planted', 'found']) absent('planted records', (r) => { delete r.s4.plain[k]; });
  for (const k of ['planted', 'refused']) absent('planted gaps', (r) => { delete r.s4.gaps[k]; });
  for (const k of ['planted', 'found']) absent('in other words', (r) => { delete r.s5.hard[k]; });
  for (const k of ['kernelFiles', 'kernelIdentical']) absent('byte-for-byte', (r) => { delete r.engine[k]; });
  for (const k of ['numbers', 'sourced']) absent('sourced', (r) => { delete r.s3[k]; });
  for (const k of ['shown', 'proven']) absent('obligations', (r) => { delete r.s9[k]; });
  for (const k of ['checks', 'failed']) absent('auditor checks', (r) => { delete r.s6[k]; });
  absent('off-origin', (r) => { delete r.s1.offOriginDataCalls; });
});
