// report.mjs — the audit report: the evidence pack as one self-contained page an auditor can read, print, and check. Every line in it
// is the pack's own; it adds no judgement. Ends with how to run the pack again. Pure: a string in, a string out.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WORD = { evidenced: 'Evidenced', refused: 'Refused: no evidence found', 'to-a-person': 'For a person' };
const KONOMI = 'Powered by the Konomi architecture, created by Thomas Frumkin.';
const GARY = 'DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.';

const lineHTML = (c) => `<blockquote><span class="at">${esc(c.name)} · page ${esc(c.page)} · line ${esc(c.from)}${c.to !== c.from ? `–${esc(c.to)}` : ''}</span>${esc(c.text)}<span class="term">stands on: “${esc(c.term)}”</span></blockquote>`;

/** reportHTML(pack, { source, cites, url }) → the report. source: the obligations as the regime file states them (id → { obligation, cite }) */
export function reportHTML(pack, opts = {}) {
  const src = opts.source || {}, sm = pack.summary, url = opts.url || '';
  const rows = pack.obligations.map((o) => {
    const s = src[o.id] || {};
    const decisions = o.decisions.map((d) => `<li>${esc(d.reviewer)} · ${esc(d.action)}${d.call ? ` → ${esc(d.call)}` : ''} · document ${esc(d.doc)} · ${esc(d.at)}</li>`).join('');
    const acks = pack.acks.filter((a) => a.obligation === o.id).map((a) => `<li>${esc(a.reviewer)} · ${esc(a.action)} the gap · ${esc(a.at)}${a.note ? ` · ${esc(a.note)}` : ''}</li>`).join('');
    return `<section class="ob ${esc(o.status)}"><h3><span class="st">${esc(WORD[o.status] || o.status)}</span> ${esc(o.ref)} · ${esc(o.title)}</h3>
${s.obligation ? `<p class="what">${esc(s.obligation)}</p>` : ''}${o.cites.map(lineHTML).join('')}${o.doubts.length ? `<p class="why">These lines do not stand as evidence: they deny the obligation's word or touch it only in passing. A person decides.</p>${o.doubts.map(lineHTML).join('')}` : ''}
${o.status === 'refused' ? '<p class="why">No line of the files loaded carries this obligation\'s words. Nothing was invented to fill it.</p>' : ''}
${decisions || acks ? `<ul class="dec">${decisions}${acks}</ul>` : ''}${s.cite ? `<p class="src">Source: <a href="${esc(s.cite.url)}">${esc(s.cite.label)}</a></p>` : ''}</section>`;
  }).join('\n');
  const files = pack.bundle.files.map((f) => `<tr><td>${esc(f.id)}</td><td>${esc(f.name)}</td><td>${esc(f.state)}</td><td>${esc(f.pages)}</td><td class="h">${esc(f.sha256)}</td></tr>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Audit report: ${esc(pack.organisation.name)}, ${esc(pack.regime.id)}</title>
<style>
body{font:15px/1.55 system-ui,Segoe UI,Arial,sans-serif;color:#10202a;max-width:60rem;margin:2rem auto;padding:0 1rem}
h1{font-size:1.6rem;margin:.2rem 0}h2{margin:2rem 0 .6rem;font-size:1.15rem;border-bottom:1px solid #c9d6dc;padding-bottom:.3rem}h3{margin:0 0 .4rem;font-size:1rem}
.sum{display:flex;gap:1.4rem;flex-wrap:wrap;margin:1rem 0}.sum div{border:1px solid #c9d6dc;border-radius:.5rem;padding:.6rem 1rem}.sum b{display:block;font-size:1.6rem}
.ob{border:1px solid #c9d6dc;border-left:4px solid #8aa;border-radius:.4rem;padding:.8rem 1rem;margin:.8rem 0;break-inside:avoid}
.ob.evidenced{border-left-color:#0a9e82}.ob.refused{border-left-color:#c0392b}.ob.to-a-person{border-left-color:#c58b00}
.st{display:inline-block;font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-right:.4rem}
blockquote{margin:.5rem 0;padding-left:.8rem;border-left:2px solid #c9d6dc}.at,.term{display:block;font:12px ui-monospace,Consolas,monospace;color:#456}
.what,.src,.why{margin:.3rem 0;color:#345}.why{color:#7a4a00}.dec{font-size:.85rem;color:#234}
table{border-collapse:collapse;width:100%;font-size:.8rem}td,th{border:1px solid #c9d6dc;padding:.25rem .4rem;text-align:left}.h{font:11px ui-monospace,Consolas,monospace;word-break:break-all}
code{font:12px ui-monospace,Consolas,monospace;word-break:break-all}footer{margin-top:2.5rem;font-size:.8rem;color:#456}
@media print{body{margin:0}.ob{page-break-inside:avoid}}
</style></head><body>
<p>Sovereign Compliance · audit report</p>
<h1>${esc(pack.organisation.name)}: ${esc(pack.regime.title)}</h1>
<p>Evidence mapped on the organisation's own device. Nothing was uploaded.</p>
<div class="sum"><div><b>${esc(sm.total)}</b>obligations</div><div><b>${esc(sm.evidenced)}</b>evidenced</div><div><b>${esc(sm.refused)}</b>refused</div><div><b>${esc(sm.toAPerson)}</b>for a person</div><div><b>${esc(sm.citations)}</b>lines cited</div></div>
<h2>The obligations</h2>
${rows}
<h2>The files the evidence was read from</h2>
<table><tr><th>Id</th><th>File</th><th>Read</th><th>Pages</th><th>SHA-256</th></tr>${files}</table>
<h2>How to run this again</h2>
<p>Receipt head <code>${esc(pack.receiptHead)}</code><br>Brief <code>${esc(pack.protocolHash)}</code><br>Files <code>${esc(pack.bundle.hash)}</code><br>Obligations <code>${esc(pack.regime.hash)}</code></p>
<p>Open ${url ? `<a href="${esc(url)}">${esc(url)}</a>` : 'the Sovereign Compliance page'}, choose "Verify a pack (auditor)", load these files, this pack and the receipt. The page re-runs the receipt's hash chain, reads every citation back from the files word for word, and re-derives every obligation above from the receipt alone.</p>
<footer>This report records evidence. It is not a certificate, an audit opinion or a SOC 2 report: those come from an accredited body or a CPA firm after its own audit.<br>${esc(KONOMI)}<br>${esc(GARY)}</footer>
</body></html>
`;
}

export default { reportHTML };
