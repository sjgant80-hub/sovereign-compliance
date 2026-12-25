// console.mjs — the working console. It runs the live, gated cite-or-refuse kernel in this tab, on the compliance officer's own files:
//   map workflow     a standard (an obligation set, data/regimes/<id>.json) + the officer's own records -> readDoc -> buildBundle ->
//                    reviewBundle(bundle, brief written from the data) -> each obligation evidenced by a quoted line, refused, or sent
//                    to a person -> the officer signs each mapping -> export the evidence pack, the audit report and the receipt
//   verify workflow  the auditor loads the files, the pack and the receipt; the page re-runs the chain, reads every citation back from
//                    the files and re-derives every obligation from the receipt
// The kernel and the matrix engine here are vendored BYTE-FOR-BYTE from the live products (kernels/, hash-pinned); src/evidence.mjs is the
// one mutation-gated layer between them. Nothing is uploaded: every file is read, mapped and exported in this tab. This module is loaded as
// its own ES module and is never part of the baked page script.
import { readDoc, buildBundle } from '../kernels/defensible/src/read.mjs';
import { reviewBundle, compile, evidenceOf } from '../kernels/defensible/src/review.mjs';
import { makeReceipt } from '../kernels/defensible/src/receipt.mjs';
import { sha256, hex } from '../kernels/defensible/vendor/light/sha256.mjs';
import M from '../kernels/matrix/matrix.mjs';
import E from '../src/evidence.mjs';
import { mountRecord } from '../kernels/store/record/panel.mjs';
import { bound } from '../kernels/store/page/lock.mjs';
import { matterFor, pagesOf } from '../kernels/keep/keep.mjs';
import { reportHTML } from './report.mjs';

const $ = (id) => document.getElementById(id);
const te = new TextEncoder();
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SAY = {
  evidenced: { lab: 'Evidenced', cls: 'cy' },
  refused: { lab: 'Refused', cls: 'rd' },
  'to-a-person': { lab: 'For a person', cls: 'gd' },
};
const PUBLIC = 'https://sjgant80-hub.github.io/sovereign-compliance/';

const S = { sets: {}, order: [], cites: null, docs: [], shut: [], sample: false, sampleName: '', bundle: null, runs: {}, decisions: {}, regime: '', filter: 'all', engine: null, vdocs: [], vshut: [], vjson: [], vlast: null };
const take = (e) => { const files = [...e.target.files]; e.target.value = ''; return files; };
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const getBytes = async (p) => new Uint8Array(await (await fetch(p)).arrayBuffer());

// ---- the standards: every obligation set named in data/regimes/index.json; only a row whose citation is on record as found is offered ----
async function loadRegimes() {
  const index = await getJSON('data/regimes/index.json');
  S.cites = await getJSON('data/cites.json');
  for (const id of (index && index.sets) || []) {
    const set = await getJSON(`data/regimes/${id}.json`);
    if (!set) continue;
    const groups = (set.regimes || []).map((g) => g.id);
    const rows = (set.rows || []).filter((r) => M.problems(r, groups).length === 0 && M.verified(r, S.cites));
    S.sets[id] = { ...set, rows, withheld: (set.rows || []).length - rows.length };
    S.order.push(id);
  }
  const sel = $('sc-regime');
  if (sel) sel.innerHTML = S.order.map((id) => `<option value="${esc(id)}">${esc(E.shortTitle(S.sets[id]))} · ${S.sets[id].rows.length} obligations</option>`).join('');
  S.regime = S.order[0] || '';
  showRegimeNote();
}
const currentSet = () => S.sets[S.regime];
function showRegimeNote() {
  const el = $('sc-regime-note'), set = currentSet();
  if (el) el.innerHTML = set ? esc(set.regimes.map((g) => g.name).join(' · ')) : '';
}

// ---- engine identity: the hash of the vendored kernel, the matrix engine and the evidence layer, so a receipt names the exact code that ran ----
async function engineId() {
  if (S.engine) return S.engine;
  try {
    const k = await (await fetch('kernels/defensible/VENDOR-HASHES.json')).json(), m = await (await fetch('kernels/matrix/VENDOR.json')).json();
    const ev = await (await fetch('src/evidence.mjs')).text();
    S.engine = { kernels: hex(sha256(te.encode(`${JSON.stringify(k.files || k)}\n${m.sha256}\n${hex(sha256(te.encode(ev.split('\r\n').join('\n'))))}`))).slice(0, 32) };
  } catch { S.engine = { kernels: 'vendored' }; }
  return S.engine;
}

// ---- the organisation and its own words ----
function readOrg() {
  const ids = E.identifiers($('sc-names') ? $('sc-names').value : '');
  return { name: ids[0] || '', identifiers: ids };
}
function readWords(set) {
  const t = E.termsFromText($('sc-words') ? $('sc-words').value : '', set.rows), el = $('sc-words-status');
  const n = Object.values(t.terms).reduce((a, w) => a + w.length, 0);
  if (el) el.innerHTML = t.problems.length ? `<span class="fail">${esc(t.problems.join('; '))}</span>` : n ? `<span class="pass">${n} of your own words added for ${Object.keys(t.terms).length} obligation${Object.keys(t.terms).length === 1 ? '' : 's'}; they are hashed into the receipt.</span>` : '';
  return t;
}

// ---- files ----
// a file held by another program, or not fully on this computer yet, cannot be opened by the page: it is named, never dropped in silence
const notOpened = (names) => (names.length ? `Not opened, so not read: ${names.join(', ')}. Close ${names.length === 1 ? 'it' : 'them'} in other programs, or finish the download, then add ${names.length === 1 ? 'it' : 'them'} again.` : '');
function renderFileList(listId, docs, shut = []) {
  const el = $(listId); if (!el) return;
  const not = shut.length ? `<p class="fail">${esc(notOpened(shut))}</p>` : '';
  if (!docs.length) { el.innerHTML = not || '<span class="hint">No files chosen yet.</span>'; return; }
  const read = docs.filter((d) => d.state === 'read').length, part = docs.filter((d) => d.state === 'partial').length, un = docs.filter((d) => d.state === 'unread').length;
  el.innerHTML = `<b>${docs.length}</b> file${docs.length === 1 ? '' : 's'} read on this device · ${read} read, ${part} part-read, ${un} a person must open` +
    `<div class="sc-chips">${docs.slice(0, 40).map((d) => `<span class="sc-chip ${d.state}">${esc((d.name || '').split('/').pop())}</span>`).join('')}${docs.length > 40 ? `<span class="sc-chip">+${docs.length - 40} more</span>` : ''}</div>` + not;
}
/** readFiles(list, docs, shut) → adds each file to docs, or its name to shut when it cannot be opened; one that opens at a second try leaves shut */
async function readFiles(fileList, docs, shut) {
  for (const f of [...fileList].filter((x) => x && x.name)) {
    const name = f.webkitRelativePath || f.name, was = shut.indexOf(name);
    try { docs.push(readDoc(name, new Uint8Array(await f.arrayBuffer()))); if (was >= 0) shut.splice(was, 1); } catch { if (was < 0) shut.push(name); }
  }
}
async function addFiles(fileList) {
  const files = [...fileList].filter((f) => f && f.name);
  if (!files.length) return;
  if (S.sample) resetFiles();   // a company's own files are never read beside the made-up ones
  say(`Reading ${files.length} file${files.length === 1 ? '' : 's'} on this device…`);
  await readFiles(files, S.docs, S.shut);
  S.bundle = S.docs.length ? buildBundle(S.docs) : null; S.runs = {}; S.decisions = {};
  renderFileList('sc-filelist', S.docs, S.shut); render(); say(''); setExportState();
}
function resetFiles() {
  if (S.sample && readOrg().name === S.sampleName) { $('sc-names').value = ''; $('sc-words').value = ''; }   // nor under the made-up company's name
  S.docs = []; S.shut = []; S.sample = false; S.bundle = null; S.runs = {}; S.decisions = {};
  renderFileList('sc-filelist', S.docs); render(); setExportState();
  if (S.record) S.record.fresh();   // a name typed for the last company's record is not kept for the next one's files
}
function say(msg, bad) { const el = $('sc-summary'); if (el && msg !== undefined) el.innerHTML = msg ? (bad ? `<span class="fail">${esc(msg)}</span>` : `<span class="hint">${esc(msg)}</span>`) : ''; }

// ---- the mapping ----
function mapRegime(id) {
  const set = S.sets[id], org = readOrg();
  if (!set) return null;
  if (!S.bundle || !S.docs.length) { say('Choose some files, or load the sample evidence, first.', true); return null; }
  if (!org.identifiers.length) { say('Add the names your records carry (your company, your systems) so the console knows which files are yours.', true); return null; }
  const words = readWords(set), b = E.briefFor(set, { ...org, terms: words.terms });
  if (!b.ok) { say(b.problems.join('; '), true); return null; }
  const review = reviewBundle(S.bundle, b.brief);
  if (!review.ok) { say(review.why, true); return null; }
  const results = E.mapEvidence(set, review.findings, b.brief);
  const m = compile(b.brief), unnamed = S.bundle.docs.filter((d) => d.state !== 'unread' && evidenceOf(m, d).entity.length === 0).map((d) => d.name);
  S.runs[id] = { id, set, org, brief: b.brief, review, results, receipt: null, summary: E.summarise(results), words: words.terms, unnamed };
  S.decisions[id] = {};
  return S.runs[id];
}
function runMap() { mapRegime(S.regime); render(); setExportState(); }
function mapAll() { for (const id of S.order) mapRegime(id); render(); setExportState(); }

function citeHTML(c) {
  return `<div class="sc-cite"><span class="sc-at">${esc(c.name)} · p${c.page} · line ${c.from}${c.to !== c.from ? '–' + c.to : ''}</span><blockquote>${esc(c.text)}</blockquote><span class="hint">stands on: “${esc(c.term)}”</span></div>`;
}
function signChoices(status, cur) {
  const o = status === 'refused'
    ? [['', '— no decision'], ['acknowledge', 'Acknowledge the gap'], ['defer', 'Send to a person']]
    : [['', '— rely on the machine\'s answer'], ['agree', 'Agree: this evidences it'], ['defer', 'Send to a person'], ['overturn', 'Overturn: it does not evidence it']];
  return o.map(([v, t]) => `<option value="${v}"${(cur || '') === v ? ' selected' : ''}>${t}</option>`).join('');
}
function cardHTML(r, row, run) {
  const sy = SAY[r.status], cur = (S.decisions[run.id] || {})[r.id];
  const doubts = r.doubts.length ? `<div class="sc-doubt"><b>For a person:</b> ${r.cites.length ? 'these lines do not stand as evidence' : 'the only lines found do not stand as evidence'}. They deny the obligation's word, or touch it only in passing.${r.doubts.map(citeHTML).join('')}</div>` : '';
  const refused = r.status === 'refused' ? `<div class="sc-refused"><b>No evidence found</b> for ${esc(r.ref)}, ${esc(r.title)}, in the ${S.docs.length} file${S.docs.length === 1 ? '' : 's'} read. It looks for ${esc(row.evidence.want)}.</div>` : '';
  const sign = `<div class="sc-sign-wrap"><span class="hint">Your decision:</span> <select class="sc-sign" data-row="${esc(r.id)}" aria-label="Your decision on ${esc(r.ref)}, ${esc(r.title)}">${signChoices(r.status, cur && cur.action)}</select></div>`;
  return `<div class="sc-find ${sy.cls}" data-status="${esc(r.status)}"><div class="sc-find-head"><span class="tag ${sy.cls}">${sy.lab}</span><b>${esc(r.ref)} · ${esc(r.title)}</b><span class="hint">${r.cites.length} line${r.cites.length === 1 ? '' : 's'} cited</span></div><p class="sc-ob">${esc(row.obligation)}</p>${r.cites.map(citeHTML).join('')}${doubts}${refused}<span class="sc-src">Source: <a href="${esc(row.cite.url)}" target="_blank" rel="noopener">${esc(row.cite.label)} ↗</a></span>${sign}</div>`;
}
function render() {
  const run = S.runs[S.regime], set = currentSet();
  if ($('sc-results')) $('sc-results').innerHTML = '';
  if ($('sc-filter')) $('sc-filter').innerHTML = '';
  signStatus();
  if (!run || !set) return;
  const s = run.summary, u = run.review.summary;
  const parts = [u.unreadFiles && `${u.unreadFiles} file${u.unreadFiles === 1 ? '' : 's'}`, u.unreadPages && `${u.unreadPages} page${u.unreadPages === 1 ? '' : 's'}`].filter(Boolean);
  const unread = parts.length ? ` · <span class="fail">${parts.join(' and ')} a person must open</span>` : '';
  const unnamed = run.unnamed.length ? ` · <span class="hint">${run.unnamed.length} file${run.unnamed.length === 1 ? '' : 's'} name none of your organisation's names, so ${run.unnamed.length === 1 ? 'it is' : 'they are'} not read as your evidence</span>` : '';
  const sum = $('sc-summary'); if (sum) sum.innerHTML = `<b>${s.total}</b> obligations mapped · <span class="pass">${s.evidenced} evidenced</span> · <span class="fail">${s.refused} refused</span> · ${s.toAPerson} for a person · ${s.citations} lines cited${unread}${unnamed}. Every line is quoted to its page and line, or refused.`;
  const keys = [['all', 'All', s.total], ['evidenced', 'Evidenced', s.evidenced], ['refused', 'Refused', s.refused], ['to-a-person', 'For a person', s.toAPerson]];
  if ($('sc-filter')) $('sc-filter').innerHTML = keys.map(([k, t, n]) => `<button type="button" data-f="${k}" aria-pressed="${S.filter === k}">${t} · ${n}</button>`).join('');
  const rowOf = (id) => set.rows.find((r) => r.id === id);
  const show = run.results.filter((r) => S.filter === 'all' || r.status === S.filter);
  if ($('sc-results')) $('sc-results').innerHTML = show.map((r) => cardHTML(r, rowOf(r.id), run)).join('');
}

// ---- the officer's sign-off: a decision on a mapping, chained onto the receipt by the kernel's sign(), or acknowledged as a gap ----
function onSign(e) {
  const sel = e.target.closest ? e.target.closest('.sc-sign') : null; if (!sel) return;
  const id = sel.getAttribute('data-row'), d = (S.decisions[S.regime] = S.decisions[S.regime] || {});
  if (!sel.value) delete d[id]; else d[id] = { action: sel.value };
  signStatus();
  if (S.record) S.record.refresh();
}
function signStatus() {
  const el = $('sc-sign-status'); if (!el) return;
  const n = Object.keys(S.decisions[S.regime] || {}).length, reviewer = $('sc-reviewer') && $('sc-reviewer').value.trim();
  el.innerHTML = n === 0 ? '<span class="hint">Optional: record your own decision on any obligation above; it is chained onto the receipt.</span>'
    : reviewer ? `<span class="pass">${n} decision${n === 1 ? '' : 's'} recorded, to be signed by ${esc(reviewer)} on the receipt.</span>`
    : `<span class="fail">${n} decision${n === 1 ? '' : 's'} recorded. Add your name below to sign ${n === 1 ? 'it' : 'them'} onto the receipt.</span>`;
}
async function receiptFor(id) {
  const run = S.runs[id]; if (!run) return null;
  if (!run.receipt) run.receipt = makeReceipt({ bundle: S.bundle, protocol: run.brief, findings: run.review.findings, engine: await engineId() });
  return run.receipt;
}
// the receipt with the officer's decisions chained on, the gaps acknowledged after it, and the pack made from both
async function finalFor(id) {
  const base = await receiptFor(id); if (!base) return null;
  const run = S.runs[id], reviewer = $('sc-reviewer') ? $('sc-reviewer').value.trim() : '', at = new Date().toISOString().slice(0, 10);
  const applied = reviewer ? E.applyDecisions(base, run.results, S.decisions[id] || {}, reviewer, at) : { receipt: base, signed: 0, gaps: [], skipped: [] };
  const acks = E.chainAcks(applied.receipt.head, applied.gaps, reviewer, at);
  const pack = E.packOf({ set: run.set, org: run.org, bundle: S.bundle, receipt: applied.receipt, results: run.results, acks });
  return { run, receipt: applied.receipt, pack, signed: applied.signed, acks, skipped: applied.skipped };
}

// ---- export: the pack, the report and the receipt; nothing leaves the device unless the officer saves it ----
function download(name, text, type) {
  try { const blob = new Blob([text], { type: type || 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); return true; } catch { return false; }
}
function setExportState() {
  const on = !!S.runs[S.regime];
  for (const id of ['sc-export-pack', 'sc-export-report', 'sc-export-receipt', 'sc-copy', 'sc-verify', 'sc-save']) { const el = $(id); if (el) el.disabled = !on; }
  if (S.record) S.record.refresh();
}
function exportStatus(msg, bad) { const el = $('sc-export-status'); if (el) el.innerHTML = bad ? `<span class="fail">${esc(msg)}</span>` : `<span class="pass">${esc(msg)}</span>`; }
const signedNote = (f) => `${f.signed ? ` with ${f.signed} sign-off${f.signed === 1 ? '' : 's'}` : ''}${f.acks.length ? `${f.signed ? ' and ' : ' with '}${f.acks.length} gap acknowledgement${f.acks.length === 1 ? '' : 's'}` : ''}`;
async function exportPack() {
  const f = await finalFor(S.regime); if (!f) return;
  download(`evidence-pack-${S.regime}.json`, JSON.stringify(f.pack, null, 1)) ? exportStatus(`Saved evidence-pack-${S.regime}.json to your device${signedNote(f)}.`) : exportStatus('Your browser blocked the download.', true);
}
async function exportReceipt() {
  const f = await finalFor(S.regime); if (!f) return;
  download(`compliance-receipt-${S.regime}.json`, JSON.stringify(f.receipt, null, 1)) ? exportStatus(`Saved the re-runnable receipt to your device${signedNote(f)}. Keep it with the pack and the files.`) : exportStatus('Your browser blocked the download.', true);
}
async function exportReport() {
  const f = await finalFor(S.regime); if (!f) return;
  const source = Object.fromEntries(f.run.set.rows.map((r) => [r.id, { obligation: r.obligation, cite: r.cite }]));
  download(`audit-report-${S.regime}.html`, reportHTML(f.pack, { source, url: PUBLIC }), 'text/html') ? exportStatus(`Saved audit-report-${S.regime}.html to your device. Open it, or print it.`) : exportStatus('Your browser blocked the download.', true);
}
function showChecks(listId, v) {
  const ul = $(listId); if (!ul) return;
  ul.innerHTML = v.checks.map((c) => `<li class="${c.ok ? 'ok' : 'no'}">${esc(c.name)}${c.detail ? ` <span class="hint">(${esc(c.detail)})</span>` : ''}</li>`).join('');
}
async function verifyHere() {
  const f = await finalFor(S.regime); if (!f) return;
  const v = E.verifyPack(f.pack, f.receipt, S.bundle);
  showChecks('sc-check-list', v);
  exportStatus(v.ok ? `The pack re-runs clean on this device: the chain is whole${signedNote(f)}, and every citation reads back from your files.` : 'A check failed: see the list below.', !v.ok);
}
async function copySummary() {
  const run = S.runs[S.regime]; if (!run) return; const s = run.summary;
  const text = `${E.shortTitle(run.set)} · ${run.org.name}\n${s.total} obligations: ${s.evidenced} evidenced, ${s.refused} refused, ${s.toAPerson} for a person; ${s.citations} lines cited.\n` + run.results.filter((r) => r.status !== 'evidenced').map((r) => `  ${r.status}: ${r.ref} ${r.title}`).join('\n') + '\nNothing was uploaded.';
  try { await navigator.clipboard.writeText(text); exportStatus('Summary copied to the clipboard.'); } catch { exportStatus('Copy is blocked here: use the downloads instead.', true); }
}
function saveLocal() {
  const run = S.runs[S.regime]; if (!run) return;
  try { localStorage.setItem('sovereign-compliance:last', JSON.stringify({ at: Date.now(), regime: S.regime, organisation: run.org.name, summary: run.summary })); exportStatus('Saved a record of this mapping in this browser only.'); } catch { exportStatus('This browser would not save locally.', true); }
}

// ---- the shared record: every cited line that stands, for every standard mapped, unless the officer overturned it or sent it to a person ----
const pageText = (doc, page) => { const d = S.bundle && S.bundle.docs.find((x) => x.id === doc), p = d && d.pages[page - 1]; return p ? p.lines.join('\n') : ''; };
function provedLines() {
  return Object.values(S.runs).flatMap((run) => run.results
    .filter((r) => r.status === 'evidenced' && !['overturn', 'defer'].includes(((S.decisions[run.id] || {})[r.id] || {}).action))
    .flatMap((r) => r.cites.map((c) => ({ product: 'Sovereign Compliance', about: `${run.org.name}: ${E.shortTitle(run.set)} ${r.ref} ${r.title}`, says: 'is evidenced by the line', quote: c.text, source: pageText(c.doc, c.page), where: `${c.name}, page ${c.page}` }))));
}

// ---- the sample: the records of a made-up organisation, so a cold visitor sees evidenced, refused and for-a-person answers at once ----
async function loadSample() {
  try {
    say('Loading the sample evidence on this device…');
    const man = await (await fetch('sample/manifest.json')).json(), org = await (await fetch('sample/org.json')).json();
    resetFiles();
    for (const rel of man.files) { try { S.docs.push(readDoc(rel, await getBytes('sample/evidence/' + rel))); } catch { /* skip */ } }
    S.bundle = buildBundle(S.docs); S.sample = true; S.sampleName = org.name;
    if ($('sc-names')) $('sc-names').value = [org.name, ...org.identifiers].join(', ');
    if ($('sc-words')) $('sc-words').value = org.words || '';
    renderFileList('sc-filelist', S.docs); runMap();
  } catch (e) { say(`The sample could not be loaded: ${e.message}`, true); }
}

// ---- the auditor: the files, the pack and the receipt in; every check, out ----
async function vAddFiles(list) { await readFiles(list, S.vdocs, S.vshut); renderFileList('sc-v-filelist', S.vdocs, S.vshut); }
async function vAddJson(list) {
  for (const f of [...list]) { try { S.vjson.push({ name: f.name, json: JSON.parse(await f.text()) }); } catch { S.vjson.push({ name: f.name, json: null }); } }
  const el = $('sc-v-jsonlist'); if (el) el.innerHTML = S.vjson.map((j) => `<span class="sc-chip ${j.json ? 'read' : 'unread'}">${esc(j.name)}</span>`).join('');
}
// the files are matched to the pack by what is in them: the pack names each file by name and SHA-256, so a folder picked under another name,
// or files picked without their folders, still line up. A file the pack names that was not loaded, or one loaded that the pack does not name, is a failed check.
function matchByHash(docs, pack) {
  const pool = new Map();
  for (const f of (pack.bundle && pack.bundle.files) || []) pool.set(f.sha256, [...(pool.get(f.sha256) || []), f.name]);
  const out = [], extra = [];
  for (const d of docs) { const names = pool.get(d.sha256); if (names && names.length) out.push({ ...d, name: names.shift() }); else { out.push(d); extra.push(d.name); } }
  return { docs: out, extra, missing: [...pool.values()].flat() };
}
function runVerify() {
  const out = $('sc-v-summary');
  const pack = (S.vjson.find((j) => j.json && j.json.format === E.FORMAT) || {}).json, receipt = (S.vjson.find((j) => j.json && j.json.format === 'defensible-receipt/1') || {}).json;
  if (!pack || !receipt) { if (out) out.innerHTML = '<span class="fail">Load the evidence pack and the receipt (two JSON files).</span>'; return null; }
  if (!S.vdocs.length) { if (out) out.innerHTML = '<span class="fail">Load the evidence files the pack was made from.</span>'; return null; }
  const m = matchByHash(S.vdocs, pack), v = E.verifyPack(pack, receipt, buildBundle(m.docs));
  v.checks.push({ name: 'every file the pack names is among the files you loaded', ok: m.missing.length === 0, ...(m.missing.length ? { detail: m.missing.slice(0, 4).join(', ') } : {}) });
  v.checks.push({ name: 'no file you loaded is outside the pack', ok: m.extra.length === 0, ...(m.extra.length ? { detail: m.extra.slice(0, 4).join(', ') } : {}) });
  v.ok = v.checks.every((x) => x.ok);
  S.vlast = { ok: v.ok, checks: v.checks.length, failed: v.checks.filter((x) => !x.ok).length };
  showChecks('sc-v-out', v);
  if (out) out.innerHTML = v.ok ? `<span class="pass">The pack re-runs clean.</span> ${v.checks.length} checks passed: the chain is whole, every citation reads back from the files, and every obligation re-derives from the receipt.` : `<span class="fail">The pack does not re-run: ${S.vlast.failed} of ${v.checks.length} checks failed.</span>`;
  return v;
}
function vClear() { S.vdocs = []; S.vshut = []; S.vjson = []; S.vlast = null; renderFileList('sc-v-filelist', S.vdocs); const j = $('sc-v-jsonlist'); if (j) j.innerHTML = ''; for (const id of ['sc-v-summary', 'sc-v-out']) { const el = $(id); if (el) el.innerHTML = ''; } }
async function vSample() {
  try {
    const man = await (await fetch('sample/manifest.json')).json();
    S.vdocs = []; S.vjson = [];
    for (const rel of man.files) S.vdocs.push(readDoc(rel, await getBytes('sample/evidence/' + rel)));
    for (const n of ['sample/pack/evidence-pack-iso-27001.json', 'sample/pack/compliance-receipt-iso-27001.json']) S.vjson.push({ name: n.split('/').pop(), json: await (await fetch(n)).json() });
    renderFileList('sc-v-filelist', S.vdocs);
    const el = $('sc-v-jsonlist'); if (el) el.innerHTML = S.vjson.map((j) => `<span class="sc-chip read">${esc(j.name)}</span>`).join('');
    runVerify();
  } catch (e) { const out = $('sc-v-summary'); if (out) out.innerHTML = `<span class="fail">The sample pack could not be loaded: ${esc(e.message)}</span>`; }
}

// ---- workflow switch ----
function showTab(which) {
  for (const t of ['map', 'verify']) {
    const tab = $('sc-tab-' + t), panel = $('sc-panel-' + t);
    if (tab) tab.setAttribute('aria-selected', String(t === which));
    if (panel) panel.hidden = t !== which;
  }
}

// ---- contact: opens the officer's own email app with name, organisation and email filled in; nothing is sent from this page ----
function prepareEmail() {
  const v = (id) => ($(id) && $(id).value ? $(id).value.replace(/[\r\n]+/g, ' ').trim() : ''), st = $('c-status');
  const name = v('c-name'), org = v('c-org'), email = v('c-email');
  if (!name || !org || !email) { if (st) st.innerHTML = '<span class="fail">Please add your name, organisation and email.</span>'; return; }
  const subject = encodeURIComponent('Sovereign Compliance: pilot enquiry');
  const body = encodeURIComponent(`Name: ${name}\nOrganisation: ${org}\nEmail: ${email}\n\nWe would like to talk about a Sovereign Compliance pilot.\n\n(No evidence or records here: those stay on our own machine.)`);
  try { window.location.href = `mailto:hello@ai-nativesolutions.com?subject=${subject}&body=${body}`; if (st) st.innerHTML = '<span class="pass">Your email app is opening with the message ready. Nothing was sent from this page.</span>'; }
  catch { if (st) st.innerHTML = '<span class="fail">Could not open an email app: write to hello@ai-nativesolutions.com.</span>'; }
}

// ---- wire it up ----
async function init() {
  const drop = $('sc-drop');
  if (drop) {
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });
  }
  if ($('sc-files')) $('sc-files').addEventListener('change', (e) => addFiles(take(e)));
  if ($('sc-folder')) $('sc-folder').addEventListener('change', (e) => addFiles(take(e)));
  if ($('sc-regime')) $('sc-regime').addEventListener('change', (e) => { S.regime = e.target.value; showRegimeNote(); render(); setExportState(); });
  if ($('sc-map')) $('sc-map').addEventListener('click', runMap);
  if ($('sc-map-all')) $('sc-map-all').addEventListener('click', mapAll);
  if ($('sc-reset')) $('sc-reset').addEventListener('click', resetFiles);
  if ($('sc-sample')) $('sc-sample').addEventListener('click', loadSample);
  if ($('sc-export-pack')) $('sc-export-pack').addEventListener('click', exportPack);
  if ($('sc-export-report')) $('sc-export-report').addEventListener('click', exportReport);
  if ($('sc-export-receipt')) $('sc-export-receipt').addEventListener('click', exportReceipt);
  if ($('sc-verify')) $('sc-verify').addEventListener('click', verifyHere);
  if ($('sc-copy')) $('sc-copy').addEventListener('click', copySummary);
  if ($('sc-save')) $('sc-save').addEventListener('click', saveLocal);
  if ($('sc-tab-map')) $('sc-tab-map').addEventListener('click', () => showTab('map'));
  if ($('sc-tab-verify')) $('sc-tab-verify').addEventListener('click', () => showTab('verify'));
  if ($('sc-v-files')) $('sc-v-files').addEventListener('change', (e) => vAddFiles(take(e)));
  if ($('sc-v-folder')) $('sc-v-folder').addEventListener('change', (e) => vAddFiles(take(e)));
  if ($('sc-v-json')) $('sc-v-json').addEventListener('change', (e) => vAddJson(take(e)));
  if ($('sc-v-run')) $('sc-v-run').addEventListener('click', runVerify);
  if ($('sc-v-sample')) $('sc-v-sample').addEventListener('click', vSample);
  if ($('sc-v-clear')) $('sc-v-clear').addEventListener('click', vClear);
  if ($('c-send')) $('c-send').addEventListener('click', prepareEmail);
  if ($('sc-contact')) $('sc-contact').addEventListener('submit', (e) => e.preventDefault());
  if ($('sc-results')) $('sc-results').addEventListener('change', onSign);
  if ($('sc-filter')) $('sc-filter').addEventListener('click', (e) => { const b = e.target.closest ? e.target.closest('button[data-f]') : null; if (b) { S.filter = b.getAttribute('data-f'); render(); } });
  if ($('sc-reviewer')) $('sc-reviewer').addEventListener('input', signStatus);
  if ($('sc-words')) $('sc-words').addEventListener('input', () => { clearTimeout(S.t); S.t = setTimeout(() => currentSet() && readWords(currentSet()), 300); });
  await loadRegimes();
  S.record = mountRecord({ el: $('sc-record'), product: 'Sovereign Compliance', lines: provedLines, pages: () => pagesOf(S.bundle), readers: { start: () => bound(new URL('../kernels/store/coordinator/readers.js', import.meta.url)) }, owner: () => matterFor(readOrg().name, S.sampleName, S.sample) });
  renderFileList('sc-filelist', S.docs); renderFileList('sc-v-filelist', S.vdocs); setExportState(); signStatus();
  window.__console = { S, mapRegime, mapAll, runMap, loadSample, showTab, finalFor, runVerify, vSample, verify: async (id) => { const f = await finalFor(id); if (!f) return null; const v = E.verifyPack(f.pack, f.receipt, S.bundle); return { ok: v.ok, checks: v.checks.length, failed: v.checks.filter((x) => !x.ok).length, citations: Number(((v.checks.find((x) => x.name.startsWith('every citation')) || {}).detail || '0').split(' ')[0]) }; }, results: () => Object.fromEntries(Object.entries(S.runs).map(([id, r]) => [id, { summary: r.summary, results: r.results, docs: r.review.findings.map((f) => ({ name: f.name, call: f.call, issues: f.issues })), unnamed: r.unnamed, receiptSummary: r.review.summary }])) };
  window.__consoleReady = true;
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
