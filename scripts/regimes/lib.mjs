// lib.mjs — the shared shape of an obligation row, so the six regime files are written as tables and come out as data.
// A regime is a data file (data/regimes/<id>.json) in the matrix engine's format (compliance-regime/1: id, regime, obligation,
// cite, feature, scope, proof) plus one block the console reads: `evidence`, the words the gated kernel looks for in the
// records an organisation loads, and what the sample set holds for it. The engine (kernels/matrix/matrix.mjs) ignores
// `evidence`; the console (src/evidence.mjs) reads nothing else. Nothing here is a regulation: each row's words are read
// back from its primary source by scripts/verify-cites.mjs, and a row whose words are not found is withheld by the engine.

// the proof cells: every number is read from a recorded artifact (the live walk, the gate record, the kernel hashes)
export const OFF = '{walk.offOrigin.length} off-origin calls, {walk.bodyCalls.length} request bodies';
const WALK = 'data/walk.json';
const KINDS = {
  // nothing travels: the network record of the live walk
  arch: { text: OFF, checks: [{ artifact: 'walk', path: 'offOrigin.length', expect: 0 }, { artifact: 'walk', path: 'bodyCalls.length', expect: 0 }] },
  // the hash-chained receipt re-ran clean on the live walk
  rcpt: { text: 'a {walk.receiptExport.entries}-entry hash-chained receipt re-ran clean', checks: [{ artifact: 'walk', path: 'receiptExport.entries', min: 1 }, { artifact: 'walk', step: 're-run the receipt in the tab: the chain is whole and every citation reads back' }] },
  // a reviewer's decision is chained onto the receipt under their name
  sign: { text: '{walk.signoff.signoffs} reviewer sign-off chained onto it', checks: [{ artifact: 'walk', path: 'signoff.signoffs', min: 1 }, { artifact: 'walk', step: 'a reviewer signs off a mapping and it is chained onto the receipt' }] },
  // the engine is the gated product's: mutation gate and byte-identical kernel files
  gate: { text: 'mutation gate {gates.killed}/{gates.total}, {vendor.count} kernel files byte-identical to the live product', checks: [{ artifact: 'gates', path: 'clean', expect: true }, { artifact: 'vendor', path: 'count', min: 1 }], href: 'data/gates.json' },
};
const TRUTH = {
  evidenced: (id) => ({ text: `on the live walk's sample set it came out {walk.rows.${id}.status}; lines cited and read back from the files: {walk.rows.${id}.cites}`, checks: [{ artifact: 'walk', path: `rows.${id}.status`, expect: 'evidenced' }, { artifact: 'walk', path: `rows.${id}.cites`, min: 1 }] }),
  refused: (id) => ({ text: `on the live walk's sample set it came out {walk.rows.${id}.status}; lines cited: {walk.rows.${id}.cites}, because no file there carries it`, checks: [{ artifact: 'walk', path: `rows.${id}.status`, expect: 'refused' }, { artifact: 'walk', path: `rows.${id}.cites`, expect: 0 }] }),
  'to-a-person': (id) => ({ text: `on the live walk's sample set it came out {walk.rows.${id}.status}: the only line there does not stand as evidence, so a person decides`, checks: [{ artifact: 'walk', path: `rows.${id}.status`, expect: 'to-a-person' }] }),
};

/** proofOf(id, truth, kinds) → the row's proof: what the sample run did with this obligation, and the record of whatever else the row answers */
export function proofOf(id, truth, kinds = []) {
  const t = TRUTH[truth](id), parts = [t], href = kinds.includes('gate') ? 'data/gates.json' : WALK;
  for (const k of kinds) parts.push(KINDS[k]);
  return { text: parts.map((p) => p.text).join('; '), href, checks: parts.flatMap((p) => p.checks) };
}

/** row({...}) → one obligation row of an obligation set */
export function row({ id, regime, ref, title, obligation, cite, feature, scope, anchors, support = [], want, truth, family, kinds = [] }) {
  return {
    id, regime, ref, title, obligation, cite, feature, ...(scope ? { scope } : {}),
    proof: proofOf(id, truth, kinds),
    evidence: { anchors, support, want, sample: { truth, family } },
  };
}

/** the three sample families: a record that is there, a gap that is not, and a line that must not stand as evidence */
export const FAMILY = { evidenced: 'plain', refused: 'gap', 'to-a-person': 'trap' };
