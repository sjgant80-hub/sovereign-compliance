// walk.mjs — drive the live working console in a real headless Chrome (scripts/chrome.mjs) and write down what it did and every request it
// made. It is the witness for S1 (the tool is real and sovereign), S4 (the mapping against the planted truth), S5 (the records in other
// words) and S6 (an auditor can re-run the pack): it USES the tool on the sample evidence, maps it for every standard, reads the cited
// lines and the refusals, signs, exports the pack, the report and the receipt, re-runs the receipt, then re-runs the pack in the auditor's
// tab against the files, and alters a pack to see it caught.
//   node scripts/walk.mjs --url <url> [--out <file.json>] [--shots <dir>]
// A step passes only on an explicit true. Off-origin requests are recorded; the page's origin is read from the URL.
import { chrome } from './chrome.mjs';
import { writeFileSync, mkdirSync, readdirSync, statSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg('--url', 'http://127.0.0.1:8817/index.html');
const OUT = arg('--out', null), SHOTS = arg('--shots', null);
const origin = new URL(URL_).origin;
const walkDir = (d, o = []) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walkDir(p, o) : o.push(p); } return o; };
const key = JSON.parse(readFileSync('sample/key.json', 'utf8'));
const evidenceFiles = walkDir('sample/evidence').map((p) => resolve(p));

const steps = [];
const step = async (name, fn) => { try { const ok = await fn(); steps.push({ name, ok: ok === true }); console.log((ok === true ? 'OK  ' : 'FAIL') + '  ' + name + (ok === true || ok === false ? '' : '  -> ' + JSON.stringify(ok))); return ok === true; } catch (e) { steps.push({ name, ok: false, why: e.message }); console.log('FAIL  ' + name + '  -> ' + e.message); return false; } };

const tmp = mkdtempSync(join(tmpdir(), 'sc-walk-'));
const c = await chrome({ width: 1360, height: 1000 });
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const result = { url: URL_, origin, at: new Date().toISOString().slice(0, 10) };
const pick = (sel, v) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); if (!s) return false; s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('change', { bubbles: true })); return s.value === ${JSON.stringify(v)}; })()`;
const setText = (sel, v) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`;
try {
  await c.goto(URL_);
  await c.until('window.__consoleReady === true', 30);

  await step('the page loads with no script error', () => c.problems.length === 0 || c.problems);
  await step('the working console is the first interactive section (#console before #about)', () => c.run('(() => { const b = document.body.innerHTML; return b.indexOf("id=\\"console\\"") > 0 && b.indexOf("id=\\"console\\"") < b.indexOf("id=\\"about\\""); })()'));
  await step('the map workflow is shown by default', () => c.run('!document.querySelector("#sc-panel-map").hidden'));
  result.regimes = await c.run('Object.entries(window.__console.S.sets).map(([id, s]) => ({ id, obligations: s.rows.length, withheld: s.withheld }))');
  await step('all six standards are offered, with every obligation shown and none withheld', () => result.regimes.length === 6 && result.regimes.every((r) => r.obligations > 0 && r.withheld === 0) && result.regimes.length === 6);

  // --- the sovereign mapping on the sample evidence ---
  await step('load the sample evidence', async () => { await c.click('sc-sample'); return await c.until('document.querySelector("#sc-results").children.length > 0', 90); });
  result.files = await c.run('window.__console.S.docs.length');
  await step('the names field filled itself from the sample', () => c.run('document.querySelector("#sc-names").value.length > 10'));
  await step('a mapping quotes the exact page and line (cite-or-refuse: the cite)', () => c.run('!!document.querySelector("#sc-results .sc-cite blockquote") && document.querySelector("#sc-results .sc-cite .sc-at").textContent.indexOf("line") >= 0'));
  await step('an obligation no file carries is refused, not invented (cite-or-refuse: the refusal)', () => c.run('[...document.querySelectorAll("#sc-results .sc-refused")].some((e) => /No evidence found/.test(e.textContent))'));
  await c.run(pick('#sc-regime', 'iso-27001') + ' && (document.querySelector("#sc-map").click(), true)');
  await step('a line that denies the obligation is sent to a person, not counted as evidence', () => c.run('[...document.querySelectorAll("#sc-results .sc-find[data-status=\\"to-a-person\\"] .sc-doubt")].some((e) => /do not stand as evidence/.test(e.textContent))'));
  await step('a scanned file is flagged for a person to open', () => c.run('/a person must open/.test(document.querySelector("#sc-summary").textContent)'));
  await step('a generic template that names no organisation is not read as evidence', () => c.run('/name none of your organisation/.test(document.querySelector("#sc-summary").textContent)'));

  const t0 = Date.now();
  for (const id of result.regimes.map((r) => r.id)) await c.run(pick('#sc-regime', id) + ' && (document.querySelector("#sc-map").click(), true)');
  result.mapMs = Date.now() - t0;
  const all = await c.run('window.__console.results()');
  result.rows = {}; result.map = {}; result.hard = [];
  const tot = { total: 0, evidenced: 0, refused: 0, toAPerson: 0, citations: 0 };
  for (const [id, r] of Object.entries(all)) {
    result.map[id] = r.summary;
    for (const [k, v] of Object.entries(r.summary)) tot[k] += v;
    for (const x of r.results) result.rows[x.id] = { status: x.status, cites: x.cites.length, docs: [...new Set(x.cites.map((q) => q.name))] };
  }
  result.map.total = tot;
  await step('the sample evidence is mapped for every standard', () => Object.keys(all).length === 6 && tot.total === Object.values(result.rows).length && tot.total > 0);
  for (const h of key.hard) { const d = (all[h.set].docs || []).find((x) => x.name === h.file); result.hard.push({ file: h.file, set: h.set, row: h.row, found: !!d && d.issues.includes(h.row) }); }
  const gap = all['iso-27001'].results.find((x) => x.id === 'i27001_a8_12');
  result.refusal = { row: gap.id, ref: gap.ref, status: gap.status };
  const wasUnnamed = all['iso-27001'].unnamed;
  result.unnamed = wasUnnamed;
  result.unread = (all['iso-27001'].receiptSummary || {}).unreadFiles;

  // --- a record written in other words is rescued by the officer's own words, and the receipt names them ---
  await c.run(pick('#sc-regime', 'iso-27001'));
  await c.run(setText('#sc-words', '8.15: running list of every sign-in'));
  await c.run('document.querySelector("#sc-map").click(); true');
  const own = await c.run('(() => { const r = window.__console.results()["iso-27001"]; const d = r.docs.find((x) => x.name === "notes/who-did-what.txt"); return { issues: d ? d.issues : null, status: (r.results.find((x) => x.id === "i27001_a8_15") || {}).status }; })()');
  await step('the officer\'s own words rescue a record written in other words', () => !!own.issues && own.issues.includes('i27001_a8_15'));
  result.ownWords = { rescued: !!own.issues && own.issues.includes('i27001_a8_15') };
  await c.run(setText('#sc-words', ''));
  await c.run('document.querySelector("#sc-map").click(); true');

  // --- sign, then export: capture what each export writes, so the exported CONTENT is checked, not only that a file appeared ---
  await c.run('window.__caps = []; (() => { const o = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { try { b.text().then((t) => window.__caps.push(t)); } catch (e) {} return o(b); }; })()');
  await c.run(setText('#sc-reviewer', 'A. Officer'));
  const chosen = { i27001_a8_15: 'agree', i27001_c9_2: 'agree', i27001_a8_16: 'overturn', i27001_a8_12: 'acknowledge', i27001_c6_1_3: 'defer' };
  for (const [id, v] of Object.entries(chosen)) await c.run(pick(`.sc-sign[data-row="${id}"]`, v));
  await step('the sign-off line counts the officer\'s decisions', () => c.run('/5 decisions recorded, to be signed by A\\. Officer/.test(document.querySelector("#sc-sign-status").textContent)'));
  const grab = async (btn) => { const n = await c.run('window.__caps.length'); await c.click(btn); if (!await c.until(`window.__caps.length > ${n}`, 20)) return null; return await c.run('window.__caps[window.__caps.length - 1]'); };
  const packText = await grab('sc-export-pack'), receiptText = await grab('sc-export-receipt'), reportText = await grab('sc-export-report');
  let pack = null, receipt = null;
  await step('export the evidence pack (a real pack file, with the decisions on it)', async () => { pack = JSON.parse(packText); result.pack = { format: pack.format, obligations: pack.obligations.length, decided: pack.obligations.filter((o) => o.decisions.length).length, acks: pack.acks.length, files: pack.bundle.docs, summary: pack.summary }; return pack.format === 'sovereign-compliance-pack/1' && pack.obligations.length === 18 && result.pack.decided >= 3 && pack.acks.length === 2; });
  await step('export the re-runnable receipt (a real receipt file)', async () => { receipt = JSON.parse(receiptText); result.receiptExport = { format: receipt.format, entries: receipt.entries.length, head: !!receipt.head, bundleHash: !!(receipt.bundle && receipt.bundle.hash) }; return receipt.format === 'defensible-receipt/1' && receipt.entries.length > 0 && !!receipt.head; });
  await step('export the audit report (a page an auditor can read and print)', () => !!reportText && /Audit report|audit report/.test(reportText) && /No evidence found|Refused/.test(reportText) && /Powered by the Konomi architecture/.test(reportText));
  await step('a reviewer signs off a mapping and it is chained onto the receipt', () => { const s = (receipt.signoffs || [])[0] || {}; result.signoff = { signoffs: receipt.signoffs.length, action: s.action, reviewer: s.reviewer, chained: s.prev === receipt.machine.head, noted: /^obligation:/.test(s.note || '') }; return result.signoff.signoffs >= 4 && s.reviewer === 'A. Officer' && result.signoff.chained === true && result.signoff.noted === true && receipt.signoffs.some((x) => x.action === 'overturn' && x.call === 'not-relevant'); });
  await step('a gap with no document is acknowledged on a chain from the receipt\'s head', () => pack.acks.length === 2 && pack.acks[0].prev === receipt.head && pack.acks.every((a) => a.reviewer === 'A. Officer'));
  await c.click('sc-verify');
  await step('re-run the receipt in the tab: the chain is whole and every citation reads back', async () => { if (!await c.until('/re-runs clean/.test(document.querySelector("#sc-export-status").textContent)', 30)) return false; result.recheck = await c.run('[...document.querySelectorAll("#sc-check-list li")].map((l) => ({ ok: l.className === "ok", text: l.textContent }))'); const cit = result.recheck.find((x) => /every citation/.test(x.text)); const n = cit ? Number((cit.text.match(/\((\d+) citations\)/) || [])[1]) : 0; result.receiptCheck = { citations: n, clean: result.recheck.every((x) => x.ok), checks: result.recheck.length }; return result.receiptCheck.clean && n > 0; });
  result.exportStatus = await c.run('document.querySelector("#sc-export-status").textContent');

  // every standard's pack, re-derived from its own receipt, with its citations read back from the files
  result.verifyAll = { regimes: 0, checks: 0, failed: 0, citations: 0 };
  for (const id of result.regimes.map((r) => r.id)) { const v = await c.run(`window.__console.verify(${JSON.stringify(id)})`); result.verifyAll.regimes++; result.verifyAll.checks += v.checks; result.verifyAll.failed += v.failed; result.verifyAll.citations += v.citations; }
  await step('every standard\'s pack re-runs clean against the files, with no citation invented', () => result.verifyAll.regimes === 6 && result.verifyAll.failed === 0 && result.verifyAll.citations > 0);

  // --- the sovereign witness: during load, mapping, signing, export and re-run, what did the page send? ---
  result.requests = c.requests.length;
  result.offOrigin = c.requests.filter((r) => { try { return new URL(r.url).origin !== origin; } catch { return true; } }).map((r) => ({ url: r.url.slice(0, 120), by: r.by, body: r.body }));
  result.bodyCalls = c.requests.filter((r) => r.body).map((r) => r.url.slice(0, 120));
  await step('S1 · zero off-origin calls during load, mapping, signing and export', () => result.offOrigin.length === 0 || result.offOrigin);
  await step('S1 · zero requests carried a body (nothing was uploaded)', () => result.bodyCalls.length === 0 || result.bodyCalls);
  if (SHOTS) await c.shot(`${SHOTS}/map.png`, true);

  // --- the auditor: a second tab re-runs the pack against the files, and an altered pack is caught ---
  writeFileSync(join(tmp, 'evidence-pack-iso-27001.json'), packText); writeFileSync(join(tmp, 'compliance-receipt-iso-27001.json'), receiptText);
  const bad = JSON.parse(packText); const o = bad.obligations.find((x) => x.status === 'refused'); o.status = 'evidenced'; bad.summary.evidenced += 1; bad.summary.refused -= 1;
  mkdirSync(join(tmp, 'altered'), { recursive: true }); writeFileSync(join(tmp, 'altered', 'evidence-pack-iso-27001.json'), JSON.stringify(bad));
  await step('open the auditor\'s tab', async () => { await c.click('sc-tab-verify'); return await c.until('!document.querySelector("#sc-panel-verify").hidden', 10); });
  await c.files('sc-v-files', evidenceFiles);
  await c.files('sc-v-json', [join(tmp, 'evidence-pack-iso-27001.json'), join(tmp, 'compliance-receipt-iso-27001.json')]);
  await c.until('document.querySelector("#sc-v-jsonlist").children.length >= 2 && /35 files/.test(document.querySelector("#sc-v-filelist").textContent)', 60);
  await c.click('sc-v-run');
  await step('the auditor\'s tab re-runs the pack against the files: every check passes', async () => { if (!await c.until('/re-runs clean/.test(document.querySelector("#sc-v-summary").textContent)', 30)) return await c.run('document.querySelector("#sc-v-summary").textContent + " | " + [...document.querySelectorAll("#sc-v-out li.no")].map((l) => l.textContent).join(" ; ")'); result.auditor = await c.run('({ checks: document.querySelectorAll("#sc-v-out li").length, failed: document.querySelectorAll("#sc-v-out li.no").length })'); return result.auditor.checks >= 7 && result.auditor.failed === 0; });
  result.auditor = result.auditor || { checks: 0, failed: 0 };
  await c.click('sc-v-clear');
  await c.files('sc-v-files', evidenceFiles);
  await c.files('sc-v-json', [join(tmp, 'altered', 'evidence-pack-iso-27001.json'), join(tmp, 'compliance-receipt-iso-27001.json')]);
  await c.until('document.querySelector("#sc-v-jsonlist").children.length >= 2 && /35 files/.test(document.querySelector("#sc-v-filelist").textContent)', 60);
  await c.click('sc-v-run');
  await step('a pack altered after export fails a check in the auditor\'s tab', async () => { if (!await c.until('/does not re-run/.test(document.querySelector("#sc-v-summary").textContent)', 30)) return await c.run('document.querySelector("#sc-v-summary").textContent'); result.tamper = await c.run('({ failed: document.querySelectorAll("#sc-v-out li.no").length, names: [...document.querySelectorAll("#sc-v-out li.no")].map((l) => l.textContent.slice(0, 80)) })'); return result.tamper.failed >= 1; });
  result.auditor.verified = steps.find((s) => s.name.startsWith('the auditor\'s tab re-runs')).ok;
  result.auditor.tamperCaught = steps.find((s) => s.name.startsWith('a pack altered')).ok;
  await c.click('sc-v-clear');
  await c.click('sc-v-sample');
  await step('the sample pack re-runs clean in the auditor\'s tab with one click', () => c.until('/re-runs clean/.test(document.querySelector("#sc-v-summary").textContent)', 30));
  if (SHOTS) await c.shot(`${SHOTS}/verify.png`, true);

  // --- a phone: nothing runs off the side of the page ---
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await new Promise((r) => setTimeout(r, 600));
  result.mobile = await c.run('({ scroll: document.documentElement.scrollWidth, width: window.innerWidth })');
  await step('the page fits a phone: no sideways scroll at 390 px', () => result.mobile.scroll <= result.mobile.width + 1 || result.mobile);
  if (SHOTS) await c.shot(`${SHOTS}/phone.png`, false);

  result.problems = c.problems;
  result.steps = steps;
  result.passed = steps.filter((s) => s.ok).length; result.total = steps.length;
  result.pass = steps.every((s) => s.ok);
  console.log(`\nWALK ${result.pass ? 'PASS' : 'FAIL'}  ${result.passed}/${result.total} steps  ·  off-origin ${result.offOrigin.length}  ·  body calls ${result.bodyCalls.length}  ·  problems ${c.problems.length}  ·  planted records in other words found ${result.hard.filter((h) => h.found).length}/${result.hard.length}`);
  if (OUT) { writeFileSync(OUT, JSON.stringify(result, null, 1)); console.log('wrote ' + OUT); }
} finally { await c.close(); rmSync(tmp, { recursive: true, force: true }); }
process.exit(result.pass ? 0 : 1);
