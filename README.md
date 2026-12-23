# Sovereign Compliance

**Live: https://sjgant80-hub.github.io/sovereign-compliance/**

A compliance tool that refuses to mark a control met without proof. The second face of the compliance-proof engine behind
[Sovereign Law](https://sjgant80-hub.github.io/sovereign-law/).

One **working console** over six standards: ISO/IEC 42001, ISO/IEC 27001, ISO 9001, ISO 45001, UK GDPR (with the Data
Protection Act 2018 and the ICO's guidance) and SOC 2. A compliance officer chooses a standard and loads their own policies,
logs and registers. The gated kernel **maps each obligation to the line of their own record that evidences it** (quoted to its
document, page and line) **or refuses**: "no evidence found". A line that denies the obligation's word never counts as
evidence; it goes to a person. The officer signs each mapping. The evidence pack, an audit report and a **re-runnable receipt**
export to their own machine, and an auditor re-runs the pack in a second tab against the files. **Nothing is uploaded.**

The working tool is the first screen. Below it, one click away: the **compliance matrix** (obligation → the feature that
answers it → the proof you can check) and the **proof-backed case** (every claim with its record beside it).

**Keep what you proved.** Save the proved lines to one record per client or company, shared by Sovereign Compliance and Sovereign Law in your own browser. Look a line up later, check it against the files again, download it or delete it. The record is `kernels/store/`, byte for byte from [assertion-store](https://github.com/sjgant80-hub/assertion-store).

## The engine is imported, not rebuilt

- The **cite-or-refuse kernel** (docdec PDF reader, review seam, hash-chained receipt, reviewer `sign()`) is vendored
  **byte-for-byte** from the live Defensible product into `kernels/defensible/`, hash-pinned in `VENDOR-HASHES.json` and checked
  identical by `VERIFY-VENDOR.mjs`.
- The **data-driven compliance matrix** is vendored byte-for-byte from the live Sovereign Law product into `kernels/matrix/`
  (`VENDOR.json`, `VERIFY-VENDOR.mjs`).
- One new, mutation-gated module, `src/evidence.mjs`, sits between them: it writes the kernel's brief from an obligation set,
  reads the kernel's citations back as obligations, and builds the pack. It reads no file and judges no document itself.

## A standard is a data file

`data/regimes/<id>.json` holds each obligation: its regime, the words of its primary source (`cite`), the feature that answers
it, a proof that must resolve against a recorded artifact, and `evidence`, the words the console looks for in a record.
Add a standard by adding a file and naming it in `data/regimes/index.json`; no engine file is touched (ISO 45001 was added this
way). Two rules are in the code:

- **A statement that cannot be verified does not go on the page.** `scripts/verify-cites.mjs` reads every primary source and
  looks for the exact quoted words (`data/cites.json`). A row whose quotes are not on record as found is **withheld**.
- **A proof cell shows only what the record holds.** Its numbers are read from `data/walk.json` (the live headless-Chrome
  walk), `data/gates.json` or the kernel hashes.

ISO standards are sold, not published: their rows quote only the clause number and title, read from the contents pages of each
standard's free preview, cite the official ISO catalogue page, and are flagged on the page as paraphrased from the public
clause structure, with verbatim wording pending the licensed standard. SOC 2 rows quote a short fragment of the AICPA's text.
UK rows quote legislation.gov.uk and ico.org.uk (UK Article 44 was omitted on 5 February 2026; the transfers row cites 44A).
ISO 9001:2026 supersedes ISO 9001:2015; this build maps the 2015 clauses and says so on the page.

## The nine sealed claims (S1–S9)

Written down before the run in `CLAIMS.md`, frozen by `SEAL.json`, ruled on by `src/claims.mjs` from `data/run.json`, and
re-derivable in the browser. S1 the tool is real and sovereign (0 off-origin calls carry your files); S2 the engine is imported,
not rebuilt; S3 every number is sourced; S4 the mapping finds what is planted and refuses what is not; S5 records written in
other words are found (the open red: the proposer matches words, not meaning); S6 an auditor can re-run the pack; S7 the contact
path takes only name, organisation and email; S8 the live page passes the page law; S9 every compliance row is proven on the
record. A failed claim stays on the page, in red.

No certificate is issued. A certificate comes from an accredited body's audit and a SOC 2 report from a CPA firm's; this
produces the auditable, re-runnable evidence those audits ask for.

## Build and verify

```
node scripts/make-regimes.mjs                                # write data/regimes/*.json from the tables in scripts/regimes/
node scripts/verify-cites.mjs                                # every quote, read back from its primary source
node scripts/make-sample.mjs && node scripts/make-sample-pack.mjs   # the sample evidence set and its sample pack
node scripts/make-page.mjs                                   # build + bake index.html
node --test test/claims.test.mjs test/evidence.test.mjs test/matrix.test.mjs test/page.test.mjs test/regimes.test.mjs test/sample.test.mjs test/vendor.test.mjs test/light.test.mjs
node scripts/seal.mjs --check                                # the sealed claims and engine are unchanged
node kernels/defensible/VERIFY-VENDOR.mjs                    # the kernel is byte-for-byte the live product
node kernels/matrix/VERIFY-VENDOR.mjs                        # the matrix engine is byte-for-byte the live product
node scripts/gates.mjs --witness <witness.mjs> --check       # the mutation gate is CLEAN
node scripts/matrix-check.mjs                                # S9: every row proven, none withheld
node scripts/sources.mjs                                     # S3: no invented number
node scripts/serve.mjs . 8817                                # preview on 127.0.0.1
node scripts/walk.mjs --url <url> --out data/walk.json       # headless-Chrome walk of every control
node C:/Users/sjgan/.claude/claudedidy/preflight.mjs --page <live url>
```

Built by Kar. MIT licence (holder Simon Gant). Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).

Powered by the Konomi architecture, created by Thomas Frumkin.

DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.
