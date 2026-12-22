// record-run.mjs — write data/run.json from what was MEASURED, never from what was typed:
//   S1  from data/walk.json (the headless-Chrome walk of the live page: scripts/walk.mjs)
//   S2  from the kernel's and the matrix engine's hash records (each checked against its live product by its VERIFY-VENDOR.mjs)
//   S4  from the walk's answer for every obligation, against the answer each row of the regime data was planted with
//   S5  from the walk: which of the planted records written in other words the proposer found
//   S6  from the walk's second tab: the auditor's re-run, and an altered pack caught
//   S7  from the live page itself: the fields of the contact form
//   S8  from the page law, run here on the live URL (the estate's page-law kernel: credits, hedging, pricing, framing, house standard)
// S3 and S9 are then written by scripts/sources.mjs --write and scripts/matrix-check.mjs --write.
//   node scripts/record-run.mjs --live https://sjgant80-hub.github.io/sovereign-compliance/
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const LIVE = arg('--live', 'https://sjgant80-hub.github.io/sovereign-compliance/');
const DIDY = arg('--claudedidy', 'C:/Users/sjgan/.claude/claudedidy');
const J = (p) => JSON.parse(readFileSync(p, 'utf8'));
const walk = J('data/walk.json'), kv = J('kernels/defensible/VENDOR-HASHES.json'), mv = J('kernels/matrix/VENDOR.json');
const sets = J('data/regimes/index.json').sets.map((id) => J(`data/regimes/${id}.json`));
const stepOk = (name) => (walk.steps || []).some((s) => s.name === name && s.ok === true);

// the live page, fetched and held to the page law by the estate's own kernel
const { pageLaw, tally } = await import(pathToFileURL(`${DIDY}/page-law.mjs`).href);
const { loadPage } = await import(pathToFileURL(`${DIDY}/page-io.mjs`).href);
const pg = await loadPage(LIVE);
if (!pg.ok) { console.log(`the live page could not be fetched: ${pg.error}`); process.exit(1); }
const L = pageLaw(pg.html, { assets: pg.assets, design: true }), t = tally(L);
const s8 = { pageLaw: L.pass ? 'pass' : 'fail', credits: (L.credits.konomi === 'verbatim' ? 1 : 0) + (L.credits.gary === 'verbatim' ? 1 : 0), hedging: t['no-hedging'], pricing: t['no-pricing'], demo: t['no-demo'], design: t.design, creditFaults: t.credits, measuredOn: pg.url };

// S7: the contact form's fields, read off the live page
const form = (pg.html.match(/<form\b[^>]*id="sc-contact"[\s\S]*?<\/form>/i) || [''])[0];
const fields = [...form.matchAll(/<(input|textarea|select)\b[^>]*>/gi)].map((m) => ({ tag: m[1].toLowerCase(), name: (m[0].match(/\sname="([^"]+)"/) || [, ''])[1], type: (m[0].match(/\stype="([^"]+)"/) || [, ''])[1] }));
const contactFields = fields.map((f) => f.name).filter(Boolean);
const clientDataFields = fields.filter((f) => !['name', 'organisation', 'email'].includes(f.name) || f.type === 'file' || f.tag === 'textarea').length;

// S4: the walk's answer for every obligation against the answer its row was planted with
const plain = { planted: 0, found: 0 }, gaps = { planted: 0, refused: 0 }, traps = { planted: 0, routed: 0 };
for (const s of sets) for (const r of s.rows) {
  const truth = r.evidence.sample.truth, got = walk.rows[r.id];
  if (truth === 'evidenced') { plain.planted++; if (got && got.status === 'evidenced' && got.cites > 0) plain.found++; }
  else if (truth === 'refused') { gaps.planted++; if (got && got.status === 'refused' && got.cites === 0) gaps.refused++; }
  else { traps.planted++; if (got && got.status === 'to-a-person') traps.routed++; }
}

const prior = (() => { try { return J('data/run.json'); } catch { return {}; } })();
const run = {
  format: 'sovereign-compliance-run/1',
  at: new Date().toISOString().slice(0, 10),
  live: LIVE,
  s1: {
    toolLoaded: stepOk('the page loads with no script error'),
    sampleMapped: stepOk('the sample evidence is mapped for every standard'),
    citeOrRefuseSeen: stepOk('a mapping quotes the exact page and line (cite-or-refuse: the cite)') && stepOk('an obligation no file carries is refused, not invented (cite-or-refuse: the refusal)'),
    packExported: stepOk('export the evidence pack (a real pack file, with the decisions on it)') && stepOk('export the re-runnable receipt (a real receipt file)'),
    offOriginDataCalls: walk.offOrigin.length + walk.bodyCalls.length,
    measuredIn: 'headless Chrome, scripts/walk.mjs (record in data/walk.json)',
    walkSteps: `${walk.passed}/${walk.total}`,
  },
  engine: { kernelFiles: Object.keys(kv.files).length, kernelIdentical: kv.count, matrixIdentical: mv.count === 1, kernelSource: `defensible-review@${String(kv.commit).slice(0, 7)}`, matrixSource: `sovereign-law@${String(mv.commit).slice(0, 7)}` },
  s3: prior.s3 || { numbers: 0, sourced: 0, invented: 0 },
  s4: { plain, gaps, traps, invented: walk.verifyAll.failed + (walk.receiptCheck.clean ? 0 : 1), standards: walk.regimes.length, obligations: Object.keys(walk.rows).length, files: walk.files },
  s5: { hard: { planted: walk.hard.length, found: walk.hard.filter((h) => h.found).length }, files: walk.hard.map((h) => ({ file: h.file, row: h.row, found: h.found })) },
  s6: { verified: walk.auditor.verified === true, checks: walk.auditor.checks, failed: walk.auditor.failed, tamperCaught: walk.auditor.tamperCaught === true },
  s7: { contactFields, clientDataFields },
  s8,
  s9: prior.s9 || { rows: 0, shown: 0, proven: 0, unbacked: 0, withheld: 0, regimes: 0 },
  sample: { files: walk.files, obligations: Object.keys(walk.rows).length, by: walk.map.total, mapMs: walk.mapMs },
};
writeFileSync('data/run.json', JSON.stringify(run, null, 1) + '\n');
console.log(`S1 walk ${run.s1.walkSteps}, off-origin + body calls ${run.s1.offOriginDataCalls} · S4 planted found ${plain.found}/${plain.planted}, gaps refused ${gaps.refused}/${gaps.planted}, traps routed ${traps.routed}/${traps.planted}, invented ${run.s4.invented} · S5 in other words ${run.s5.hard.found}/${run.s5.hard.planted} · S6 auditor ${run.s6.checks} checks, ${run.s6.failed} failed, altered pack caught ${run.s6.tamperCaught} · S7 fields ${contactFields.join('/')} (+${clientDataFields} others) · S8 page law ${s8.pageLaw} (credits ${s8.credits}, hedging ${s8.hedging}, pricing ${s8.pricing}, framing ${s8.demo}, design ${s8.design})`);
console.log('wrote data/run.json — now: node scripts/matrix-check.mjs --write && node scripts/sources.mjs --write');
