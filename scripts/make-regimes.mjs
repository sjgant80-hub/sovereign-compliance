// make-regimes.mjs — write data/regimes/*.json (and index.json) from the tables in scripts/regimes/. The files it writes are the product's
// data: the console and the matrix read nothing else, and a new regime is one more table here (or one more hand-written file there) with
// its id in index.json. No engine file names a regulation.
//   node scripts/make-regimes.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { ISO_42001, ISO_27001, ISO_9001, ISO_45001 } from './regimes/iso.mjs';
import { UK } from './regimes/uk.mjs';
import { SOC2 } from './regimes/soc2.mjs';

// ISO 9001:2015's own edition note: the national standards body's catalogue lists it as superseded
ISO_9001.exposure = [{ id: 'x_iso9001_superseded', claim: 'ISO 9001:2015 is a superseded edition: the Irish national standards body lists it as superseded from 21 September 2026 by ISO 9001:2026. The clauses mapped here are the 2015 edition\'s.',
  cite: { label: 'NSAI catalogue: I.S. EN ISO 9001:2015', url: 'https://shop.standards.ie/en-ie/standards/i-s-en-iso-9001-2015-865365_saig_nsai_nsai_2058210/', quote: ['Superseded date 21-09-2026', 'Superseded by I.S. EN ISO 9001:2026'] } }];

const SETS = [ISO_42001, ISO_27001, ISO_9001, ISO_45001, UK, SOC2];
mkdirSync('data/regimes', { recursive: true });
let rows = 0;
for (const s of SETS) {
  const body = { format: 'compliance-regime/1', id: s.id, title: s.title, note: s.note, regimes: s.regimes, rows: s.rows, exposure: s.exposure || [] };
  writeFileSync(`data/regimes/${s.id}.json`, JSON.stringify(body, null, 1) + '\n');
  rows += s.rows.length;
  const ids = new Set(s.rows.map((r) => r.id));
  if (ids.size !== s.rows.length) throw new Error(`${s.id}: two rows share an id`);
  for (const r of s.rows) if (!/^\w+$/.test(r.id)) throw new Error(`${r.id}: a row id is letters, digits and underscores (the proof templates read it as a path)`);
  if (s.rows.length > 40) throw new Error(`${s.id}: the kernel reads at most 40 issues in one review; split this set into two files`);
}
writeFileSync('data/regimes/index.json', JSON.stringify({ note: 'The obligation sets the compliance matrix and the console render, in order. Each set is the file data/regimes/<id>.json. A new regime is a new data file in this folder, named here: no engine file is touched.', sets: SETS.map((s) => s.id) }, null, 1) + '\n');
console.log(`${SETS.length} obligation sets · ${rows} obligations · wrote data/regimes/`);
