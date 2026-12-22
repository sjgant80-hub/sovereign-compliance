// make-sample-pack.mjs — the sample pack the auditor tab opens with one click: the evidence pack and the receipt for the sample evidence set
// under ISO/IEC 27001, with the sign-offs of a made-up officer on a fixed date, made here by the same gated layer the page runs. The receipt
// holds no clock, so the same files give the same machine record; only the sign-offs carry the date set below.
//   node scripts/make-sample-pack.mjs
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { readDoc, buildBundle } from '../kernels/defensible/src/read.mjs';
import { reviewBundle } from '../kernels/defensible/src/review.mjs';
import { makeReceipt } from '../kernels/defensible/src/receipt.mjs';
import { sha256, hex } from '../kernels/defensible/vendor/light/sha256.mjs';
import E from '../src/evidence.mjs';

const walk = (d, o = []) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };
const root = 'sample/evidence', te = new TextEncoder();
const files = JSON.parse(readFileSync('sample/manifest.json', 'utf8')).files;
const bundle = buildBundle(files.map((n) => readDoc(n, new Uint8Array(readFileSync(join(root, n))))));
const set = JSON.parse(readFileSync('data/regimes/iso-27001.json', 'utf8')), org = JSON.parse(readFileSync('sample/org.json', 'utf8'));
const b = E.briefFor(set, { name: org.name, identifiers: [org.name, ...org.identifiers] });
const review = reviewBundle(bundle, b.brief), results = E.mapEvidence(set, review.findings, b.brief);
// the engine the page names in a receipt: the kernel files, the matrix engine and this layer, hashed together (the same sum the console takes)
const k = JSON.parse(readFileSync('kernels/defensible/VENDOR-HASHES.json', 'utf8')), m = JSON.parse(readFileSync('kernels/matrix/VENDOR.json', 'utf8'));
const ev = readFileSync('src/evidence.mjs', 'utf8').split('\r\n').join('\n');
const engine = { kernels: hex(sha256(te.encode(`${JSON.stringify(k.files)}\n${m.sha256}\n${hex(sha256(te.encode(ev)))}`))).slice(0, 32) };
const base = makeReceipt({ bundle, protocol: b.brief, findings: review.findings, engine });
const decisions = { i27001_a8_15: { action: 'agree' }, i27001_c9_2: { action: 'agree' }, i27001_a8_16: { action: 'overturn' }, i27001_a8_12: { action: 'acknowledge' }, i27001_c6_1_3: { action: 'defer' } };
const applied = E.applyDecisions(base, results, decisions, 'A. Sample Officer', '2026-12-22');
const acks = E.chainAcks(applied.receipt.head, applied.gaps, 'A. Sample Officer', '2026-12-22');
const pack = E.packOf({ set, org: { name: org.name, identifiers: [org.name, ...org.identifiers] }, bundle, receipt: applied.receipt, results, acks });
const v = E.verifyPack(pack, applied.receipt, bundle);
if (!v.ok) { console.error('the sample pack does not verify', v.checks.filter((c) => !c.ok)); process.exit(1); }
mkdirSync('sample/pack', { recursive: true });
writeFileSync('sample/pack/evidence-pack-iso-27001.json', JSON.stringify(pack, null, 1));
writeFileSync('sample/pack/compliance-receipt-iso-27001.json', JSON.stringify(applied.receipt, null, 1));
console.log(`sample pack: ${pack.summary.total} obligations (${pack.summary.evidenced} evidenced, ${pack.summary.refused} refused, ${pack.summary.toAPerson} for a person) · ${applied.signed} sign-offs · ${acks.length} acknowledgements · ${v.checks.length} checks pass`);
