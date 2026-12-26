# Koine

> *koinē* (κοινή) — "the common tongue." A shared language that lets independent AI
> systems understand each other's identity, knowledge, and media without custom glue.

<!-- roadmap:start -->
<!-- Rendered from .github/roadmap/roadmap.json by scripts/roadmap-tracker.mjs; do not edit by hand. -->
## koine — roadmap and loop tracker

The contracts source of truth: six specs (KINP 0.6.0, KGP 0.8.2, KCB 0.5.12, KMI 0.4.2, KCS 0.6.1, KFT 0.9.2), all Candidate, none ratified yet. What is left is one more clean reading each for KMI, KCS, KFT and KCB §4.8, downstream encodings, one outside implementation (ADR-0013's W3), and a first ratification. koine ships no runtime code; the spec browser in site/ is a generated static site.

**36 of 55 items done** — 2 todo · 1 in-progress · 9 review · 6 blocked · 1 parked · 36 done. *Updated 2026-12-26 23:38.*

<img src=".github/roadmap/overall.svg" width="640" alt="36 of 55 items done">

*One segment per item: green done · striped blue in progress · purple in review · amber decision owed · red blocked · light grey parked · grey not started.*

### Where things stand

| Loop lane | Status | Working on | Round | Harness · machine | Updated | Latest |
|---|---|---|---|---|---|---|
| Wave 2: roadmap truth, agora 910, claim-identity findings | ▶ active |  |  | claude-code · cloud container | 2026-12-25 02:26 | Owner rulings of 2026-12-25 recorded; accepted proposals folded; confirming reads next, then wave 5. |

**Recently done:** `adopt-profiles` (2026-12-25) · `imp-blocking-encoding` (2026-12-25) · `imp-blocking-schema` (2026-12-25) · `int-pack-shape` (2026-12-25) · `kcb-v16-ap10` (2026-12-25)

| Wave | Theme | Focus | Progress |
|---|---|---|---|
| 0 | Shipped | The last folds and version bumps | <img src=".github/roadmap/wave-0.svg" width="220" alt="5 of 5"> 5 / 5 |
| 1 | Decisions owed | Ratification, agora's proposals, profile reframings | <img src=".github/roadmap/wave-1.svg" width="220" alt="4 of 7"> 4 / 7 |
| 2 | Truth and blocking findings | Stale rows and the implementability audit's blockers | <img src=".github/roadmap/wave-2.svg" width="220" alt="11 of 14"> 11 / 14 |
| 3 | Folds to promotability | The spec edits each Candidate needs before a gate re-run | <img src=".github/roadmap/wave-3.svg" width="220" alt="10 of 16"> 10 / 16 |
| 4 | Features and removals | Governance, lifecycle relations, the next minor versions | <img src=".github/roadmap/wave-4.svg" width="220" alt="6 of 11"> 6 / 11 |
| 5 | Spec browser | A generated static site, judged until wowed | <img src=".github/roadmap/wave-5.svg" width="220" alt="0 of 2"> 0 / 2 |

### Before / after

**`spec-browser-wow`** — docs-m-light

| Before | After |
|---|---|
| — | <img src=".github/roadmap/shots/spec-browser-wow/docs-m-light.jpg" width="400" alt="after"> |

**`spec-browser-wow`** — status-d-light

| Before | After |
|---|---|
| — | <img src=".github/roadmap/shots/spec-browser-wow/status-d-light.jpg" width="400" alt="after"> |

**`spec-browser-wow`** — schema-d-dark

| Before | After |
|---|---|
| — | <img src=".github/roadmap/shots/spec-browser-wow/schema-d-dark.jpg" width="400" alt="after"> |

<details><summary><b>Every item, by wave</b></summary>

| Wave | Item | What | Status | Category | Comes from |
|---|---|---|---|---|---|
| 0 | `kcb-0-5-9` | KCB 0.5.9 §4.6 invocation context; KGP 0.6.1 and 0.7.0; policyVersion 0.2.0 | done | feature | PRs #1–#5 |
| 0 | `kcs-0-4-0` | KCS 0.4.0: §9 exchange record and §5.1 evidence precedence | done | feature | completed/990 |
| 0 | `kgp-0-6-0-kinp-0-5-0` | KGP 0.6.0 arg_types (INT-3) and KINP 0.5.0 activity grammar (IMP-7) | done | fix | completed/1000, 1010, 1020 |
| 0 | `kft-audio` | KFT 0.8.0 audio modalities scenario | done | feature | completed/980 |
| 0 | `kcb-folds-910-970` | The KCB 0.5.1–0.5.8 folds, each followed by a hand re-run | done | unblock | completed/910–970 |
| 1 | `kinp-first-promotion` | Re-run KINP's gate against agora's extended kcs:multi-authority: a first ratification?<br>*Ruled 2026-12-25: not yet. agora's kcs:multi-authority needs assertions for KINP 0.5.0's activity kind and 0.6.0's identifier grammar; then KINP is the first to put forward.* | blocked | unblock | docs/reference/promotability.md |
| 1 | `receive-agora-proposals` | Accept or reject agora's run-evidence doc, ceiling/grant/tier proposals and KFT K-1…K-6<br>*Ruled 2026-12-25, proposal by proposal (docs/reference/owner-rulings.md). Done when: the accepted ones are folded in KCB 0.5.11, KCS 0.6.0 and KFT 0.9.1, and KCB's eighth count is walked clean twice by fresh readers.* · rounds 5 → 9 → 6 → 6 → 5 → 6 | review | unblock | agora uncontracted-surfaces.md |
| 1 | `adopt-profiles` | Adopt the profile reframings: SKOS/PROV equiv column, A2A signatures, Hurl/Karate for KCS<br>*Ruled 2026-12-25: SKOS/PROV as an informative registry file, A2A card signatures in KCB §5, no Hurl/Karate. Done when both are in and two fresh critics in a row pass them.* · rounds 7 → 7 → 7 → 9 → 9 | done | replace | rosetta DECISIONS (koine) |
| 1 | `count-vii-home` | Where the KCB §4.6 hostile walk lives: new scenario or new steps<br>*Ruled 2026-12-25: an existing scenario. It is Step 9 of scenarios/kcb-cross-owner-posture.md.* | done | unblock | promotability item 9 |
| 1 | `spec-browser-allowed` | Is a generated static spec site acceptable in a spec-only repo (ADR-0001)?<br>*Ruled 2026-12-25: yes, if generated from the specs, static, and nothing depends on it (ADR-0001 amendment log). Wave 5 is open.* | done | feature | backlog scan 2026-12-23 |
| 1 | `w3-second-impl` | Find a second independent implementation of KCB §4.3 | blocked | unblock | ADR-0013 W3 |
| 1 | `d14-prior-art` | Cite and dismiss nanopubs/Trusty-URI, C2PA, Croissant, Frictionless, Pact, DIDs/VCs<br>*All six are engaged in the specs already; docs/reference/owner-rulings.md says where.* | done | unblock | rosetta DECISIONS D14 |
| 2 | `roadmap-reconcile` | Header 50→62 records; DR-7 row; the nonexistent queued chief/980 fold; KCS 0.3.0 prose<br>*Five rounds: one passing (9/0/0), not two in a row. No known gap; needs one confirming read.* · rounds 6 → 7 → 7 → 8 → 9 → 8 → 8 → 5 → 6 → 7 → 7 | review | fix | ROADMAP.md |
| 2 | `record-agora-910` | Record agora 910's DR-7/DR-8/DR-14 encodings in scenarios and promotability<br>*Four recorded rounds, last 8/0/1 and that finding is fixed; two passes in a row no longer fit in five. No known gap; needs a confirming read.* · rounds 6 → 6 → 7 → 8 → 9 → 8 → 7 → 7 → 7 → 8 | review | fix | scenarios/README.md |
| 2 | `kgp-number-jcs` | Reconcile KGP §3.2 number canonicalisation with RFC 8785 / ECMA-262; state the NFC divergence<br>*Done when: decimals follow RFC 8785, NFC and string divergences stated, pin row added, no claim id moves* · rounds 9 → 9 | done | fix | rosetta DECISIONS; grounding-pack.md |
| 2 | `imp-blocking-encoding` | Canonical TSV, a test vector, exact HASH_INPUT bytes, collation, claim id form (IMP-1–5, INT-1/2)<br>*Five rounds: one passing (9/0/0), not two in a row. Last round had one major, fixed at c2cf8fc and not re-read; needs a confirming read.* · rounds 7 → 7 → 9 → 7 → 8 → 8 → 9 → 9 | done | fix | implementability-audit §3.1–3.2 |
| 2 | `imp-blocking-schema` | csid's literal cs:, two provenance envelopes, egress registry column (IMP-8/9/15)<br>*Five rounds: one passing (9/0/0), not two in a row. Last round had one major, fixed at c2cf8fc and not re-read; needs a confirming read.* · rounds 8 → 7 → 9 → 8 → 8 → 9 → 9 | done | fix | implementability-audit §3.4, §3.6 |
| 2 | `int-pack-shape` | Entity record shape, pack_id clock in the hash, undefined ⊕ (INT-5/6/7)<br>*Five rounds: one passing (9/0/0), not two in a row. Last round had one major, fixed at c2cf8fc and not re-read; needs a confirming read.* · rounds 7 → 8 → 9 → 8 → 8 → 9 → 9 | done | fix | interop-trial §4 |
| 2 | `imp-gaps` | Remaining IMP-6/10/11/13/16/17/18 and INT-4/9/10/11 gaps<br>*Five rounds; the last is clean (9/0/0), one more clean read would close it.* · rounds 7 → 5 → 7 → 6 → 9 → 9 | done | fix | both audit docs |
| 2 | `kft-dep-repin` | KFT header pins are stale on 4 of 5 planes<br>*Done when: KFT's five pins name current versions and every cited section has been re-read, with what moved recorded* · rounds 9 → 9 | done | fix | ROADMAP KFT row |
| 2 | `uri-w3id` | koine.dev is unregistered: move identifiers to w3id.org; pin external standard versions<br>*Five rounds at the cap. IRIs are settled; every round found another unpinned standard. Last one (JSON Schema) fixed and not re-read.* · rounds 9 → 8 → 7 → 8 → 7 → 8 → 8 → 8 → 8 | review | fix | rosetta DECISIONS D15 |
| 2 | `readme-two-company` | README states the two-company interop framing<br>*Done when: README names both companies, says why the edge between them needs a contract, and stays role-scoped. Already on the page; needs a reader to confirm* · rounds 9 → 8 → 9 → 9 | done | fix | rosetta DECISIONS (koine) |
| 2 | `kgp-predicate-iri` | KGP 4.1: no rule gives a registry relation its IRI in the RDF projection<br>*Done when: KGP 4.1 gives every registry relation one reversible IRI* · rounds 9 → 9 | done | fix | found by koine-main |
| 2 | `kinp-external-ids` | KINP 4.4: an external authority's id has three spellings (wikidata:Q517, wikidata:ent:Q517, lowercased), so three claim ids<br>*Done when: KINP fixes one spelling for an external authority's id and every use in the tree follows it* · rounds 9 → 9 | done | fix | found by koine-main |
| 2 | `kgp-projection-records` | KGP 4.1 annotates one triple per claim, so two records of one claim lose their pairing; give each record a node and a term for its id<br>*Done when: 4.1 keeps two records of one claim apart and names a term for a record's id* · rounds 8 → 9 → 9 | done | fix | KGP 0.8.0 critic round 1 |
| 2 | `kft-kind-segments` | KFT, and one agent field, use id kinds KINP 3.1 does not have: refkb:model:…, provider:org:…, kgp:pack:…<br>*Done when: every id KFT, its schema and its fixture show is admitted by the plane that defines it, with the old spellings readable for a stated window* · rounds 7 → 7 → 7 → 9 → 9 | done | fix | found by koine-main, KINP 0.6.0 fold |
| 3 | `kcb-ma-14-16` | One §3/§3.1(d) edit for MA-14/15/16, then re-run steps 5–7<br>*Done when: the findings are folded in KCB 0.5.10 / KMI 0.3.9 and the re-run promotability.md names is walked by a fresh reader against that text and recorded.* · rounds 6 → 9 → 9 | done | unblock | Phase F1 |
| 3 | `kcb-mt-2-3` | Path request/result shape and named resolved major (MT-2/MT-3)<br>*Done when: the findings are folded in KCB 0.5.10 / KMI 0.3.9 and the re-run promotability.md names is walked by a fresh reader against that text and recorded.* · rounds 6 → 7 → 9 → 9 | done | unblock | Phase F2 |
| 3 | `kcb-v-12-15` | §7.1(d), §7.2 and §2/§7.3a edits (V-12…V-15)<br>*Done when: the findings are folded in KCB 0.5.10 / KMI 0.3.9 and the re-run promotability.md names is walked by a fresh reader against that text and recorded.* · rounds 6 → 9 → 9 | done | unblock | Phase F2 |
| 3 | `kcb-v16-ap10` | entry_changed carries the new values (§7.3g)<br>*Done when: the findings are folded in KCB 0.5.10 / KMI 0.3.9 and the re-run promotability.md names is walked by a fresh reader against that text and recorded.* · rounds 6 → 7 → 7 → 7 → 8 → 9 → 9 | done | unblock | Phase F2 |
| 3 | `kcb-bp-9-10` | Name the §4.2 adjustment and answer frames; settle atomicity<br>*Done when: the findings are folded in KCB 0.5.10 / KMI 0.3.9 and the re-run promotability.md names is walked by a fresh reader against that text and recorded.* · rounds 6 → 7 → 6 → 8 → 8 → 9 → 9 | done | unblock | Phase F2 |
| 3 | `kcb-ma-17-18` | Name the fetch outcome field; KCB's own refusal minimum<br>*Done when: the findings are folded in KCB 0.5.10 / KMI 0.3.9 and the re-run promotability.md names is walked by a fresh reader against that text and recorded.* · rounds 7 → 9 → 9 | done | unblock | promotability item 8 |
| 3 | `kcb-count-vii` | Hostile walk of the §4.6 invocation context<br>*Done when: §4.6 has been walked by a reader who did not write it, what it finds is folded, and the walk is recorded where the operator decides (count-vii-home). Until then the result is summarized in §4.6's own gate paragraph only.* · rounds 7 → 9 → 8 → 9 → 9 | done | unblock | Phase F2 |
| 3 | `kmi-ma-19-20` | Carry attributed pairs as a set under §7.1(d); re-run steps 8–10<br>*Done when: the findings are folded in KCB 0.5.10 / KMI 0.3.9 and the re-run promotability.md names is walked by a fresh reader against that text and recorded.* · rounds 7 → 7 → 9 → 8 → 9 → 6 → 7 → 7 | review | unblock | Phase F1 |
| 3 | `kcs-fold-r` | Fix the structure_matches comparison basis (delta R); re-validate<br>*Done when: written, and walked by a fresh reader as two independent runners with the same report from both.* · rounds 7 → 7 → 9 → 9 | done | unblock | Phase 1 KCS |
| 3 | `kcs-disagreement-leg` | A scenario leg where the record and the observation disagree (§5.1/§9)<br>*Done when: written, and walked by a fresh reader as two independent runners with the same report from both.* · rounds 6 → 7 → 7 → 8 → 9 → 7 → 8 → 7 | review | feature | KCS 0.4.0 pressure test |
| 3 | `kft-ft-w-x-y` | Fold FT-W, FT-X and FT-Y; re-run gates (i)/(ii)<br>*Done when: the findings are folded in KFT 0.9.0 with schema and registry twins, and the three counts are walked by a fresh reader against it and recorded.* · rounds 6 → 6 → 8 → 9 → 8 → 9 → 7 → 6 → 7 | review | unblock | Phase 1 KFT |
| 3 | `kft-au-1-6` | Fold AU-1…AU-6 (audio pairing, ports, pricing, export row)<br>*Done when: the findings are folded in KFT 0.9.0 with schema and registry twins, and the three counts are walked by a fresh reader against it and recorded.* · rounds 7 → 7 → 9 → 9 | done | unblock | Phase 1 KFT (iii) |
| 3 | `kgp-extend-worlds` | worlds-to-fabric: literal-typed claim, untyped refusal, reproduction, multi-class legs<br>*koine's half is written and walked. What remains is agora's encoding, which nobody has taken.* | blocked | unblock | Phase 1 KGP 0.7.0 |
| 3 | `aud-4-lugh` | lugh adopts the audio rows | parked | unblock | Phase F3 |
| 3 | `upstream-sweep` | Quarterly upstream-standards sweep was due 2026-11-13; RFC 8785 and 3986 errata unread (errata.rfc-editor.org not allowed)<br>*F-3 (C2PA 2.3) and F-4 (SPDX 3.29.0) need hosts this session cannot reach.* | blocked | fix | found by koine-main |
| 3 | `kcb-stream-world` | What a world-scoped stream may send, and its basis chain (KCB §4.7, §4.2c)<br>*Done when: P1-P3 are folded in KCB 0.5.10 and counts (ii) and (iv) close on two walks in a row by a fresh reader.* · rounds 6 → 6 → 6 → 8 → 9 → 9 | done | fix | found by koine-main |
| 4 | `gov-1-3` | Grant withdrawal/expiry, gate audit records, a replay guarantee (GOV-1…3)<br>*Five rounds: 6, 8, 9, 8, 9. The last is clean, but no two in a row were. Text is folded in KCB §5 and KCS §4, §9(j).* · rounds 6 → 8 → 9 → 8 → 9 → 9 | done | feature | governance-taxonomy-map |
| 4 | `governance-contract` | Voting and escalation behaviour gets a contract (cuneiform has none to implement)<br>*Ruled 2026-12-25: no contract. ADR-0011's non-goal stands and none of its triggers has fired.* | done | feature | rosetta COMPETITORS (koine) |
| 4 | `lifecycle-relations` | A scenario exercising retracts / supersedes / retrains<br>*Done when: a written leg uses retracts, supersedes and retrains, the clauses it needs exist, and a fresh reader walks it clean on two rounds.* · rounds 6 → 8 → 9 → 9 | done | feature | ROADMAP wishlist |
| 4 | `perceptual-match` | Choose a pHash backend and record provenance (KMI §9.4)<br>*Done when: a match records what made its score (KMI §3), §9.4 is closed, and a fresh reader finds nothing on two rounds. koine names no algorithm.* · rounds 7 → 9 → 9 | done | feature | ROADMAP wishlist |
| 4 | `open-questions` | KCS §7.1/§7.3, KFT §11 and the remaining KMI §9 questions<br>*Five rounds: 4, 7, 7, 8, 9 (lowest of the three specs). The last is clean, no two in a row were. Every question is closed in a clause or with a reason.* · rounds 4 → 7 → 7 → 8 → 9 → 9 | done | feature | Phase F6 |
| 4 | `kcb-0-6-0` | KCB 0.6.0: remove the legacy extension-URI root<br>*§2.3's window is the 0.5.0 cycle, and the one known implementation still pins KCB 0.4.9 and accepts the legacy root. Unblock when it has moved to 0.5.x.* | blocked | replace | KCB §2.3 |
| 4 | `kmi-0-4-0` | KMI 0.4.0: remove the deprecated edl+json<br>*Done when: the type is removed as §4.4 declared, every mention agrees, and a fresh critic finds nothing on two rounds.* · rounds 8 → 9 → 9 | done | replace | KMI §4.4 |
| 4 | `registry-growth` | Grow cine:/media:/soc: by PR as producers ask | in-progress | feature | ROADMAP Ongoing |
| 4 | `prune-proposal-branches` | Delete the five spent proposal/koine-* branches<br>*Operator said yes 2026-12-25. This session's GitHub access refuses the delete (403), so the operator deletes them. All five are fully merged into main, with no open PR. Tips: 01 bf1f054, 02 ab47e51, 03 26dc7cd, 07 0ca84fb, 08 5909ce9.* | blocked | fix | git branch -r |
| 4 | `pack-signature-value` | A pack, job or invocation 'signed' with {key_id, alg} has no place for the signature itself | todo | fix | found by koine-main (KCB §5) |
| 4 | `w3id-term-targets` | w3id sends ns/, relation/ and schemas/ IRIs to the repository root, not to the term; a second PR there could | todo | feature | found by koine-main |
| 5 | `spec-browser` | Generated static spec site: specs, promotability dashboard, registry and scenario explorer<br>*Generated from the Markdown/TSV/JSON in CI; no runtime code in the repo. Links out to agora Studio's SpecViewer rather than duplicating it.* · rounds 6 → 7 → 7 → 8 → 9 (target 9) | review | feature | owner request 2026-12-23 |
| 5 | `spec-browser-wow` | Spec site UI gauntlet until the judge is wowed · rounds 7 → 8 → 8 → 8 → 8 (target 9) | review | feature | owner request 2026-12-23 |

</details>

*Loops: update `.github/roadmap/roadmap.json` with `node scripts/roadmap-tracker.mjs set|round|loop …`, re-render, and commit the state, the SVGs and this README together. `--check` fails when this section is stale.*
<!-- roadmap:end -->


Koine is a set of **open specifications** — protocols, not programs. If you are building AI
systems that need to exchange data with each other (who an entity is, what is known about it,
the media that depicts it, the capabilities each system offers), Koine defines a common format
for all of it, so any two systems can interoperate without building a one-off bridge between
them. There is **no code here** — only the contracts that each system implements in its own
codebase.

## The problem it solves

Connect *N* systems pairwise and you write *N²* bespoke integrations — every new system has to
learn every other system's private format. Koine replaces that web of point-to-point bridges
with a single shared format that everyone reads from and writes to. A new participant learns
*one* set of contracts, not one per peer.

The concrete case Koine was built for is not one team's convenience. Its first implementers are
products of **two separate companies** — **Ontolo Labs** (multimedia analysis, insight, and
manipulation; video-capable small models) and **Overpowered Inc.** (trend-aware game IP,
agentically produced and tested, with lore held by a neuro-symbolic authoring runtime) — plus
independent tooling and personal projects. Those participants deliberately do **not** share a
codebase, a license posture, or a data-containment policy, and their products must still
interoperate: game QA sends media to a multimedia analyzer; a world authority ships training data
to a fine-tuning provider. Each of those edges crosses a company boundary, though today one operator does
the work on both sides of it. That is why Koine is a
contract rather than a library, why it is owned by neither side, and why every clause is written
against a *role* instead of a system.

## How it works: a shared format, not a hub

Koine is deliberately a **specification only**. It defines a shared namespace and shared data
shapes; the intelligence — and all the traffic — stays in the participating systems, which talk
to each other **directly**. Nothing is routed through a central server (there isn't one). The
guiding rule is *dumb pipes, smart endpoints*: keep the shared layer thin, keep the cleverness
at the edges.

## Core concepts

**Roles, not products.** Koine never names specific systems. Instead, a participant claims one
or more *roles*, and is bound only by the rules for the roles it claims. One real deployment is
usually several of these at once.

| Role | What it does |
|---|---|
| **Producer** | Publishes data into the shared format — claims, assets, worlds. |
| **Consumer** | Reads that data, taking in only what it's permitted to. |
| **Authority** | Holds the canonical record for some domain and answers questions about it. |
| **Host** | Runs the shared infrastructure — the discovery registry, access grants. |
| **Provider** | Offers a capability others can discover and call. |

## The protocols

Koine is six specifications, grouped by what they carry. Each is versioned independently and
ratified only after passing a concrete pressure test.

| Specification | In plain terms | Version | Status |
|---|---|---|---|
| [Identity & Namespace](specs/identity.md) (KINP) | How every entity gets a stable, shared name — the keystone the rest build on | 0.6.0 | 🟡 candidate |
| [Grounding-Pack](specs/grounding-pack.md) (KGP) | How knowledge (facts, relationships, graphs) is exchanged | 0.8.2 | 🚧 candidate |
| [Media-Interchange](specs/media-interchange.md) (KMI) | How media (assets, edit lists, metadata) is exchanged | 0.4.2 | 🚧 candidate |
| [Capability-Bus](specs/capability-bus.md) (KCB) | How a system advertises a capability and another discovers and calls it | 0.5.12 | 🚧 candidate |
| [Conformance-Scenario](specs/conformance-scenario.md) (KCS) | A declarative scenario — data, not code — that drives several **real** participants over their actual connections at once, and checks properties spanning all four planes, each tied to the clause it tests — with §5.1 fixing which evidence decides one — plus the optional exchange record an observer may rely on | 0.6.1 | 🚧 candidate |
| [Fine-Tuning](specs/fine-tuning.md) (KFT) | How model fine-tuning is described across the above | 0.9.2 | 🚧 candidate |

Each spec's header is the authority for its current version and status. The path from
🚧 candidate back to ✅ ratified — which re-validations are outstanding and why — is tracked in
[`ROADMAP.md`](ROADMAP.md). For the shape-level map of the whole fabric these specs describe
(the topology principles, the protocol planes, and the informative pointer to known
implementations), see [`ECOSYSTEM.md`](ECOSYSTEM.md).

## Using Koine: how to conform

You adopt Koine in your *own* repository — there is nothing to install from here.

1. **Implement the specs for the roles you claim.** Honor the rules for those roles; ignore the rest.
2. **Validate against the schemas.** [`schemas/`](schemas/) is the machine-readable twin of the prose specs (JSON Schema) — check your data against it.
3. **Use the shared vocabularies.** Relation names, entity kinds, and media kinds come from [`registry/`](registry/). Extend it by adding a namespaced file, never by forking.
4. **Vendor with a drift gate.** If you copy a file from here, add a test that fails when your copy diverges — and propose changes as edits *here*, not in your copy.
5. **Publish your own self-description.** Your namespace, capability manifest, egress policy, and vocabulary mappings live in *your* repo and are served from *your* endpoints — there is no central config store. The [self-describing participant guide](docs/explanation/self-describing-participant.md) is the checklist.

### Joining as a fabric producer

If you already have an application with its own store, you do **not** build a bridge for each system
you want to reach. You write one **thin adapter** that translates your records into the shapes this
repo already specifies — knowledge as [KGP](specs/grounding-pack.md) claims over the shared
[relations](registry/), media as [KMI](specs/media-interchange.md) asset references and lineage,
training data as a [KFT](specs/fine-tuning.md) dataset *by reference*, and your capability manifest
on your [KCB](specs/capability-bus.md) AgentCard. Everything generic downstream of that — admission,
license and egress filtering, entity merge, the RDF/PROV/JSON-LD projections — is built once in the
runtime, not once per application. Grounding a record to a canonical entity is a `same_as` link, not
a new relation. [ADR-0008](decisions/ADR-0008-fabric-producer-adapter.md) records the pattern and
why per-application bridge and projection code is superseded by it.

## Learn by example

The best way to understand the protocols is to watch one work end to end:

- **[Capability-Bus walkthrough](docs/guides/walkthrough-capability-bus.md)** — a provider advertises a
  capability, a consumer discovers it, and the two connect directly, with real message payloads.
- **[Self-describing participant guide](docs/explanation/self-describing-participant.md)** — the adopter
  checklist for the four things you publish about yourself (namespace, capability manifest, egress
  policy, vocabulary mappings), where each lives, and which spec fixes its shape. See
  [ADR-0007](decisions/ADR-0007-self-describing-participant.md) for why none of it is centralized.
- **[Pressure-test scenarios](scenarios/)** — the full end-to-end stories each spec must pass
  before it's ratified, including the four-participant media-transform scenario.

## How Koine relates to A2A, MCP, and existing standards

Koine is a **specification, not a runtime** ([agora](https://github.com/danieldekerlegand/agora)
is the runtime that implements it), and it layers *above* A2A and MCP rather than competing with
them — reusing them, and mature domain standards, for what they already do well, and adding only
the identity/knowledge/media/capability *meaning* those layers leave undefined. That a layer
*above* these protocols is a real architectural position is corroborated independently — Kang &
Diponegoro, *Governance Gaps in Agent Interoperability Protocols*,
[arXiv:2606.31498](https://arxiv.org/abs/2606.31498) (30 June 2026), conclude that what is missing
above MCP/A2A "constitutes a missing architectural layer … not a missing feature within them" — but
on a **governance** axis (membership, deliberation, voting, dissent, escalation, audit) that does not
overlap Koine's, so it validates the *shape* of the claim and nothing about the clauses. The
citation and its limits are in [KCB §1.2](specs/capability-bus.md); the full
positioning — the gaps it fills and exactly what it builds on — is in
**[`docs/reference/positioning.md`](docs/reference/positioning.md)**.

If you are meeting Koine from that paper, or from anywhere else outside this repository, start
instead with **[the layer claim](docs/reference/layer-claim.md)**: one short document stating what
Koine specifies, precisely what it deliberately does **not** (including the six governance
dimensions it leaves alone), and where it honestly stands — pre-adoption, with no implementer
outside this tree yet.

## Repository layout

| Path | Contents |
|---|---|
| [`specs/`](specs/) | The six protocol specifications — the authoritative contracts. |
| [`registry/`](registry/) | Shared vocabularies: relations, entity kinds, media kinds, enums. |
| [`schemas/`](schemas/) | Machine-readable twin of the specs (JSON Schema). |
| [`policy/`](policy/) | License-class and trust-tier policy — the two closed JSON vocabularies behind every record's `license` and `tier` fields, which consumers load to decide what a record is allowed to do. |
| [`scenarios/`](scenarios/) | End-to-end pressure tests that gate ratification. |
| [`decisions/`](decisions/) | Architecture Decision Records — the "why" behind the design. |
| [`docs/`](docs/) | Everything written *about* the contracts rather than published as one: the walkthrough, the adopter checklist, the positioning and layer-claim pages, the upstream pin table, and the records of each audit, gate verification and fold. [`docs/README.md`](docs/README.md) is the map — it lists every one and says why the directories above are not filed under it. |
| [`site/`](site/) | A generator for a reading site made from the files above. Nothing depends on it. |
| [`scripts/`](scripts/) | The guards, and the only place a check is defined: doc-integrity and the doc-link ratchet, the schema and registry checks, the tasklist-category check. Each is a script a person runs by hand with the same command CI runs. |
| `tasks/` | The repo's own work queue — machine-readable tasklists that drive spec/scenario work; process metadata, not part of the contracts. |
| [`ROADMAP.md`](ROADMAP.md) | Where each spec stands and the path from candidate to ratified. |
| [`ECOSYSTEM.md`](ECOSYSTEM.md) | The living, shape-level topology of the fabric (informative). |

> **Corrected 2026-09-03.** This table omitted [`scripts/`](scripts/) entirely — the one top-level
> directory holding executable content, and the one a contributor is told to run before every
> commit. A layout table that skips a directory is worse than a short one: it reads as complete.
> The `docs/` row was corrected in the same pass: it named three documents against a directory that
> has long since grown past them, and it now points at [`docs/README.md`](docs/README.md), which is
> the one place that enumerates them — deliberately, so this table does not become a second list to
> keep in step. Record:
> [`docs/reference/doc-drift-corrections.md`](docs/reference/doc-drift-corrections.md).

## Scope: shape, not instance

Koine holds the **shape** of a contract and nothing else. *"A graph export has nodes and edges"*
is shape, and it lives here. *"This system's data maps onto that system's namespace"* is a
specific deployment's detail — it lives in that operator's own repo, never here. A new
participant needs only what's in this repository.

## License

Apache-2.0 — see [`LICENSE`](LICENSE).
