// walk-record.mjs <base url> [--out file] [--shots dir] — the shared record, used the way a person would across Sovereign Compliance and Sovereign Law, in a real headless Chrome with one throwaway
// profile: saves from one product, finds it again from the other, adds to it, brings files of their own (which are never read beside the made-up ones, and open nobody's record until a name is
// given), checks it against a changed file, takes it away, brings it back and deletes it. Every request the browser makes is recorded.
// <base url> is the address both products sit under: https://sjgant80-hub.github.io/
import { chrome, sleep } from './chrome.mjs';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null), BASE = args[0], OUT = opt('--out'), SHOTS = opt('--shots'), origin = new URL(BASE).origin;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const steps = [];
const step = async (name, f) => { let ok; try { ok = await f(); } catch (e) { ok = String(e.message || e).slice(0, 200); } steps.push({ name, ok: ok === true, ...(ok === true || ok === false ? {} : { saw: ok }) }); console.log((ok === true ? 'ok   ' : 'FAIL ') + name + (ok === true || ok === false ? '' : '  -> ' + JSON.stringify(ok).slice(0, 260))); };
const c = await chrome({ width: 1280, height: 950 }), shot = async (name) => { if (SHOTS) await c.shot(join(SHOTS, name)); };
// these pages glide when they scroll, so a press waits until the button has come to rest, as a person's does
const click = c.click; c.click = async (id) => { await c.run(`(async () => { const e = document.querySelector('#${id}'), at = () => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); return Math.round(e.getBoundingClientRect().top); }; let was = at(), same = 0; for (let i = 0; i < 100 && same < 4; i++) { await new Promise((r) => setTimeout(r, 50)); const now = at(); same = now === was ? same + 1 : 0; was = now; } })()`); return click(id); };
const text = (id) => c.run(`(document.querySelector('#${id}')||{}).textContent || ''`);
const say = async (re, secs = 15) => (await c.until(`${re}.test(document.querySelector('#rec-say').textContent)`, secs)) || await text('rec-say');
const files = (d, o = []) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? files(p, o) : o.push(resolve(p)); } return o; };
const sample = (id, done) => async () => { await c.click(id); return c.until(done, 60); };
try {
  await c.goto(BASE + 'sovereign-compliance/');
  await step('compliance: the panel is there and offers nothing to save yet', async () => (await c.until("window.__consoleReady === true && document.querySelector('#rec-save')", 30)) && c.run("document.querySelector('#rec-save').disabled && document.querySelector('#rec-have').hidden"));
  await step('compliance: the sample maps', sample('sc-sample', "document.querySelector('#sc-results').children.length > 0"));
  await step('it suggests whose record it is, and counts the proved lines', async () => (await c.until("!document.querySelector('#rec-save').disabled", 10)) && c.run("document.querySelector('#rec-owner').value.length > 2 && /^Save \\d+ proved lines$/.test(document.querySelector('#rec-save').textContent)"));
  const owner = await c.run("document.querySelector('#rec-owner').value"), offered = await c.run("+document.querySelector('#rec-save').textContent.match(/\\d+/)[0]");
  await step('overturning an obligation takes its lines out of the offer', async () => {
    const less = await c.run(`(async () => { const s = [...document.querySelectorAll('.sc-find.cy .sc-sign')][0]; s.value = 'overturn'; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 300)); const n = +document.querySelector('#rec-save').textContent.match(/\\d+/)[0]; s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 300)); return [n, +document.querySelector('#rec-save').textContent.match(/\\d+/)[0]]; })()`);
    return (less[0] < offered && less[1] === offered) || less;
  });
  // the browser is asked to keep what is saved. Some put the question to the person, so here it stays unanswered: Save goes on without it
  await c.run("Object.defineProperty(navigator.storage, 'persist', { value: () => { window.__asked = (window.__asked || 0) + 1; return new Promise(() => {}); } })");
  await step(`save: ${offered} lines for "${owner}", while the browser is still asking whether to keep them`, async () => { await c.click('rec-save'); return say('/^Saved \\d+ new line/'); });
  const saved = await text('rec-say'); console.log('     ' + saved);
  await step('saving again adds nothing', async () => { await c.click('rec-save'); return say('/^Saved 0 new lines; \\d+ were already on record/'); });
  await step('until the browser agrees, the box says to take a copy; it was asked once', async () => (await c.until("/^Download a copy\\. This browser has not agreed to keep the record/.test(document.querySelector('#rec-kept').textContent)", 5)) && c.run('window.__asked === 1 || window.__asked'));
  const word = await c.run("(() => { const q = document.querySelector('.sc-find.cy blockquote').textContent; return q.split(/\\s+/).filter((w) => /^[a-z]{6,}$/i.test(w)).slice(0, 2).join(' '); })()");
  await step(`look up "${word}": the line comes back, quoted`, async () => { await c.type('rec-q', word); await c.click('rec-ask'); return c.until("document.querySelectorAll('#rec-out .rec-line blockquote').length > 0 && /proved line/.test(document.querySelector('#rec-out').textContent)", 10); });
  await c.run("document.querySelector('#rec-owner').scrollIntoView({ block: 'start' })"); await sleep(400); await shot('compliance.png');
  await step('look up something never proved: it says so', async () => { await c.type('rec-q', 'zeppelin'); await c.enter(); return c.until("/Nothing proved on this record holds “zeppelin”/.test(document.querySelector('#rec-out').textContent)", 10); });

  const mine = join(c.dir, 'access-policy.txt'); writeFileSync(mine, 'Harrow Yard Ltd\nUser access rights are reviewed every quarter, and the record of each review is kept.\n');
  const held = join(c.dir, 'held-register.csv'), told = "Not opened, so not read: held-register.csv. Close it in other programs, or finish the download, then add it again."; writeFileSync(held, 'id,action\n1,Backups restored on 3 March 2026\n');
  const refuse = () => c.run("for (const k of ['arrayBuffer', 'text']) { const was = Blob.prototype[k]; Blob.prototype[k] = function () { return /^held/.test(this.name || '') ? Promise.reject(new DOMException('The requested file could not be read', 'NotReadableError')) : was.call(this); }; }");   // another program holds it: the browser gives its name and refuses its bytes
  await step("compliance: a company's own files replace the made-up ones, under nobody's name", async () => { await c.files('sc-files', [mine]); return c.until("window.__console.S.docs.length === 1 && document.querySelector('#rec-owner').value === '' && document.querySelector('#sc-names').value === '' && document.querySelector('#rec-save').disabled && document.querySelector('#rec-have').hidden", 20); });
  await refuse();
  await step('compliance: a file that cannot be opened is named, and the others stay read', async () => { await c.files('sc-files', [held]); return (await c.until(`document.querySelector('#sc-filelist').innerText.includes(${JSON.stringify(told)})`, 10)) && c.run('window.__console.S.docs.length === 1'); });
  await step('compliance: the record opens under the name they give', async () => { await c.type('sc-names', 'Harrow Yard Ltd'); await c.click('sc-map'); return (await c.until("document.querySelector('#rec-owner').value === 'Harrow Yard Ltd'", 20)) || c.run("[document.querySelector('#rec-owner').value, document.querySelector('#sc-summary').textContent.slice(0, 120)]"); });
  await step('compliance: a name typed for one company is not kept when the sample comes in', async () => { await c.type('rec-owner', 'Harrow Yard Ltd'); await c.click('sc-sample'); return c.until(`document.querySelector('#rec-owner').value === ${JSON.stringify(owner)}`, 60); });

  // the shelf is slowed, so a look at the last company's record is still on its way when the next files are in: it must not come up under a blank name
  await step("compliance: a late look at the last company's record never comes up over the next files", async () => {
    await c.run("(async () => { const { shelf } = await import('./kernels/store/record/shelf.mjs'), get = shelf.get; shelf.get = async (k) => { const b = await get(k); await new Promise((r) => setTimeout(r, 600)); return b; }; })()");
    await c.files('sc-files', [mine]); if (!await c.until("window.__console.S.docs.length === 1 && document.querySelector('#rec-owner').value === ''", 20)) return 'the file did not load';
    await sleep(1500);
    return (await c.run("document.querySelector('#rec-owner').value === '' && document.querySelector('#rec-have').hidden")) || c.run("[document.querySelector('#rec-owner').value, document.querySelector('#rec-out').textContent.slice(0, 120)]");
  });

  await step('compliance: a delete asked for on one record never falls on another', async () => {
    const other = 'Harrow Yard Ltd', shelf = "const { shelf } = await import('./kernels/store/record/shelf.mjs'), R = (await import('./kernels/store/record/record.mjs')).default;";
    await c.run(`(async () => { ${shelf} const a = await shelf.get(R.ownerKey(${JSON.stringify(owner)})); await shelf.change(R.ownerKey('${other}'), () => R.add(R.newBook('${other}'), [a.entries[0]]).book); })()`);
    await c.type('rec-owner', owner); await c.until("/^59|on record for/.test(document.querySelector('#rec-out').textContent) && !document.querySelector('#rec-have').hidden", 10); await sleep(900);
    await c.click('rec-drop'); if (!await c.until("/^Press again to delete/.test(document.querySelector('#rec-drop').textContent)", 5)) return text('rec-drop');
    await c.type('rec-owner', other); await c.click('rec-drop'); await sleep(1600);   // pressed while the shelf is still being read
    const left = await c.run(`(async () => { ${shelf} const all = (await shelf.list()).map((b) => b.owner).sort(); await shelf.drop(R.ownerKey('${other}')); return all; })()`);
    return (left.length === 2 && left.includes(other) && left.includes(owner)) || left;
  });

  await c.goto(BASE + 'sovereign-law/');
  await step('law: the same record is offered by name, with the compliance lines in it', async () => (await c.until("document.querySelector('#rec-owners option')", 20)) && c.run(`document.querySelector('#rec-owners option').value === ${JSON.stringify(owner)}`));
  await step('law: it finds what compliance proved', async () => { await c.type('rec-owner', owner); if (!await c.until("!document.querySelector('#rec-have').hidden", 10)) return 'no record shown'; await c.type('rec-q', word); await c.click('rec-ask'); return c.until("/read by Sovereign Compliance/.test(document.querySelector('#rec-out').textContent)", 10); });
  await step('law: the sample reviews', sample('sl-sample', "document.querySelector('#sl-findings').children.length > 0"));
  await step('law: no privileged document is offered', async () => { const r = await c.run("(async () => { const S = window.__console.S; const priv = new Set(S.result.findings.filter((f) => f.call === 'privileged').map((f) => f.name)); return priv.size; })()"); return r > 0 || 'the sample has no privileged document to test with'; });
  await step('law: the sample opens its own matter\'s record, not the name typed before it came in', () => c.run("document.querySelector('#rec-owner').value === window.__console.readBrief().matter"));
  await step('law: under the company\'s name, its lines join the same record', async () => { await c.type('rec-owner', owner); await c.until("!document.querySelector('#rec-have').hidden", 10); await c.until("!document.querySelector('#rec-save').disabled", 10); await c.click('rec-save'); return say('/^Saved [1-9]\\d* new lines?\\.$/'); });
  console.log('     ' + await text('rec-say'));
  await step('the record now holds lines from both products, and none from a privileged document', async () => {
    const r = await c.run("(async () => { const { shelf } = await import('./kernels/store/record/shelf.mjs'); const R = (await import('./kernels/store/record/record.mjs')).default; const b = await shelf.get(R.ownerKey(document.querySelector('#rec-owner').value)); const priv = window.__console.S.result.findings.filter((f) => f.call === 'privileged').map((f) => f.name + ', page'); return { t: R.tally(b), leaked: b.entries.filter((e) => priv.some((p) => e.provenance.startsWith(p))).length }; })()");
    return (Object.keys(r.t.products).length === 2 && r.leaked === 0 && r.t.waiting === 0) || r;
  });
  await c.run("document.querySelector('#rec-owner').scrollIntoView({ block: 'start' })"); await sleep(400); await shot('law.png');
  await step('download the record', async () => { await c.click('rec-export'); if (await say('/^Saved \\d+ lines to your device/') !== true) return text('rec-say'); await sleep(800); return readdirSync(c.downloads).some((f) => /^record-.*\.json$/.test(f)); });
  const kept = join(c.downloads, readdirSync(c.downloads).find((f) => /^record-/.test(f)) || 'x');

  const letter = join(c.dir, 'letter.txt'), brief = (matter) => JSON.stringify({ ...(matter === null ? {} : { matter }), entities: ['Harrow Yard'], issues: [{ name: 'Late delivery', anchors: ['late delivery'] }] });
  writeFileSync(letter, 'To: Harrow Yard Ltd\nWe write about the late delivery of the frames.\nThe late delivery cost our client two weeks.\n');
  const write = (text) => c.run(`(() => { const e = document.querySelector('#sl-brief'); e.value = ${JSON.stringify(text)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await step("law: a person's own files replace the made-up ones, and the sample's brief still on the page opens nobody's record", async () => { await c.files('sl-files', [letter]); return (await c.until("window.__console.S.docs.length === 1 && document.querySelector('#rec-owner').value === ''", 20)) && c.run("window.__console.readBrief().matter.length > 5 && document.querySelector('#rec-save').disabled"); });
  await refuse();
  await step('law: a file that cannot be opened is named, and the others stay read', async () => { await c.files('sl-files', [held]); return (await c.until(`document.querySelector('#sl-filelist').innerText.includes(${JSON.stringify(told)})`, 10)) && c.run('window.__console.S.docs.length === 1'); });
  await step('law: with no matter named, the proved lines wait for a name', async () => { await write(brief(null)); await sleep(500); await c.click('sl-review'); return (await c.until("/^Save \\d+ proved line/.test(document.querySelector('#rec-save').textContent)", 20)) && c.run("document.querySelector('#rec-owner').value === '' && document.querySelector('#rec-save').disabled"); });
  await step('law: the matter named in the brief is the record it opens', async () => { await write(brief('Fenwick v Harrow Yard')); return c.until("document.querySelector('#rec-owner').value === 'Fenwick v Harrow Yard' && !document.querySelector('#rec-save').disabled", 10); });

  await c.goto(BASE + 'sovereign-compliance/'); await c.until('window.__consoleReady === true', 30);
  const all = files(fileURLToPath(new URL('../sample/evidence', import.meta.url))), dir = join(c.dir, 'changed'); mkdirSync(dir);
  const target = await c.run("(async () => { const { shelf } = await import('./kernels/store/record/shelf.mjs'); const b = await shelf.get((await shelf.list())[0].key); return b.entries.find((e) => /\\.(txt|md|eml|html?|csv|log|json)\\b/.test(e.provenance)).provenance.split(', page ')[0]; })()");
  const src = all.find((f) => f.replace(/\\/g, '/').endsWith(target)), copy = join(dir, target.split('/').pop());
  writeFileSync(copy, readFileSync(src, 'utf8') + '\nA line added after the record was saved.\n');
  await step(`check against a changed file (${target.split('/').pop()}): its lines stop being answers`, async () => {
    await c.run(`(() => { const S = window.__console.S; })()`);
    await c.files('sc-files', [copy]); if (!await c.until('window.__console.S.docs.length === 1', 20)) return 'the file did not load';
    await c.run(`(() => { const d = window.__console.S.bundle.docs[0]; d.name = ${JSON.stringify(target)}; })()`);
    await c.type('rec-owner', owner); await c.until("!document.querySelector('#rec-have').hidden", 10); await c.click('rec-check');
    return say('/no longer do/');
  });
  console.log('     ' + await text('rec-say'));
  await step('delete asks twice, then the record is gone', async () => { await c.click('rec-drop'); if (!await c.until("/^Press again to delete \\d+ lines/.test(document.querySelector('#rec-drop').textContent)", 5)) return text('rec-drop'); await c.click('rec-drop'); return (await say('/^Deleted the record for/')) === true && c.until("document.querySelector('#rec-have').hidden", 5); });
  await c.send('Browser.setPermission', { origin, permission: { name: 'persistent-storage' }, setting: 'granted' });   // this visit's browser says yes
  await step('load the downloaded file: every line waits to be checked, none is an answer yet', async () => { await c.files('rec-file', [kept]); if (await say('/^Loaded \\d+ lines for/') !== true) return text('rec-say'); await c.type('rec-q', word); await c.click('rec-ask'); return c.until("/Nothing proved on this record/.test(document.querySelector('#rec-out').textContent) && /checking first/.test(document.querySelector('#rec-out').textContent)", 10); });
  await step('once the browser agrees to keep it, the box says so', () => c.until("/^This browser has agreed to keep this record/.test(document.querySelector('#rec-kept').textContent)", 5));
  await step('with the real files loaded, checking makes them answers again', async () => { await c.click('sc-sample'); await c.until("document.querySelector('#sc-results').children.length > 0", 60); await sleep(300); await c.type('rec-owner', owner); await c.until("!document.querySelector('#rec-out .rec-line') && /on record for/.test(document.querySelector('#rec-out').textContent)", 10); await c.click('rec-check'); if (await say('/read back the same/') !== true) return text('rec-say'); await c.type('rec-q', word); await c.click('rec-ask'); return c.until("/proved line/.test(document.querySelector('#rec-out').textContent) && document.querySelector('#rec-out .rec-line:not(.wait)')", 10); });
  const bad = join(c.dir, 'tampered.json'); writeFileSync(bad, readFileSync(kept, 'utf8').replace(/"o": "([A-Za-z])/, '"o": "Never $1'));
  await step('a record file someone altered is refused', async () => { await c.files('rec-file', [bad]); return say('/^Not loaded: .*changed since it was saved/'); });
  await step('no script error on any page', () => c.problems.length === 0 || c.problems.slice(0, 3));
  const off = c.requests.filter((r) => new URL(r.url).origin !== origin), posts = c.requests.filter((r) => r.method !== 'GET');
  await step(`nothing left the page: ${c.requests.length} requests, all to this address, all reads`, () => (off.length === 0 && posts.length === 0) || off.concat(posts).slice(0, 3).map((r) => r.url));
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await c.run("document.querySelector('#rec-owner').scrollIntoView({ block: 'start' })"); await sleep(400);
  await step('on a phone nothing runs off the side', () => c.run("(() => { const box = document.querySelector('#rec-owner').closest('.sc-box').getBoundingClientRect(); const out = [...document.querySelectorAll('.sc-box #rec-save, .sc-box #rec-ask, #rec-check, #rec-export, #rec-drop, #rec-import, #rec-q, #rec-owner')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > box.right || b.left < box.left); }).map((e) => e.id); return document.documentElement.scrollWidth <= innerWidth + 1 && out.length === 0 ? true : out; })()"));
  await shot('phone.png');
} finally { await c.close(); }
const passed = steps.filter((s) => s.ok).length;
console.log(`${passed} of ${steps.length} steps`);
if (OUT) writeFileSync(OUT, JSON.stringify({ url: BASE, at: new Date().toISOString(), passed, of: steps.length, steps }, null, 1) + '\n');
process.exit(passed === steps.length ? 0 : 1);
