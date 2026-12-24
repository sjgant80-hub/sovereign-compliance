// walk-ask-all.mjs <base url> [shots dir] [only,these,products] — one browser, one profile: the question box in every product at the address, over that product's own sample files and the real readers. In each one a question
// the files answer is settled by a reader, kept, and comes back from the record with nothing read again; a question they do not answer goes to a person; what one product kept is found from the next one; and nothing is sent.
import { chrome, sleep } from './chrome.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
const [BASE, SHOTS, ONLY] = process.argv.slice(2), origin = new URL(BASE).origin, steps = []; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const step = async (name, f) => { let ok; try { ok = await f(); } catch (e) { ok = String(e.message || e).slice(0, 300); } steps.push(ok === true); console.log((ok === true ? 'ok   ' : 'FAIL ') + name + (ok === true || ok === false ? '' : '  -> ' + JSON.stringify(ok).slice(0, 400))); };
const c = await chrome({ width: 1280, height: 950 }), WHO = 'Six Questions Ltd', q = JSON.stringify;
const text = (sel) => c.run(`(document.querySelector(${q(sel)}) || {}).innerText || ''`), flat = (s) => s.replace(/\s+/g, ' ').trim();
const still = (sel) => c.run(`(async () => { const e = document.querySelector(${q(sel)}), at = () => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return [r.top, r.left].join(); }; let was = at(), same = 0; for (let i = 0; i < 100 && same < 3; i++) { await new Promise((r) => setTimeout(r, 50)); const now = at(); same = now === was ? same + 1 : 0; was = now; } })()`);
const press = async (id) => { await still('#' + id); await c.click(id); }, button = async (act) => { await still(`#ask-out [data-act="${act}"]`); await c.run(`document.querySelector('#ask-out [data-act="${act}"]').click()`); };
const ask = async (words, t = 120) => { await c.type('ask-q', words); await press('ask-go'); await sleep(150); await c.until("document.getElementById('ask-go').textContent === 'Ask'", t); const [says, line, whose, way] = await c.run("[document.getElementById('ask-say').innerText, (document.querySelector('#ask-out .ask-card blockquote') || {}).innerText || '', (document.querySelector('#ask-out .ask-card p > b') || {}).innerText || '', [...document.querySelectorAll('#ask-out .ask-card ol li')].map((l) => l.textContent.trim())]"); return { says, line: flat(line), whose, way }; };
// each product with the shared box: how its sample is brought in, a question its files answer with a word of the line that answers it, and one they do not
const P = [
  ['sovereign-compliance', 'Sovereign Compliance', async () => { await c.until('window.__consoleReady === true', 30); await press('sc-sample'); }, 'Who approves access requests?', /approved by the line manager and the system owner/, 'What is the policy on parental leave?'],
  ['sovereign-law', 'Sovereign Law', async () => { await press('sl-sample'); }, 'When did the sea trials for Calder Star take place?', /Sea trials for Calder Star took place on 22 May/, 'What is the penalty for smoking on site?'],
  ['defensible-review', 'Defensible', async () => { await press('useSample'); await c.until('!document.getElementById("bRun").disabled', 60); await press('bRun'); }, 'How long is the extension of time claimed?', /the extension of time claimed\s+is 41 days/, 'What colour is the carpet in the lobby?'],
  ['sovereign-procurement', 'Sovereign Procurement', async () => { await press('example'); }, 'Where is content stored and processed?', /stored and processed in the United Kingdom only/, 'What is the policy on office pets?'],
].filter(([p]) => !ONLY || ONLY.split(',').includes(p));
let kept = null;
try {
  for (const [path, name, sample, yes, word, no] of P) {
    await c.goto(`${BASE}${path}/`); await c.until("document.getElementById('rec-owner')", 30); await sample();
    await step(`${name}: with files open, the question box is there`, async () => await c.until("(document.getElementById('ask-q') || {}).offsetParent && /^Save [1-9]/.test(document.getElementById('rec-save').textContent)", 90));
    // the sample names its own company once it is in: a name typed before that is replaced by it
    await sleep(400); await c.type('rec-owner', WHO); await sleep(500); const t = Date.now(); await press('ask-open');
    await step(`${name}: the readers open`, async () => await c.until("document.getElementById('ask-open').hidden || /did not open/.test(document.getElementById('ask-say').innerText)", 420) && await c.run("document.getElementById('ask-open').hidden") || await text('#ask-say')); console.log(`       in ${Math.round((Date.now() - t) / 1000)} s`);
    let a; await step(`${name}: "${yes}" is settled by a reader, with its line`, async () => { a = await ask(yes); console.log(`       ${a.whose} ${a.line.slice(0, 150)}`); return /^Answered by the (small|deeper) reader\.$/.test(a.whose) && word.test(a.line) || a; });
    await step(`${name}: kept, and asked again, it comes back from the record with nothing read`, async () => { await button('keep'); if (!await c.until(`document.getElementById('ask-say').innerText === 'Kept on the record for ${WHO}.'`, 15)) return `${await text('#ask-say')} | ${await text('#ask-out .ask-card')}`; const b = await ask(`  ${yes.toUpperCase()} `); return b.says === 'Answered from the record. Nothing was read again.' && b.line === a.line && b.way.length === 1 || b; });
    if (SHOTS) { await still('#ask-q'); await sleep(300); await c.shot(join(SHOTS, `ask-${path}.png`)); }
    await step(`${name}: "${no}" goes to a person, with the nearest lines`, async () => { const b = await ask(no); console.log(`       ${b.whose}`); return b.says.startsWith('No clear answer. The nearest lines are below.') && /^A person/.test(b.way.at(-1) || '') || b; });
    if (kept) await step(`${name}: what ${kept.name} kept for the same name is found from here, by the same line`, async () => { const b = await ask(kept.yes); console.log(`       ${b.whose} ${b.line.slice(0, 150)}`); return b.line === kept.line && b.says.startsWith('Answered') || b; });
    kept = { name, yes, line: a.line };
  }
  await step('no script error on any page', () => c.problems.length === 0 || c.problems.slice(0, 3));
  const real = c.requests.filter((r) => /^https?:/.test(r.url)), off = real.filter((r) => new URL(r.url).origin !== origin), sent = real.filter((r) => r.method !== 'GET' || r.body);
  await step(`nothing left the pages: ${real.length} requests, all to this address, none carrying anything`, () => (off.length === 0 && sent.length === 0) || off.concat(sent).slice(0, 3).map((r) => `${r.method} ${r.url}`));
} finally { await c.close(); }
console.log(`${steps.filter(Boolean).length} of ${steps.length} steps`); process.exit(steps.every(Boolean) ? 0 : 1);
