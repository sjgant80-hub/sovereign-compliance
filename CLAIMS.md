# Sovereign Compliance — the claims, written down before the run

Sovereign Compliance is one working console over six standards. A compliance officer chooses ISO/IEC 42001,
ISO/IEC 27001, ISO 9001, ISO 45001, UK GDPR (with the Data Protection Act 2018 and the ICO's guidance) or SOC 2, and
loads their own policies, logs and registers. The gated kernel maps each obligation to the line of their own record that
evidences it, quoted to its document, page and line, or refuses. The officer signs each mapping; the evidence pack, the
audit report and a re-runnable receipt export to their own machine. Nothing is uploaded. An auditor re-runs the pack in a
second tab.

The engine is not new. The **cite-or-refuse kernel** is vendored into this repository **byte-for-byte** from the live
Defensible product (`kernels/defensible`, every file hash-pinned in `VENDOR-HASHES.json` and checked identical by
`VERIFY-VENDOR.mjs`), and the **data-driven compliance matrix** is vendored byte-for-byte from the live Sovereign Law product
(`kernels/matrix`, pinned in `VENDOR.json`). One new, mutation-gated module, `src/evidence.mjs`, sits between them: it writes
the kernel's brief from an obligation set, reads the kernel's citations back as obligations, and builds the pack. It reads no
file and judges no document itself.

The nine claims and their pass marks, fixed before the run and frozen by `SEAL.json`:

| | Claim | Passes when |
| --- | --- | --- |
| **S1** | The working tool is real and sovereign | In headless Chrome the console loads, the sample evidence is mapped for every standard to a cite-or-refuse result, the evidence pack and receipt export, and **zero off-origin calls carry the visitor's files**. |
| **S2** | The engine is imported, not rebuilt | Every file of the cite-or-refuse kernel and the compliance matrix is **byte-identical to the live product it is vendored from**, at its pinned commit. |
| **S3** | Every number on the page is sourced | Each number or claim on the page traces to a product's gated result or a cited public fact; **zero are invented** (no invented stats, logos or testimonials). |
| **S4** | The mapping finds what is planted and refuses what is not | On the sample evidence set, every planted record is found with a line that reads back, every planted gap is refused, every planted trap is sent to a person, and **no citation is invented**. |
| **S5** | Records written in other words are found | **At least half** of the planted records that evidence an obligation in words the standard's list does not carry are found by the proposer; the number found is on the page whatever it is. |
| **S6** | An auditor can re-run the pack | A second tab checks the exported pack against the receipt and the files with every check passing, and a pack altered after export fails a check. |
| **S7** | No customer data is captured | The contact path collects only name, organisation and email to start a conversation; no field takes evidence or customer data. |
| **S8** | The page passes the page law | The live page passes `preflight --page`: both credits verbatim, no pricing, no hedging, no demo framing, the working tool is the first screen. |
| **S9** | Every compliance row is proven on the record | Every obligation shown in the compliance matrix quotes a primary source that was **verified against that source** (`data/cites.json`), and its proof resolves against a **recorded artifact** (the live walk, the gate record, the kernel hashes). No row is unbacked; none is withheld. |

Each claim is ruled on by `src/claims.mjs` from the recorded run in `data/run.json`, with the same gated code the page runs
in the browser. A claim with no run behind it reads "sealing now", never a pass. A failed claim is kept on the page, in red.

## The compliance matrix is an engine, and its data is checked

Every standard is a data file (`data/regimes/<id>.json`): for each obligation, its regime, the words of its primary source,
the console feature that answers it, a proof, and the words the console looks for in a record. Two rules are in the code:

- **A statement that cannot be verified does not go on the page.** `scripts/verify-cites.mjs` reads every primary source and
  looks for the exact quoted words. A row whose quotes are not on record as found is withheld.
- **A proof cell shows only what the record holds.** Its numbers are read from the artifact; a check the record does not
  meet shows the row as not proven, never as a pass.

The ISO standards are sold, not published. Their rows quote only the clause number and title, read back from the contents
pages of each standard's free preview, and cite the official ISO catalogue page. The wording of the requirements is not
reproduced; each ISO regime is flagged on the page as paraphrased from the public clause structure, with verbatim wording
pending the licensed standard. SOC 2 rows quote a short fragment of the AICPA's text. UK rows quote legislation.gov.uk and
ico.org.uk. A new standard is a new data file named in `data/regimes/index.json`: the engine is not touched, and the sixth
ISO standard arrived exactly that way.

## The open red, stated plainly

The proposer today matches the words of each standard's list. Of the four planted records written in other words, it found
**none** (S5, red, kept on the page). The meaning layer, the-weave, is the named next proposer; whatever proposes, the kernel
still cites the line or refuses, and the officer signs.

## What this is not

No certificate is issued. ISO and SOC 2 attestations come from an accredited body's or a CPA firm's own audit; this produces
the auditable, re-runnable evidence those audits ask for. Evidence found is not a control met: the officer signs each mapping
and the auditor judges whether it satisfies the clause. One sealed run is one sealed run: it is measured on the sample
evidence set, written for this page by the same author as the words it is mapped with, so it proves the mechanism and says
nothing about files it has not seen.
