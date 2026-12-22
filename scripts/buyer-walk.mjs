// buyer-walk.mjs — the simulated prospective-client walkthrough. Four buyers open the live page COLD and USE the tool on the sample
// evidence, open every explainer, click every control, follow every link, and report every gap. A gap is a defect a real buyer would hit;
// it is listed, not hidden. (Personas: the CISO, the DPO / compliance officer, the auditor, the board.)
//   node scripts/buyer-walk.mjs --url <url> [--out <file.json>]
import { chrome } from './chrome.mjs';
import { writeFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg('--url', 'https://sjgant80-hub.github.io/sovereign-compliance/');
const OUT = arg('--out', null);
const origin = new URL(URL_).origin;
const gaps = [], notes = [];
const gap = (who, what) => { gaps.push({ who, what }); console.log(`  GAP [${who}] ${what}`); };
const ok = (who, what) => { notes.push({ who, what }); console.log(`  ok  [${who}] ${what}`); };
const pick = (sel, v) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); if (!s) return false; s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`;

const c = await chrome({ width: 1360, height: 1200 });
const result = { url: URL_, at: new Date().toISOString().slice(0, 10) };
try {
  await c.goto(URL_);
  await c.until('window.__consoleReady === true', 30);

  // ---------- the DPO / compliance officer: can I map my records and sign for them? ----------
  console.log('\n— the DPO / compliance officer —');
  if (!await c.run('/standard|records|evidence/i.test(document.querySelector("#console").textContent)')) gap('dpo', 'the top of the console does not say plainly what to do'); else ok('dpo', 'the console explains itself at the top');
  await c.click('sc-sample');
  if (!await c.until('document.querySelector("#sc-results").children.length > 0', 90)) gap('dpo', 'loading the sample produced no mapping');
  else ok('dpo', `${await c.run('document.querySelector("#sc-results").children.length')} obligations mapped on the first standard`);
  await c.run(pick('#sc-regime', 'uk-data-protection') + ' && (document.querySelector("#sc-map").click(), true)');
  await c.until('document.querySelectorAll("#sc-results .sc-find").length > 10', 30);
  const uk = await c.run(`(() => { const f = [...document.querySelectorAll('#sc-results .sc-find')]; const q = f.filter((x) => x.dataset.status === 'evidenced'); return { n: f.length, evidenced: q.length, bareCall: q.filter((x) => !x.querySelector('.sc-cite blockquote')).length, refused: f.filter((x) => x.dataset.status === 'refused').length, person: f.filter((x) => x.dataset.status === 'to-a-person').length, hasAt: q.every((x) => /line \\d/.test(x.querySelector('.sc-at').textContent)), text: document.querySelector('#sc-results').textContent }; })()`);
  result.uk = { n: uk.n, evidenced: uk.evidenced, refused: uk.refused, person: uk.person };
  if (uk.bareCall) gap('dpo', `${uk.bareCall} obligations are called evidenced with nothing quoted`); else ok('dpo', 'every evidenced obligation is quoted to its document, page and line');
  if (!uk.refused) gap('dpo', 'nothing is refused: the tool may be over-calling'); else ok('dpo', `${uk.refused} obligation refused where no record carries it (no evidence found)`);
  if (!uk.person) gap('dpo', 'nothing is sent to a person: a denial may be counted as evidence'); else ok('dpo', `${uk.person} obligation sent to a person: the line denies it, so it cannot stand as evidence`);
  if (!/44A/.test(uk.text)) gap('dpo', 'the transfers obligation does not cite Article 44A'); else ok('dpo', 'the transfers obligation cites Article 44A, not the omitted Article 44');
  // sign, export, re-run
  await c.run('(() => { const r = document.querySelector("#sc-reviewer"); r.value = "A. Officer"; r.dispatchEvent(new Event("input", { bubbles: true })); const s = document.querySelector("#sc-results .sc-sign"); s.value = "agree"; s.dispatchEvent(new Event("change", { bubbles: true })); })()');
  await c.click('sc-export-pack'); await new Promise((r) => setTimeout(r, 600));
  await c.click('sc-verify');
  if (!await c.until('/re-runs clean/.test(document.querySelector("#sc-export-status").textContent)', 30)) gap('dpo', 'the signed pack did not re-run clean'); else ok('dpo', 'a signed mapping is chained onto the receipt, and the pack re-runs clean on the device');
  // my own words and my own names: a stranger's records need not name the sample organisation
  await c.run('document.querySelector("#sc-names").value = "Nobody Ltd"; document.querySelector("#sc-names").dispatchEvent(new Event("input", { bubbles: true })); true');
  await c.click('sc-map');
  await new Promise((r) => setTimeout(r, 1200));
  const nobody = await c.run('document.querySelectorAll("#sc-results .sc-find[data-status=\\"evidenced\\"]").length');
  if (nobody !== 0) gap('dpo', `${nobody} obligations are called evidenced for an organisation no file names`); else ok('dpo', 'records that name another organisation are nobody\'s evidence: nothing is evidenced');
  if (!await c.run('/the DPO|compliance officer/i.test(document.body.textContent)')) gap('dpo', 'the brochure never addresses the DPO or compliance officer'); else ok('dpo', 'the brochure addresses the DPO and compliance officer');

  // ---------- the auditor: can I re-run what I am handed, and does it catch a change? ----------
  console.log('\n— the auditor —');
  await c.click('sc-tab-verify'); await c.click('sc-v-sample');
  if (!await c.until('/re-runs clean/.test(document.querySelector("#sc-v-summary").textContent)', 30)) gap('auditor', 'the sample pack did not re-run clean in the auditor\'s tab'); else ok('auditor', `the sample pack re-runs: ${await c.run('document.querySelectorAll("#sc-v-out li.ok").length')} checks pass`);
  await c.run('document.querySelector("#console").scrollIntoView({behavior:"instant"}); true');
  const mx = await c.run(`(() => {
    const groups = [...document.querySelectorAll('#matrix details.mx-group')]; for (const g of groups) g.open = true;
    const rows = [...document.querySelectorAll('#matrix table.mx tbody tr')];
    const bad = { noCite: 0, noQuote: 0, unproven: 0, notHttps: 0 };
    for (const r of rows) { const cite = r.querySelector('a.mx-cite'); if (!cite) bad.noCite++; else if (!/^https:\\/\\//.test(cite.href)) bad.notHttps++; if (!r.querySelector('q')) bad.noQuote++; if (r.querySelector('.mx-wait') || !r.querySelector('.mx-ok')) bad.unproven++; }
    const iso = groups.filter((g) => /^ISO/.test(g.querySelector('summary b').textContent));
    return { groups: groups.length, rows: rows.length, bad, line: document.querySelector('#lawline').textContent, isoFlagged: iso.filter((g) => /paraphrased from the public clause structure; verbatim wording pending the licensed standard/.test(g.querySelector('summary b').textContent)).length, iso: iso.length, isoQuotes: iso.flatMap((g) => [...g.querySelectorAll('q')].map((q) => q.textContent)) };
  })()`);
  result.matrix = { groups: mx.groups, rows: mx.rows, bad: mx.bad, line: mx.line, iso: mx.iso, isoFlagged: mx.isoFlagged };
  if (mx.groups !== 8) gap('auditor', `the matrix shows ${mx.groups} regime groups, not the eight the six standards make`); else ok('auditor', `${mx.groups} regime groups, ${mx.rows} obligations in the matrix`);
  if (mx.bad.noCite || mx.bad.notHttps) gap('auditor', `${mx.bad.noCite + mx.bad.notHttps} matrix rows have no primary-source link`); else ok('auditor', 'every row links to its primary source');
  if (mx.bad.noQuote) gap('auditor', `${mx.bad.noQuote} matrix rows quote nothing from their source`); else ok('auditor', 'every row quotes its source');
  if (mx.bad.unproven) gap('auditor', `${mx.bad.unproven} matrix rows are not proven on the record`); else ok('auditor', 'every row shows a proof read from the record');
  if (!/0 unbacked/.test(mx.line)) gap('auditor', `the matrix summary does not say 0 unbacked: "${mx.line}"`); else ok('auditor', `summary: ${mx.line}`);
  if (mx.isoFlagged !== mx.iso || mx.iso !== 4) gap('auditor', `${mx.iso - mx.isoFlagged} of ${mx.iso} ISO regimes are not flagged as paraphrased from the public clause structure`); else ok('auditor', 'every ISO regime is flagged: paraphrased from the public clause structure, verbatim wording pending the licensed standard');
  if (mx.isoQuotes.some((q) => q.length > 90 || !/^\d/.test(q) && !/^Annex A/.test(q))) gap('auditor', 'an ISO row quotes more than a clause number and title'); else ok('auditor', 'every ISO row quotes only a clause number and title');
  if (!await c.run('/certified/i.test(document.body.textContent.replace(/No certificate is issued[^.]*\\./i, "")) === false')) gap('auditor', 'the page uses the word "certified"'); else ok('auditor', 'the page claims no certification');
  if (!await c.run('/No certificate is issued/.test(document.body.textContent)')) gap('auditor', 'the page does not say that no certificate is issued'); else ok('auditor', 'the page says plainly that no certificate is issued');
  if (!await c.run('/ISO 9001:2026 supersedes ISO 9001:2015/.test(document.querySelector("#reds").textContent) && /superseded/.test(document.querySelector("#exposure").textContent)')) gap('auditor', 'the ISO 9001:2026 supersession is not stated on the page'); else ok('auditor', 'the ISO 9001:2026 supersession is stated, with its source');

  // ---------- the CISO: does anything leave the device? does anything break? ----------
  console.log('\n— the CISO —');
  const off = c.requests.filter((r) => { try { return new URL(r.url).origin !== origin; } catch { return true; } }), offData = off.filter((r) => r.body);
  if (offData.length) gap('ciso', `${offData.length} off-origin request(s) carried a body`); else ok('ciso', 'no request carried the visitor\'s files off-origin');
  if (off.length) gap('ciso', `${off.length} off-origin request(s): ${off.slice(0, 3).map((r) => r.url.slice(0, 60)).join(' ; ')}`); else ok('ciso', 'zero off-origin requests at all');
  if (c.problems.length) gap('ciso', `${c.problems.length} console error(s): ${c.problems[0]}`); else ok('ciso', 'no console errors');
  if (!await c.run('/byte-identical|byte-for-byte/.test(document.body.textContent)')) gap('ciso', 'the page never says the engine is the gated product\'s bytes'); else ok('ciso', 'the page says the engine is byte-for-byte the gated product');

  // ---------- the board: the case, the exposure, the open red ----------
  console.log('\n— the board —');
  const chips = await c.run(`[...document.querySelectorAll('[data-bind^="chip."]')].map((e) => ({ k: e.getAttribute('data-bind'), t: e.textContent, href: e.getAttribute('href') }))`);
  result.chips = chips;
  const unsealed = chips.filter((x) => /sealing now/i.test(x.t));
  if (unsealed.length) gap('board', `${unsealed.length} proof chips have no record behind them (${[...new Set(unsealed.map((x) => x.k))].join(', ')})`); else ok('board', `${chips.length} proof chips, each filled from a record`);
  if (chips.some((x) => !x.href)) gap('board', 'a proof chip leads nowhere'); else ok('board', 'every chip links to its record');
  const ex = await c.run(`(() => { const li = [...document.querySelectorAll('#exposure li')]; return { n: li.length, cited: li.filter((x) => x.querySelector('a.mx-cite') && x.querySelector('q')).length }; })()`);
  result.exposure = ex;
  if (ex.n < 3 || ex.cited !== ex.n) gap('board', `the exposure list has ${ex.n} items, ${ex.cited} with a quoted primary source`); else ok('board', `${ex.n} real exposures, each quoted from its source`);
  if (!await c.run('/refuses to mark a control met without a real artifact/.test(document.querySelector("#about h2").textContent)')) gap('board', 'the case does not lead with the wedge'); else ok('board', 'the case leads with the wedge');
  if (!await c.run('/open red/.test(document.querySelector("#reds").textContent) && /0 of 4/.test(document.querySelector("#reds").textContent)')) gap('board', 'the open red (records in other words, 0 of 4) is not visible'); else ok('board', 'the open red is on the page: 0 of 4 records in other words found');

  // ---------- everyone: no dead control, no empty explainer ----------
  console.log('\n— every buyer: click everything —');
  const expanders = await c.run('(() => { let empty = 0, total = 0; for (const d of document.querySelectorAll("details.honest")) { total++; d.open = true; const t = d.querySelector(".in, div"); if (!t || t.innerText.trim().length < 40) empty++; } return { total, empty }; })()');
  if (expanders.empty) gap('all', `${expanders.empty} of ${expanders.total} expanders are empty`); else ok('all', `${expanders.total} explainers all have content`);
  await c.run('document.querySelector("#c-name").value="Test Buyer"; document.querySelector("#c-org").value="Test Ltd"; document.querySelector("#c-email").value="buyer@test.example";');
  await c.click('c-send');
  if (!await c.until('document.querySelector("#c-status").textContent.length > 10', 5)) gap('all', 'the contact button does nothing'); else ok('all', 'the contact button prepares an email (nothing sent from the page)');
  result.links = await c.run('[...new Set([...document.querySelectorAll("a[href^=\\"http\\"]")].map((a) => a.href))]');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await new Promise((r) => setTimeout(r, 700));
  const over = await c.run('document.documentElement.scrollWidth - window.innerWidth');
  result.mobileOverflow = over;
  if (over > 4) gap('all', `on a phone the page is ${over}px wider than the screen`); else ok('all', 'on a phone nothing pushes the page sideways');

  result.gaps = gaps; result.notes = notes; result.offOrigin = off.length; result.offData = offData.length;
  console.log(`\nBUYER WALKTHROUGH: ${gaps.length} gap(s) found.`);
  if (OUT) { writeFileSync(OUT, JSON.stringify(result, null, 1)); console.log('wrote ' + OUT); }
} finally { await c.close(); }
process.exit(gaps.length ? 1 : 0);
