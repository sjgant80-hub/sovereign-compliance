// walk-record-all.mjs <base url> [shots dir] — one browser, one profile: a line proved in one product is found from every other product at the address, and what each of them proves joins it.
import { chrome, sleep } from './chrome.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
const [BASE, SHOTS] = process.argv.slice(2), origin = new URL(BASE).origin, steps = []; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const step = async (name, f) => { let ok; try { ok = await f(); } catch (e) { ok = String(e.message || e).slice(0, 240); } steps.push(ok === true); console.log((ok === true ? 'ok   ' : 'FAIL ') + name + (ok === true || ok === false ? '' : '  -> ' + JSON.stringify(ok).slice(0, 300))); };
const c = await chrome({ width: 1280, height: 950 }), WHO = 'Six Products Ltd';
const text = (id) => c.run(`(document.getElementById('${id}') || {}).innerText || ''`), say = (re, s = 30) => c.until(`${re}.test(document.getElementById('rec-say').innerText)`, s);
const press = async (id) => { await c.run(`(async () => { const e = document.getElementById('${id}'), at = () => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return [r.top, r.left].join(); }; let was = at(), same = 0; for (let i = 0; i < 100 && same < 3; i++) { await new Promise((r) => setTimeout(r, 50)); const now = at(); same = now === was ? same + 1 : 0; was = now; } })()`); await c.click(id); };
// each product: how its sample is brought in, and when it has proved something
const P = [
  ['sovereign-compliance', 'Sovereign Compliance', async () => { await c.until('window.__consoleReady === true', 30); await press('sc-sample'); }],
  ['sovereign-law', 'Sovereign Law', async () => { await press('sl-sample'); }],
  ['defensible-review', 'Defensible', async () => { await press('useSample'); await c.until('!document.getElementById("bRun").disabled', 60); await press('bRun'); }],
  ['sovereign-procurement', 'Sovereign Procurement', async () => { await press('example'); }],
  ['privilege', 'privilege', async () => { await press('useLit'); await c.until('window.__build.S.info && window.__build.S.info.read === window.__build.S.info.items && !document.getElementById("bAsk").disabled', 120); await c.type('q', 'What interest runs on unpaid sums?'); await press('bAsk'); }],
];
const tally = {}, seen = [];
// privilege opens itself once more on a first visit, so that its readers can run: the page that counts is the second one
const there = async (path) => { for (let i = 0; i < 100; i++) { try { if (await c.run(`!!(${path === 'privilege' ? "self.crossOriginIsolated && document.readyState === 'complete' && " : ''}document.getElementById('rec-owner'))`)) return; } catch { /* between the two */ } await sleep(300); } };
try {
  for (const [path, name, sample] of P) {
    await c.goto(`${BASE}${path}/`); await there(path);
    if (seen.length) await step(`${name}: the record is offered by name, and a line each earlier product proved is found here, quoted`, async () => {
      if (!await c.until(`document.getElementById('rec-owner').value === '${WHO}' && !document.getElementById('rec-have').hidden`, 15)) return `the only record here did not open by itself: "${await c.run("document.getElementById('rec-owner').value")}"`;
      const have = await text('rec-out'); for (const [p, k] of Object.entries(tally)) if (!have.includes(`${k} from ${p}`)) return have;
      for (const [p, w] of seen) { await c.type('rec-q', w); await press('rec-ask'); if (!await c.until(`[...document.querySelectorAll('#rec-out .rec-line')].some((l) => l.innerText.includes('read by ${p}'))`, 10)) return `${p} "${w}": ${(await text('rec-out')).slice(0, 160)}`; }
      return true;
    });
    if (SHOTS) { await c.run("document.getElementById('rec-owner').scrollIntoView({ block: 'center', behavior: 'instant' })"); await sleep(300); await c.shot(join(SHOTS, `${path}.png`)); }
    await sample();
    await step(`${name}: what it proves joins the same record`, async () => {
      if (!await c.until("/^Save [1-9]/.test(document.getElementById('rec-save').textContent)", 90)) return `nothing offered: ${await text('rec-save')}`;
      await sleep(400); await c.type('rec-owner', WHO); await c.until("!document.getElementById('rec-save').disabled", 10); await press('rec-save'); if (!await say('/^Saved [1-9][\\d,]* new lines?/')) return text('rec-say');
      const last = await c.run(`(async () => { const db = await new Promise((r, j) => { const q = indexedDB.open('proved-record'); q.onsuccess = () => r(q.result); q.onerror = j; }); const all = await new Promise((r) => { const q = db.transaction('books').objectStore('books').getAll(); q.onsuccess = () => r(q.result); }); db.close(); const b = all.find((x) => x.owner === '${WHO}'); const by = {}; for (const e of b.entries) { const p = e.provenance.split(' · ').pop().replace(/^read by /, ''); by[p] = (by[p] || 0) + 1; } const e = b.entries[b.entries.length - 1]; return { by, n: b.entries.length, quote: e.claim.o, where: e.provenance }; })()`);
      const words = (last.quote.match(/[A-Za-z]{5,}/g) || []).slice(0, 3).join(' '); seen.push([name, words]); tally[name] = last.n - Object.values(tally).reduce((a, b) => a + b, 0); console.log(`       ${tally[name]} from ${name}; ${last.n} on the record; looks for "${words}"`); return tally[name] > 0 || JSON.stringify(last.by);
    });
  }
  await c.goto(`${BASE}sovereign-compliance/`); await c.until("document.getElementById('rec-owner')", 30); await c.until('window.__consoleReady === true', 30);
  await step('back in the first product: lines from all five are on the one record, each found by its own words', async () => { await c.type('rec-owner', WHO); if (!await c.until("!document.getElementById('rec-have').hidden", 15)) return 'no record'; for (const [p, w] of seen) { await c.type('rec-q', w); await press('rec-ask'); if (!await c.until(`[...document.querySelectorAll('#rec-out .rec-line')].some((l) => l.innerText.includes('read by ${p}'))`, 10)) return `${p} "${w}"`; } return seen.length === P.length; });
  await step('no script error on any page', () => c.problems.length === 0 || c.problems.slice(0, 3));
  const off = c.requests.filter((r) => new URL(r.url).origin !== origin), posts = c.requests.filter((r) => r.method !== 'GET');
  await step(`nothing left the pages: ${c.requests.length} requests, all to this address, all reads`, () => (off.length === 0 && posts.length === 0) || off.concat(posts).slice(0, 3).map((r) => `${r.method} ${r.url}`));
} finally { await c.close(); }
console.log(`${steps.filter(Boolean).length} of ${steps.length} steps`); process.exit(steps.every(Boolean) ? 0 : 1);
