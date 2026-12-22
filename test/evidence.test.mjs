import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readDoc, buildBundle } from '../kernels/defensible/src/read.mjs';
import { reviewBundle, compile } from '../kernels/defensible/src/review.mjs';
import { makeReceipt, verifyReceipt, verifyAgainst, sign, link } from '../kernels/defensible/src/receipt.mjs';
import { canonical } from '../kernels/defensible/src/protocol.mjs';
import E from '../src/evidence.mjs';

const te = new TextEncoder();
const doc = (name, text) => readDoc(name, te.encode(text));
const row = (id, ref, title, anchors, support = []) => ({ id, ref, title, evidence: { anchors, support, want: 'x', sample: { truth: 'evidenced', family: 'plain' } } });
const SET = () => ({ id: 'fixture', title: 'Fixture 1: some words', regimes: [{ id: 'f', name: 'F' }], rows: [
  row('r1', 'Annex A 8.15', 'Logging', ['audit log']),
  row('r2', 'clause 9.2', 'Internal audit', ['internal audit']),
  row('r3', 'CC7.2', 'Monitoring', ['security monitoring'], ['dashboards', 'alerts']),
  row('r4', 'Art 5(2)', 'Accountability', ['accountability']),
  { id: 'r5', ref: 'none', title: 'No words', evidence: { anchors: [] } },
] });
const ORG = { name: '  Acme   Ltd ', identifiers: ['Acme'], terms: {} };
const FILES = () => [
  doc('a.txt', 'Acme Ltd\nOur audit logs are kept for a year.\nThe internal audit report goes to management.\n'),
  doc('b.txt', 'Acme Ltd does not run security monitoring.\n'),
  doc('c.txt', 'No organisation is named here. Audit log and internal audit.\n'),
  doc('d.txt', 'Acme notes: sort out the dashboards and the alerts.\n'),
];
function setup(files = FILES(), org = ORG) {
  const set = SET(), b = E.briefFor(set, org), bundle = buildBundle(files), review = reviewBundle(bundle, b.brief);
  const results = E.mapEvidence(set, review.findings, b.brief);
  const receipt = makeReceipt({ bundle, protocol: b.brief, findings: review.findings, engine: { kernels: 'test' } });
  return { set, b, bundle, review, results, receipt };
}
const by = (results, id) => results.find((r) => r.id === id);
const clone = (x) => JSON.parse(JSON.stringify(x));

test('shortTitle: the title up to its first colon and space', () => {
  assert.equal(E.shortTitle({ title: 'ISO/IEC 27001:2022: an ISMS, mapped' }), 'ISO/IEC 27001:2022');
  assert.equal(E.shortTitle({ title: 'SOC 2: the criteria' }), 'SOC 2');
  assert.equal(E.shortTitle({ title: 'No colon here' }), 'No colon here');
  for (const bad of [null, undefined, {}, { title: 7 }]) assert.equal(E.shortTitle(bad), '');
});

test('identifiers: names split on commas, semicolons and lines, tidied, once each, at most twenty', () => {
  assert.deepEqual(E.identifiers('  Acme   Ltd , Acme;\n Beta\n\n,'), ['Acme Ltd', 'Acme', 'Beta']);
  assert.deepEqual(E.identifiers('A, A, a'), ['A', 'a'], 'case is kept: a name is a name');
  assert.equal(E.identifiers(Array.from({ length: 30 }, (_, i) => `n${i}`).join(',')).length, 20);
  assert.deepEqual(E.identifiers(''), []);
  assert.deepEqual(E.identifiers(null), []);
  assert.deepEqual(E.identifiers(42), []);
});

test('termsFromText: a reference by its id or as people write it, and every problem named', () => {
  const rows = SET().rows;
  const t = E.termsFromText('r1: event history; sign-in list\nA.8.15 : one more\nclause 9.2: audit pack\n  CC7.2 : soc view , alert board \nart 5(2): who answers for it', rows);
  assert.deepEqual(t.terms, { r1: ['event history', 'sign-in list', 'one more'], r2: ['audit pack'], r3: ['soc view', 'alert board'], r4: ['who answers for it'] });
  assert.deepEqual(t.problems, []);
  const p = E.termsFromText('nothing here\nzz9: words\nr1:\nr2: ;, ;\n:orphan\n\n   \n', rows);
  assert.deepEqual(p.terms, {});
  assert.deepEqual(p.problems, ['"nothing here" names no obligation of this regime', '"zz9: words" names no obligation of this regime', '"r1:" has no words after the colon', '"r2: ;, ;" has no words after the colon', '":orphan" names no obligation of this regime']);
  assert.equal(E.termsFromText('r1: ' + Array.from({ length: 30 }, (_, i) => `w${i}`).join(';'), rows).terms.r1.length, 20, 'twenty words to an obligation');
  assert.equal(E.termsFromText('r1: a\nr1: b', rows).terms.r1.length, 2, 'lines for one obligation add up');
  assert.deepEqual(E.termsFromText(`x: ${'y'.repeat(60)}`, rows).problems, [`"x: ${'y'.repeat(37)}" names no obligation of this regime`], 'a problem quotes at most forty characters');
  assert.deepEqual(E.termsFromText('a: one word', [{ id: 'a' }]), { terms: { a: ['one word'] }, problems: [] }, 'a reference of one character is a reference');
  assert.deepEqual(E.termsFromText(':orphan', [{ id: 'z' }, { title: 'no id or ref' }]).terms, {}, 'a line that opens with a colon names nothing, even where a row has no reference');
  assert.deepEqual(E.termsFromText(null, null), { terms: {}, problems: [] });
  assert.deepEqual(E.termsFromText('r1: a', [null, { id: 'r1' }]).terms, { r1: ['a'] });
});

test('briefFor: the kernel\'s brief, from the obligation set, with the organisation\'s own words added', () => {
  const set = SET(), b = E.briefFor(set, { ...ORG, terms: { r1: ['event history', 'audit log'], zz: ['ignored'] } });
  assert.equal(b.ok, true);
  assert.deepEqual(b.problems, []);
  assert.equal(b.brief.matter, 'Acme Ltd — Fixture 1');
  assert.deepEqual(b.brief.entities, ['Acme']);
  assert.deepEqual(b.brief.issues.map((i) => i.id), ['r1', 'r2', 'r3', 'r4'], 'a row with no words is not an issue');
  assert.deepEqual(b.brief.issues[0], { id: 'r1', name: 'Annex A 8.15 Logging', anchors: ['audit log', 'event history'], support: [] }, 'the added words come after the regime\'s, once each');
  assert.deepEqual(b.brief.issues[2].support, ['dashboards', 'alerts']);
  assert.equal(b.brief.noDefaultCues, true);
  assert.deepEqual(b.brief.cues, []);
  assert.deepEqual(b.brief.key, []);
  assert.deepEqual(b.brief.privilege, { replaceDefaults: true, labels: [], advice: [] });
  assert.equal(b.rows.length, 4);
  assert.equal(E.briefFor(set, { identifiers: ['Acme'] }).brief.matter, 'Your organisation — Fixture 1');
  const none = E.briefFor(set, { name: 'Acme', identifiers: [] });
  assert.equal(none.ok, false);
  assert.match(none.problems[0], /names no identifier/);
  const many = { ...SET(), rows: Array.from({ length: 41 }, (_, i) => row(`m${i}`, `r${i}`, 't', ['word'])) };
  const big = E.briefFor(many, ORG);
  assert.equal(big.ok, false);
  assert.deepEqual(big.problems, ['this set holds 41 obligations; the kernel reads at most 40 in one review: split it into two data files']);
  assert.equal(E.briefFor({ ...many, rows: many.rows.slice(0, 40) }, ORG).ok, true, 'forty is the most');
  for (const bad of [null, undefined, {}, { rows: 7 }]) assert.equal(E.briefFor(bad, ORG).ok, false);
  assert.equal(E.briefFor(set, null).ok, false);
  assert.equal(E.briefFor(set, { identifiers: ['Acme'], terms: 'x' }).ok, true, 'a terms value that is not a map adds nothing');
});

test('stands: a cited line stands only when it carries the obligation\'s own word and does not deny it', () => {
  const m = compile(E.briefFor(SET(), ORG).brief);
  const c = (text, issue = 'r1') => ({ text, issue, term: 'audit log' });
  assert.equal(E.stands(c('Audit logs are kept for a year.'), m), true);
  assert.equal(E.stands(c('We do not keep an audit log.'), m), false);
  assert.equal(E.stands(c('We never had an audit log.'), m), false);
  assert.equal(E.stands(c('Audit logs are kept. We do not keep an audit log.'), m), true, 'one mention that stands is enough: a denial elsewhere in the line is for the reader');
  assert.equal(E.stands(c('We do not keep an audit log. Nor do we want one.'), m), false);
  assert.equal(E.stands(c('Audit logs exist. We keep them; we do not delete them. No problem.'), m), true, 'a denial in another sentence does not reach it');
  assert.equal(E.stands(c('Audit logs are kept for a year.', 'r2'), m), false, 'its own word, for its own obligation');
  assert.equal(E.stands(c('Nothing relevant here.'), m), false);
  assert.equal(E.stands(c(null), m), false);
  assert.equal(E.stands(null, m), false);
  assert.equal(E.stands({ text: 'Audit logs', issue: undefined }, m), false);
});

test('mapEvidence: each obligation is evidenced, refused, or sent to a person, and every line says where it is', () => {
  const { results, review } = setup();
  assert.deepEqual(results.map((r) => [r.id, r.status]), [['r1', 'evidenced'], ['r2', 'evidenced'], ['r3', 'to-a-person'], ['r4', 'refused']]);
  const r1 = by(results, 'r1');
  assert.deepEqual(r1.cites, [{ doc: 'D0001', name: 'a.txt', page: 1, from: 2, to: 2, text: 'Our audit logs are kept for a year.', term: 'audit log' }]);
  assert.deepEqual([r1.ref, r1.title, r1.doubts], ['Annex A 8.15', 'Logging', []]);
  assert.equal(by(results, 'r2').cites[0].text, 'The internal audit report goes to management.');
  // the denial is a cited line, and it is held as doubt, not as evidence
  const r3 = by(results, 'r3');
  assert.deepEqual(r3.cites, []);
  assert.deepEqual(r3.doubts.map((c) => [c.name, c.text]), [['b.txt', 'Acme Ltd does not run security monitoring.'], ['d.txt', 'Acme notes: sort out the dashboards and the alerts.']], 'the denial, then the passing mention');
  assert.deepEqual(by(results, 'r4'), { id: 'r4', ref: 'Art 5(2)', title: 'Accountability', status: 'refused', cites: [], doubts: [] });
  // a file that names no organisation is nobody's evidence, though it holds the words
  assert.equal(review.findings.find((f) => f.name === 'c.txt').call, 'not-relevant');
  assert.equal(results.some((r) => r.cites.some((c) => c.name === 'c.txt')), false);
  // the same line may answer two obligations; each keeps it
  const two = setup([doc('x.txt', 'Acme keeps an audit log and an internal audit in one line.\n')]);
  assert.deepEqual([by(two.results, 'r1').status, by(two.results, 'r2').status], ['evidenced', 'evidenced']);
  assert.equal(by(two.results, 'r1').cites[0].text, by(two.results, 'r2').cites[0].text);
});

test('a passing mention is a doubt for a person, and the line that stands outranks the one that does not', () => {
  const weak = setup([doc('n.txt', 'Acme notes: sort out the dashboards and the alerts.\n')]);
  assert.equal(by(weak.results, 'r3').status, 'to-a-person');
  assert.deepEqual(by(weak.results, 'r3').doubts.map((c) => c.term), ['dashboards']);
  const both = setup([doc('a.txt', 'Acme runs security monitoring day and night.\n'), doc('b.txt', 'Acme Ltd does not run security monitoring.\n')]);
  assert.equal(by(both.results, 'r3').status, 'evidenced');
  assert.equal(by(both.results, 'r3').cites.length, 1);
  assert.equal(by(both.results, 'r3').doubts.length, 1);
  assert.deepEqual(E.resolveRows(null, null, null), []);
  assert.deepEqual(E.mapEvidence(null, [], E.briefFor(SET(), ORG).brief), []);
  assert.deepEqual(E.mapEvidence({ rows: [{ id: 'z' }] }, [], E.briefFor(SET(), ORG).brief), [], 'a row with no words is not asked about');
});

test('only the kernel\'s own issue-term lines count: another rule\'s line is not evidence', () => {
  const b = E.briefFor(SET(), ORG).brief;
  const cite = (rule, issue) => ({ doc: 'D1', page: 1, from: 1, to: 1, text: 'audit log kept', term: 'audit log', rule, issue });
  const dec = (basis, doubt = []) => [{ doc: 'D1', name: 'a.txt', basis, doubt }];
  const rows = [{ id: 'r1', ref: 'x', title: 'y' }];
  assert.equal(E.resolveRows(rows, b, dec([cite('issue-term', 'r1')]))[0].status, 'evidenced');
  assert.equal(E.resolveRows(rows, b, dec([cite('matter-identifier', 'r1')]))[0].status, 'refused');
  assert.equal(E.resolveRows(rows, b, dec([cite('issue-term', 'r2')]))[0].status, 'refused', 'the line is for another obligation');
  assert.equal(E.resolveRows(rows, b, dec([], [{ reason: 'x', cites: [cite('doubt', 'r1')] }]))[0].status, 'to-a-person');
  assert.equal(E.resolveRows(rows, b, dec([], [{ reason: 'x', cites: [cite('doubt', 'r2')] }]))[0].status, 'refused');
  assert.equal(E.resolveRows(rows, b, dec([], [{ reason: 'x', cites: [] }]))[0].status, 'refused', 'a file nobody could read is not about one obligation');
  assert.equal(E.resolveRows(rows, b, [{ doc: 'D1' }])[0].status, 'refused');
  assert.equal(E.resolveRows(rows, b, [null])[0].status, 'refused');
});

test('fromReceipt: the receipt alone gives the same answers', () => {
  const { results, receipt } = setup();
  const again = E.fromReceipt(receipt);
  assert.deepEqual(again.map(E.digest), results.map(E.digest));
  assert.deepEqual(again.map((r) => r.ref), ['', '', '', ''], 'the receipt holds the words of an obligation, not its reference');
  assert.deepEqual(again.map((r) => r.title), ['Annex A 8.15 Logging', 'clause 9.2 Internal audit', 'CC7.2 Monitoring', 'Art 5(2) Accountability']);
  assert.deepEqual(E.fromReceipt(null), []);
  assert.deepEqual(E.fromReceipt({}), []);
  // a signoff entry is not a decision
  const signed = sign(receipt, { doc: 'D0001', action: 'agree', reviewer: 'R', note: 'obligation:r1', at: '2026-12-22' }).receipt;
  assert.deepEqual(E.fromReceipt(signed).map(E.digest), results.map(E.digest));
});

test('summarise and digest', () => {
  const { results } = setup();
  assert.deepEqual(E.summarise(results), { total: 4, evidenced: 2, refused: 1, toAPerson: 1, citations: 2 });
  assert.deepEqual(E.summarise([]), { total: 0, evidenced: 0, refused: 0, toAPerson: 0, citations: 0 });
  assert.deepEqual(E.summarise(null), { total: 0, evidenced: 0, refused: 0, toAPerson: 0, citations: 0 });
  assert.deepEqual(E.digest(by(results, 'r1')), { id: 'r1', status: 'evidenced', cites: [['D0001', 1, 2, 2, 'audit log', 'Our audit logs are kept for a year.']], doubts: [] });
  assert.deepEqual(E.digest(by(results, 'r3')).doubts[0], ['D0002', 1, 1, 1, 'security monitoring', 'Acme Ltd does not run security monitoring.']);
  assert.deepEqual(E.digest(null), { id: undefined, status: undefined, cites: [], doubts: [] });
});

test('a sign-off names its obligation in its note', () => {
  assert.equal(E.noteFor('r1', ''), 'obligation:r1');
  assert.equal(E.noteFor('r1', '  seen   and agreed '), 'obligation:r1 · seen and agreed');
  assert.equal(E.noteFor('r1', 'x'.repeat(600)).length, 500);
  assert.equal(E.noteFor('r1'), 'obligation:r1');
  assert.equal(E.idOfNote('obligation:r1 · seen'), 'r1');
  assert.equal(E.idOfNote('obligation:i27001_a8_15'), 'i27001_a8_15');
  assert.equal(E.idOfNote('not an obligation:r1'), undefined);
  assert.equal(E.idOfNote(null), undefined);
});

test('applyDecisions: each cited document is signed by the kernel; a refusal has no document and becomes a gap', () => {
  const { results, receipt } = setup();
  const out = E.applyDecisions(receipt, results, {
    r1: { action: 'agree', note: 'seen' }, r2: { action: 'overturn', note: 'a report is not a programme' },
    r3: { action: 'defer' }, r4: { action: 'defer', note: '  needs an owner ' }, zz: { action: 'agree' },
  }, 'A. Officer', '2026-12-22');
  // r1: D0001 · r2: D0001 · r3: the denial D0002 and the mention D0004
  assert.equal(out.signed, 4);
  assert.deepEqual(out.skipped, []);
  assert.deepEqual(out.gaps, [{ id: 'r4', action: 'defer', note: 'needs an owner' }]);
  assert.equal(verifyReceipt(out.receipt).ok, true, 'the receipt is whole with the sign-offs chained on');
  const s = out.receipt.signoffs;
  assert.deepEqual(s.map((x) => [x.doc, x.action, x.call, x.reviewer, x.note, x.at]), [
    ['D0001', 'agree', null, 'A. Officer', 'obligation:r1 · seen', '2026-12-22'],
    ['D0001', 'overturn', 'not-relevant', 'A. Officer', 'obligation:r2 · a report is not a programme', '2026-12-22'],
    ['D0002', 'defer', null, 'A. Officer', 'obligation:r3', '2026-12-22'],
    ['D0004', 'defer', null, 'A. Officer', 'obligation:r3', '2026-12-22'],
  ]);
  assert.equal(s[0].prev, receipt.machine.head, 'the first sign-off is chained to the machine record');
  // nothing decided, nothing signed
  assert.equal(E.applyDecisions(receipt, results, {}, 'R', 'x').signed, 0);
  assert.equal(E.applyDecisions(receipt, results, { r1: {} }, 'R', 'x').signed, 0);
  assert.equal(E.applyDecisions(receipt, results, { r1: { action: 7 } }, 'R', 'x').signed, 0);
  assert.equal(E.applyDecisions(receipt, results, null, 'R', 'x').signed, 0);
  assert.equal(E.applyDecisions(receipt, null, { r1: { action: 'agree' } }, 'R', 'x').signed, 0);
  // a sign-off with no reviewer, or an action the kernel does not know, is skipped with the kernel's reason
  const noName = E.applyDecisions(receipt, results, { r1: { action: 'agree' } }, '', 'x');
  assert.equal(noName.signed, 0);
  assert.deepEqual(noName.skipped, [{ id: 'r1', why: 'a sign-off carries the reviewer\'s name' }]);
  const odd = E.applyDecisions(receipt, results, { r1: { action: 'shrug' } }, 'R', 'x');
  assert.deepEqual(odd.skipped, [{ id: 'r1', why: 'an action is one of agree, overturn, defer' }]);
  assert.equal(odd.receipt, receipt, 'a receipt nothing was signed on is the same receipt');
});

test('chainAcks and verifyAcks: a gap is acknowledged on a chain that starts at the receipt\'s head', () => {
  const head = 'h'.repeat(64);
  const acks = E.chainAcks(head, [{ id: 'r4', action: 'acknowledge', note: ' known gap ' }, { id: 'r9', action: 'defer', note: '' }], '  A.  Officer ', '2026-12-22T10:00:00.000Z-and-more');
  assert.equal(acks.length, 2);
  assert.deepEqual(acks.map((a) => [a.seq, a.type, a.obligation, a.action, a.reviewer, a.note, a.at, a.prev]), [
    [1, 'ack', 'r4', 'acknowledge', 'A. Officer', 'known gap', '2026-12-22T10:00:00.000Z-and-more', head],
    [2, 'ack', 'r9', 'defer', 'A. Officer', '', '2026-12-22T10:00:00.000Z-and-more', acks[0].hash],
  ]);
  const { hash, ...rest } = acks[0];
  assert.equal(hash, link(head, rest), 'each hash is the kernel\'s link over its entry');
  assert.deepEqual(E.verifyAcks(head, acks), { ok: true, count: 2 });
  assert.deepEqual(E.verifyAcks(head, []), { ok: true, count: 0 });
  assert.deepEqual(E.verifyAcks(head, null), { ok: true, count: 0 });
  assert.equal(E.chainAcks(head, [{ id: 'r', action: 'defer' }], 'x'.repeat(200), 'y'.repeat(100))[0].reviewer.length, 80);
  assert.equal(E.chainAcks(head, [{ id: 'r', action: 'defer' }], 'x', 'y'.repeat(100))[0].at.length, 40);
  assert.equal(E.chainAcks(head, [{ id: 'r', action: 'defer', note: 'n'.repeat(600) }], 'x', 'y')[0].note.length, 500);
  assert.deepEqual(E.chainAcks(head, null, 'x', 'y'), []);
  const bad = (f) => { const c = clone(acks); f(c); return E.verifyAcks(head, c); };
  assert.deepEqual(bad((c) => { c[0].reviewer = 'Someone Else'; }), { ok: false, why: 'an acknowledgement is not chained to the one before it', seq: 1 });
  assert.equal(bad((c) => { c[1].note = 'changed'; }).seq, 2);
  assert.equal(bad((c) => { c[1].prev = head; }).seq, 2);
  assert.equal(bad((c) => { c[1].seq = 5; }).seq, 2);
  assert.equal(bad((c) => { c[0].type = 'signoff'; }).seq, 1);
  assert.equal(bad((c) => { c[0].action = 'agree'; }).seq, 1, 'an acknowledgement is acknowledge or defer');
  assert.equal(bad((c) => { c.reverse(); }).seq, 1);
  assert.equal(E.verifyAcks('another head', acks).seq, 1, 'chained to the receipt it was made on');
  const forge = (over) => { const e = { seq: 1, type: 'ack', obligation: 'r4', action: 'defer', reviewer: 'A', note: '', at: 'x', prev: head, ...over }; return [{ ...e, hash: link(head, e) }]; };
  assert.equal(E.verifyAcks(head, forge({})).ok, true, 'a forged entry that is right in every part is the real thing');
  for (const [what, over] of [['type', { type: 'signoff' }], ['seq', { seq: 2 }], ['prev', { prev: 'elsewhere' }], ['action', { action: 'agree' }]]) assert.equal(E.verifyAcks(head, forge(over)).ok, false, `only its ${what} is wrong, and its hash is right`);
  assert.equal(E.verifyAcks(head, [null]).ok, false);
  assert.equal(E.verifyAcks(head, [{ type: 'ack', seq: 1, prev: head, action: 'defer' }]).ok, false, 'no hash is no chain');
});

test('rowsHash names the words an obligation set was run with', () => {
  const rows = SET().rows;
  assert.match(E.rowsHash(rows), /^[0-9a-f]{64}$/);
  assert.equal(E.rowsHash(rows), E.rowsHash(clone(rows)));
  const changed = clone(rows); changed[0].evidence.anchors.push('x');
  assert.notEqual(E.rowsHash(changed), E.rowsHash(rows));
  const sup = clone(rows); sup[2].evidence.support = ['dashboards'];
  assert.notEqual(E.rowsHash(sup), E.rowsHash(rows));
  const id = clone(rows); id[1].id = 'rz';
  assert.notEqual(E.rowsHash(id), E.rowsHash(rows));
  const title = clone(rows); title[0].title = 'Other'; title[0].ref = 'Other';
  assert.equal(E.rowsHash(title), E.rowsHash(rows), 'only the words and the id are hashed, not how a row is labelled');
  assert.equal(E.rowsHash(null), E.rowsHash([]));
  assert.match(E.rowsHash([null]), /^[0-9a-f]{64}$/);
});

function packed() {
  const s = setup();
  const decided = E.applyDecisions(s.receipt, s.results, { r1: { action: 'agree', note: 'seen' }, r4: { action: 'acknowledge', note: 'owner named' } }, 'A. Officer', '2026-12-22');
  const acks = E.chainAcks(decided.receipt.head, decided.gaps, 'A. Officer', '2026-12-22');
  const pack = E.packOf({ set: s.set, org: ORG, bundle: s.bundle, receipt: decided.receipt, results: s.results, acks });
  return { ...s, receipt: decided.receipt, acks, pack };
}

test('packOf: every obligation with its status, its lines and the decisions on it', () => {
  const { pack, bundle, receipt } = packed();
  assert.equal(pack.format, 'sovereign-compliance-pack/1');
  assert.deepEqual(pack.regime, { id: 'fixture', title: 'Fixture 1: some words', hash: E.rowsHash(SET().rows.slice(0, 4)) });
  assert.deepEqual(pack.organisation, { name: 'Acme Ltd', identifiers: ['Acme'] });
  assert.equal(pack.bundle.hash, bundle.hash);
  assert.equal(pack.bundle.docs, 4);
  assert.deepEqual(pack.bundle.files[0], { id: 'D0001', name: 'a.txt', sha256: bundle.docs[0].sha256, state: 'read', pages: 1 });
  assert.equal(pack.protocolHash, receipt.protocol.hash);
  assert.equal(pack.receiptHead, receipt.head);
  assert.deepEqual(pack.engine, receipt.engine);
  assert.deepEqual(pack.summary, { total: 4, evidenced: 2, refused: 1, toAPerson: 1, citations: 2 });
  assert.deepEqual(pack.obligations.map((o) => [o.id, o.status, o.decisions.length]), [['r1', 'evidenced', 1], ['r2', 'evidenced', 0], ['r3', 'to-a-person', 0], ['r4', 'refused', 0]]);
  assert.deepEqual(pack.obligations[0].decisions[0], { doc: 'D0001', action: 'agree', call: null, reviewer: 'A. Officer', note: 'obligation:r1 · seen', at: '2026-12-22', hash: receipt.signoffs[0].hash });
  assert.equal(pack.acks.length, 1);
  assert.equal(pack.acks[0].obligation, 'r4');
});

test('verifyPack: the pack is re-derived from the receipt, and every way of changing it is found', () => {
  const { pack, receipt, bundle } = packed();
  const ok = E.verifyPack(pack, receipt, bundle);
  assert.equal(ok.ok, true, JSON.stringify(ok.checks.filter((c) => !c.ok)));
  assert.deepEqual(ok.checks.map((c) => c.name), [
    'the receipt chain is whole: every entry is chained to the one before it', 'the pack names this receipt and the brief it was run under',
    'every citation reads back from the files, word for word', 'every obligation re-derives from the receipt: the same status and the same lines',
    'the summary counts the obligations as they are', 'every sign-off in the pack is on the receipt chain', 'every gap acknowledgement is chained from the receipt\'s head',
    'an acknowledgement answers a gap, never an obligation that has evidence']);
  assert.equal(ok.checks[0].detail, `${receipt.entries.length + receipt.signoffs.length} entries`);
  assert.equal(ok.checks[2].detail, `${verifyAgainst(receipt, bundle).checked} citations`);
  assert.ok(verifyAgainst(receipt, bundle).checked > 0);
  assert.equal(ok.checks[3].detail, '4 obligations');
  assert.equal(ok.checks[6].detail, '1 acknowledgements');
  assert.equal(E.verifyPack(pack, receipt).checks.length, 7, 'without the files, the citations are not read back');
  assert.equal(E.verifyPack(pack, receipt).ok, true);
  const fails = (name, f, which) => {
    const p = clone(pack), r = clone(receipt);
    f(p, r);
    const v = E.verifyPack(p, r, bundle);
    assert.equal(v.ok, false, name);
    assert.ok(v.checks.some((c) => !c.ok && c.name.includes(which)), `${name}: names what failed (${which})`);
  };
  fails('a status changed', (p) => { p.obligations[3].status = 'evidenced'; }, 're-derives');
  fails('a line changed', (p) => { p.obligations[0].cites[0].text = 'Something else.'; }, 're-derives');
  fails('an obligation dropped', (p) => { p.obligations.pop(); }, 're-derives');
  fails('the summary changed', (p) => { p.summary.evidenced = 3; }, 'summary counts');
  fails('a sign-off removed from the pack', (p) => { p.obligations[0].decisions = []; }, 'sign-off');
  fails('a sign-off invented in the pack', (p) => { p.obligations[1].decisions = [{ doc: 'D0001', action: 'agree' }]; }, 'sign-off');
  fails('a sign-off changed on the receipt', (p, r) => { r.signoffs[0].reviewer = 'Other'; }, 'receipt chain is whole');
  fails('the receipt changed', (p, r) => { r.entries[0].call = 'abstain'; }, 'receipt chain is whole');
  fails('another receipt', (p, r) => { p.receiptHead = 'x'; }, 'names this receipt');
  fails('another brief', (p) => { p.protocolHash = 'x'; }, 'names this receipt');
  fails('not a pack', (p) => { p.format = 'something/1'; }, 'names this receipt');
  fails('an acknowledgement changed', (p) => { p.acks[0].reviewer = 'Other'; }, 'acknowledgement is chained');
  fails('an acknowledgement for an obligation with evidence', (p, r) => { const a = E.chainAcks(r.head, [{ id: 'r1', action: 'defer' }], 'A', 'x'); p.acks = a; }, 'answers a gap');
  fails('an acknowledgement for no obligation at all', (p, r) => { p.acks = E.chainAcks(r.head, [{ id: 'nope', action: 'defer' }], 'A', 'x'); }, 'answers a gap');
  // the files: another bundle, or one file changed, and the citations do not read back
  const other = buildBundle([doc('a.txt', 'Acme Ltd\nOur audit logs are kept for a day.\nThe internal audit report goes to management.\n'), ...FILES().slice(1)]);
  const wrong = E.verifyPack(pack, receipt, other);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.checks.find((c) => c.name.startsWith('every citation')).ok, false);
  // hostile input is a failed check, never a throw
  for (const bad of [null, undefined, 7, 'x', [], {}]) {
    assert.doesNotThrow(() => E.verifyPack(bad, bad, bad));
    assert.equal(E.verifyPack(bad, bad, bad).ok, false);
  }
  assert.equal(E.verifyPack(pack, null, null).ok, false);
  assert.deepEqual(E.verifyPack(pack, null, null).checks.slice(-1)[0], { name: 'the pack and the receipt can be read', ok: false });
  assert.equal(E.verifyPack({}, {}, null).ok, false);
});

test('the kernel\'s own canonical form is what the checks compare in', () => {
  assert.equal(canonical({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
});
