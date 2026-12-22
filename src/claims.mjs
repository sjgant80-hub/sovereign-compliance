// claims.mjs — Sovereign Compliance's nine claims (S1–S9), each a verdict worked out from the recorded run (data/run.json) and nothing
// else. A claim with no run behind it is PENDING (pass: null). The bars are written here BEFORE the run and the seal freezes this file.
// The run records what was MEASURED: the working console driven in headless Chrome on the sample evidence set (S1, S4, S5, S6), the
// vendored engine checked byte for byte against the products it comes from (S2), the page's numbers checked against their sources (S3),
// the contact fields (S7), the live page held to the page law (S8), and the compliance matrix resolved row by row against the records (S9).
//   CLAIMS                the nine claims, each with its bar in words and the test that rules on a run
//   verdicts(run)         → [{ id, name, bar, pass, result }]
//   receipts(run)         → the page's receipts: [{ was, now, label }], or [] while nothing is measured
// Pure and total: hostile input never throws, nothing is asserted that the run does not carry.
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
const int = (x) => Number.isInteger(x) && x >= 0;
const arr = (x) => (Array.isArray(x) ? x : []);
const num = (x) => (int(x) ? x : '?');
const yes = (x) => (x === true ? 'yes' : 'no');
// a planted family: how many were planted and how many the console answered as planted
const family = (f, k) => ({ planted: get(f, 'planted'), got: get(f, k) });
const whole = (f) => int(f.planted) && f.planted > 0 && f.got === f.planted;

export const CLAIMS = [
  { id: 'S1', name: 'The working tool is real and sovereign',
    bar: 'in headless Chrome the console loads, the sample evidence is mapped for every standard to a cite-or-refuse result, the evidence pack and receipt export, and zero off-origin calls carry the visitor\u2019s files',
    test: (run) => { const s = get(run, 's1'), calls = get(s, 'offOriginDataCalls');
      const pass = get(s, 'toolLoaded') === true && get(s, 'sampleMapped') === true && get(s, 'citeOrRefuseSeen') === true && get(s, 'packExported') === true && calls === 0;
      return { pass, result: `console loaded ${yes(get(s, 'toolLoaded'))}, evidence mapped ${yes(get(s, 'sampleMapped'))}, cite-or-refuse seen ${yes(get(s, 'citeOrRefuseSeen'))}, pack and receipt exported ${yes(get(s, 'packExported'))}, off-origin calls carrying the files ${num(calls)}` }; } },

  { id: 'S2', name: 'The engine is imported, not rebuilt',
    bar: 'every file of the cite-or-refuse kernel and the compliance matrix is byte-identical to the live product it is vendored from, at its pinned commit',
    test: (run) => { const s = get(run, 'engine'), kf = get(s, 'kernelFiles'), ki = get(s, 'kernelIdentical'), mi = get(s, 'matrixIdentical');
      const pass = int(kf) && kf > 0 && ki === kf && mi === true;
      return { pass, result: `${num(ki)} of ${num(kf)} kernel files and the matrix engine ${mi === true ? 'byte-identical' : 'not identical'} to the products they come from` }; } },

  { id: 'S3', name: 'Every number on the page is sourced',
    bar: 'each number or claim on the page traces to a product\u2019s gated result or a cited public fact; zero are invented',
    test: (run) => { const s = get(run, 's3'), n = get(s, 'numbers'), src = get(s, 'sourced'), inv = get(s, 'invented');
      const pass = int(n) && int(src) && inv === 0 && src === n && n > 0;
      return { pass, result: `${num(src)} of ${num(n)} numbers carry a source, ${int(inv) ? inv : 0} invented` }; } },

  { id: 'S4', name: 'The mapping finds what is planted and refuses what is not',
    bar: 'on the sample evidence set, every planted record is found with a line that reads back, every planted gap is refused, every planted trap is sent to a person, and no citation is invented',
    test: (run) => { const s = get(run, 's4'), p = family(get(s, 'plain'), 'found'), g = family(get(s, 'gaps'), 'refused'), t = family(get(s, 'traps'), 'routed'), inv = get(s, 'invented');
      const pass = whole(p) && whole(g) && whole(t) && inv === 0;
      return { pass, result: `${num(p.got)} of ${num(p.planted)} planted records found, ${num(g.got)} of ${num(g.planted)} planted gaps refused, ${num(t.got)} of ${num(t.planted)} planted traps sent to a person, ${num(inv)} citations invented` }; } },

  { id: 'S5', name: 'Records written in other words are found',
    bar: 'at least half of the planted records that evidence an obligation in words the standard\u2019s list does not carry are found by the proposer; the number found is on the page whatever it is',
    test: (run) => { const h = family(get(get(run, 's5'), 'hard'), 'found');
      const pass = int(h.planted) && h.planted > 0 && int(h.got) && h.got * 2 >= h.planted;
      return { pass, result: `${num(h.got)} of ${num(h.planted)} planted records in other words found` }; } },

  { id: 'S6', name: 'An auditor can re-run the pack',
    bar: 'a second tab checks the exported pack against the receipt and the files with every check passing, and a pack altered after export fails a check',
    test: (run) => { const a = get(run, 's6'), checks = get(a, 'checks'), failed = get(a, 'failed');
      const pass = get(a, 'verified') === true && int(checks) && checks > 0 && failed === 0 && get(a, 'tamperCaught') === true;
      return { pass, result: `${num(checks)} checks re-run on the pack, ${num(failed)} failed; a pack altered after export ${get(a, 'tamperCaught') === true ? 'caught' : 'not caught'}` }; } },

  { id: 'S7', name: 'No customer data is captured',
    bar: 'the contact path collects only name, organisation and email to start a conversation; no field takes evidence or customer data',
    test: (run) => { const s = get(run, 's7'), fields = arr(get(s, 'contactFields')).map(String), client = get(s, 'clientDataFields');
      const only = fields.length > 0 && fields.every((f) => ['name', 'organisation', 'email'].includes(f.toLowerCase()));
      const pass = only && client === 0;
      return { pass, result: `contact fields: ${fields.join(', ') || 'none'}; fields taking customer data: ${num(client)}` }; } },

  { id: 'S8', name: 'The page passes the page law',
    bar: 'the live page passes preflight --page: both credits verbatim, no pricing, no hedging, no demo framing, the working tool is the first screen',
    test: (run) => { const s = get(run, 's8'), credits = get(s, 'credits');
      const pass = get(s, 'pageLaw') === 'pass' && credits === 2 && get(s, 'hedging') === 0 && get(s, 'pricing') === 0 && get(s, 'demo') === 0;
      return { pass, result: `page law ${get(s, 'pageLaw') || 'not run'}; credits ${credits === 2 ? 'both verbatim' : credits}, hedging ${get(s, 'hedging')}, pricing ${get(s, 'pricing')}, framing ${get(s, 'demo')}` }; } },

  { id: 'S9', name: 'Every compliance row is proven on the record',
    bar: 'every obligation shown in the compliance matrix quotes a primary source that was verified against that source, and its proof resolves against a recorded artifact; no row is unbacked and none is withheld',
    test: (run) => { const s = get(run, 's9'), shown = get(s, 'shown'), proven = get(s, 'proven'), withheld = get(s, 'withheld');
      const pass = int(shown) && shown > 0 && proven === shown && withheld === 0;
      return { pass, result: `${num(proven)} of ${num(shown)} obligations proven on the record, each quoting a verified primary source; ${num(withheld)} withheld` }; } },
];

const whole2 = (run) => isObj(run) && run.format === 'sovereign-compliance-run/1' && isObj(run.s1) && isObj(run.s8);

export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    try { r = whole2(run) ? c.test(run) : { pass: null, result: 'the run has not been made' }; }
    catch { r = { pass: null, result: 'the run could not be read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass === true ? true : r.pass === false ? false : null, result: String(r.result ?? '') };
  });
}

export function receipts(run) {
  if (!whole2(run)) return [];
  const out = [], s1 = get(run, 's1'), m = get(run, 's4'), e = get(run, 'engine'), h = get(get(run, 's5'), 'hard'), a = get(run, 's6');
  const off = get(s1, 'offOriginDataCalls');
  if (int(off)) out.push({ was: 'off-origin', now: String(off), label: 'calls carrying your files, measured in headless Chrome' });
  const f = get(get(m, 'plain'), 'found'), pl = get(get(m, 'plain'), 'planted');
  if (int(f) && int(pl)) out.push({ was: 'planted records', now: `${f}/${pl}`, label: 'found with a line that reads back, on the sample evidence set' });
  const g = get(get(m, 'gaps'), 'refused'), gp = get(get(m, 'gaps'), 'planted');
  if (int(g) && int(gp)) out.push({ was: 'planted gaps', now: `${g}/${gp}`, label: 'refused: no line was invented to fill them' });
  const hf = get(h, 'found'), hp = get(h, 'planted');
  if (int(hf) && int(hp)) out.push({ was: 'in other words', now: `${hf}/${hp}`, label: 'planted records written in other words, found by the proposer: the open red' });
  const ki = get(e, 'kernelIdentical'), kf = get(e, 'kernelFiles');
  if (int(ki) && int(kf)) out.push({ was: 'byte-for-byte', now: `${ki}/${kf}`, label: 'cite-or-refuse kernel files identical to the live product' });
  const ck = get(a, 'checks');
  if (int(ck) && int(get(a, 'failed'))) out.push({ was: 'auditor checks', now: `${ck - get(a, 'failed')}/${ck}`, label: 'passed when a second tab re-ran the pack against the files' });
  const src = get(get(run, 's3'), 'sourced'), n = get(get(run, 's3'), 'numbers');
  if (int(src) && int(n)) out.push({ was: 'sourced', now: `${src}/${n}`, label: 'numbers on the page that trace to a gated result or cited fact' });
  const lp = get(get(run, 's9'), 'proven'), ls = get(get(run, 's9'), 'shown');
  if (int(lp) && int(ls)) out.push({ was: 'obligations', now: `${lp}/${ls}`, label: 'compliance rows proven on the record, each quoting a verified primary source' });
  return out;
}

export default { CLAIMS, verdicts, receipts };
