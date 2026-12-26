# CLAUDE.md — working in Koine

Koine is the **meta-repo** for an agnostic **neuro-symbolic interchange fabric** — the shared
contracts by which any conformant producer, consumer, authority, host, or provider exchanges
identity, knowledge, media, and capability. See `README.md` for the fabric thesis and the role
vocabulary.

## What belongs here
- Abstract interconnection models, shared contracts, and protocol specs that are **role-scoped**
  (producer / consumer / authority / host / provider) and useful to **any** conformant
  participant: identity, knowledge/media interchange, capability bus, conformance, fine-tuning.

## What does NOT belong here
- Application/runtime code. Koine is contracts only ("dumb pipes, smart endpoints"). Each
  participant implements Koine specs in its own repo.
- `site/` is the one generator here, by the owner's ruling (`docs/reference/owner-rulings.md`): it builds a reading site from the specs alone, nothing depends
  on it, and where they differ the repository is right. `cd site && npm ci && npm run build && npm run check`.
- Anything specific to one participant or one deployment — that lives in that participant's repo.
- **Instance data, as opposed to contract shape.** A schema's keys/patterns/enums are shape and
  belong here; a topology, a bridge/predicate mapping, a deployment's node/edge ontology, an
  implementation-record ADR, or a cross-repo adoption program is instance data and does not.
  Those live in the operator's **private integration repo** (out of scope for these contracts).
  Koine must not grow a dependency on it — no spec, schema, registry, or policy file may link there.

## Conventions
- Each spec in `specs/` carries a version + status header and **that header is the only
  authority** on its version/status. Three tables mirror it for scanning — `README.md`,
  `specs/README.md`, and `ECOSYSTEM.md` §2 — plus the prose under *Current state* below. Change a
  header and you must update all four; on disagreement the header wins and the mirror is the bug.
- Run `node scripts/check-doc-integrity.mjs` after touching any doc: it resolves every relative
  Markdown link (file + `#anchor`) and diffs all three status tables against the spec headers.
  Both failures are otherwise silent. It checks **three of the four mirrors** — the *Current
  state* prose below is **not** checked, so a stale version there passes CI; update that line by
  hand and read it back. `node scripts/check-tasklist-categories.mjs` guards `tasks/chief/`.
  The **fifth** guard is `node scripts/check-doc-links.mjs --ratchet --base main`, and it is the one
  this file used to leave unnamed: it is a **ratchet**, not a wall — it blocks a link regression
  against the base and tolerates pre-existing rot — and it reaches what doc-integrity does not,
  namely bare `docs/…` paths written in non-Markdown files. The count is currently 0 either side,
  so a ratchet and a wall behave identically today; that is a fact about the tree, not about the
  guard. (Added 2026-09-03 — `scripts/` held five guards and this list named four.)
- **A status change reaches further than the four mirrors.** The guard passes on a table row that
  merely contains the version and the status *word*; it says nothing about the prose all over the
  repo that **counts** statuses ("six of six remain candidate", "0 of 6 specs ratified", "four sit
  there now") or **ranks** what is closest to promotion. Before flipping a spec's status, grep for
  `candidate` and `ratified` across `*.md` and read every hit that carries a count, a ranking or an
  owner — `ROADMAP.md`'s status line, `docs/reference/promotability.md`, `specs/README.md` § *The
  ratification gate*, and `scenarios/README.md` are the dense ones. And when a change is meant to
  move no clause, **prove it**: slice the old and new file on section headers
  (`git show HEAD:specs/<x>.md`) and compare, rather than eyeballing `git diff --stat`.
- The other two machine-readable surfaces have guards of their own, and both are things a
  downstream repo vendors by drift-gated copy: `node scripts/check-schemas.mjs` checks every
  `schemas/*.schema.json` for the draft-2020-12 dialect, keywords that are actually keywords
  (a misspelled one is silently ignored, so the constraint it means is absent) and `$ref`s
  that resolve; `node scripts/check-fixtures.mjs`, run by the same gate, holds koine's own fixtures to koine's
  own schemas and re-derives the golden pack; `node scripts/check-registry.mjs` checks `registry/`'s column shape, that no
  id is declared twice across the core file and every domain file, and that each cross-file
  pointer resolves. Every guard runs at merge — `.chief/verify.sh` selects them from the
  changed paths, and `.chief/verify-test.sh` asserts that mapping.
- **Every normative reference to an external standard names a version or dated revision** — a bare
  reference is a defect. `docs/reference/upstream-standards.md` is the **table of record** for those pins (the
  reverse of the version/status mirrors above: an upstream version is a shared fact, so it lives in
  one place and the specs cite it). A spec may restate a pin for standalone readability but must
  cite that file, and on disagreement the file wins. Moving a pin is a spec change; a difference
  found on the drift check opens a **finding**, never a silent prose update. Rule stated for authors
  in `specs/README.md` § *External standards — the pin rule*.
- Specs are validated by concrete pressure-test scenarios in `scenarios/` before ratification
  (status: `draft` → `candidate` → `ratified`). Prefer finding breaks over asserting correctness.
- **Adding a file to `scenarios/` is a cross-repo obligation with no local red light.** The
  downstream KCS encoding set is held to **set-equality** with `scenarios/*.md` by a test in the
  implementing repo; no guard in koine checks it, so a new scenario silently breaks that test and
  silently costs its spec the [ratification gate](specs/README.md#the-ratification-gate) (a folded
  clause with no encoding citing it is not promotable). Say so in the scenario's row and in
  `ROADMAP.md` when you add one — do not leave it to be found downstream.
- Identifiers, envelopes, and resolution semantics are defined once in `specs/identity.md`
  (KINP) and referenced — never redefined — by other specs.
- Write clauses against **roles**, never against a named product. Product names may appear only
  as clearly-marked illustrative examples or in informative "known implementations" pointers.

## Current state
- `specs/identity.md` — KINP 0.6.0, **candidate** (0.5.1, 2026-12-24: §6 says a claim's identity
  is the bare hash and the namespace attributes it. **0.6.0**, the same day, is the identifier-grammar fold,
  IMP-6/17/18 and INT-4: §3.5 has the grammar, a parse rule read from the right, one percent-encoding with
  **lowercase** hex, and a reversible IRI form with `#` as `;`; §4.4 fixes an external id as
  `wikidata:ent:q517`; §7.1 makes `embedding_model` a CURIE; §7.2 takes KMI's conditional `source_world`.
  An id with uppercase hex or a literal uppercase letter was never admitted and is refused). ADR-0012 makes the canonical
  identity-authority role federable: a single designated holder remains conformant, while
  multiple independently operated holders reconcile through KINP's existing namespace,
  provenance, and §4 safeguards; local offline-first minting remains unchanged. Candidate pending
  `chief/53-multi-authority-scenario`, which has **run and was not clean** — deltas MA-1…MA-11.
  0.4.0 is **the federation fold**, KINP's five: **§4.1** a `same_as` closure spanning two
  authorities MUST be cut at the boundary or have each imported link re-evaluated against the
  consumer's own threshold, and a multi-authority path carries its **weakest issuer and lowest
  confidence** into the view — the operand is §4.2's existing `src`, so no envelope field is added
  (MA-1); **§4.5** a **fourth, fail-closed branch** — *operand unresolvable* → `based_on` or nothing
  and queue, **never `same_as`** — distinct from the third branch, which is about confidence (MA-2);
  **§6** claim-id convergence is **domain-scoped**, the re-expression target is the participant's
  **own** authority's canonical entity, and the cross-domain instrument is the §4 equivalence view,
  not a shared hash — **no existing claim id moves** (MA-3); **§4.2** one **new core relation**
  `world_aligns_with` over two world ids (never `same_as` widened in place — a signature is
  immutable), with §4.3's firewall preserved, plus **§5**'s statement that each authority's
  `…:world:consensus-reality` is its own and cross-domain sameness is asserted, never assumed
  (MA-4); **§3.4** the prefix registry is the one deliberately **non-federated commons**, with
  prefix-disjointness and collision-is-a-reportable-defect (MA-7). Minor because four of the five are
  normative surface a reader implements against, though behaviour is additive. Two alternatives are
  **rejected on the record** — a namespace-free canonical world token (it re-hashes every real-world
  claim) and an authority-scoped prefix form (it changes every identifier's shape) — and two
  remainders deferred with triggers (DEFER-A the control-plane route for world metadata, DEFER-B a
  federation-scoped canonical over §4.4's anchor); see
  `docs/reference/federation-fold-dispositions.md`. **Stays candidate**: a fold does not close its
  own gate, so the single count became a re-run of that pass against the folded text — and **that
  re-run has now been walked, by hand, on 2026-09-03, and its prose leg is clean**: Step 1 holds and
  Steps 2/3/4/6 all flip, no MA delta reproduces against 0.4.0 and no new KINP delta was found, with
  one declared residual on the fail-closed side (DEFER-A). Deliberately **not** a replay of
  `kcs:multi-authority`, which returned `green` over the original not-clean pass (DR-8). KINP is
  **still not promoted, and no version moves** — the walk changed no clause (§0–§10 and §11 decisions
  2/3 byte-unchanged, no claim id moves; the edit is §11 decision 1's gate paragraph plus a
  changelog entry). What blocks it now is the fabric-wide **KCS-encoding** condition of
  `specs/README.md` § *The ratification gate*: `kcs:multi-authority` predates the fold and asserts
  none of §4.1's weakest-link rule, §4.2's `world_aligns_with`, §4.5's fourth branch, §6's
  domain-scoping or §3.4's non-federated commons, so it had to be **extended**, not re-run — and **it was, downstream, on 2026-09-12
  (`agora:910`; DR-8 closed; verified here 2026-12-24)**. KINP's prose and its 0.4.0
  clauses are therefore done; what is left is **two downstream assertions** — the encoding was written
  against 0.4.0, so 0.5.0's `activity` kind and 0.6.0's grammar have none — or its owner's ruling that the gate does not
  reach it, and then the promotion decision itself. The walk
  also left one blocker on **KCB** (Step 5 — ADR-0014's decided-but-unwritten clause) and one on
  **KMI** (Step 10 — new delta **MA-12**); it clears at most one of KCB's five counts and one of
  KMI's two, and **promotes neither**.
  Deltas A–E folded; three forks decided
  (single identity **authority role** for real-world entities, hybrid merge policy, `@world(W)`
  argument); `embedding_model` added.
  **0.5.0 (2026-09-12) is the run-activity fold (IMP-7), and the status does not move.** §3.1 fixed
  `<kind>` at a closed six and `<local-id>` at `[a-z0-9][a-z0-9._-]*`, and koine's own examples broke
  both **and did not agree with each other**: §7.1's envelope and §3.4's `analyzer` row spelled a run
  `analyzer:run/1a2b` (no kind segment, solidus outside the charset) while KFT §3/§5.2/§6 spelled it
  `orchestrator:activity:ft-run/9f2a` (kind `activity`, absent from the enum, solidus again), with
  KMI §2's `produced_by` carrying the first form — so a consumer could not pattern-match a run
  activity across participants. Decided: **widen the kind enum, not the charset.** `activity` joins
  the enum and §3.1 states the spelling normatively as `<namespace>:activity:<local-id>`, recognisable
  **by its kind segment alone**; the charset is deliberately left alone because `<local-id>` is the
  canonical IRI's final *path segment*, so admitting `/` would make the expansion non-invertible and
  §3.2's CURIE↔IRI mapping stop being a function — a namespace wanting structure uses a separator
  already admitted (`orchestrator:activity:ft-run.9f2a`), and that structure stays **opaque within the
  namespace**. The rejected route — state the bare `<ns>:run/<runid>` normatively and correct §3.4 —
  is on the record: it makes the kind segment optional for exactly one kind, which is what made the
  two spellings unmatchable. **Minor** because §3.1's enum is surface a reader implements against and
  a new admissible kind widens what a conformant participant must recognise (the reading KFT 0.7.0
  gave two new `modality` tokens), and **additive**: nothing §3.1 admitted at 0.4.0 stops being
  admitted, **no prefix moves** (§3.4's immutability rule binds the prefix), and **no claim id moves**
  — all of `prov` is outside KGP §3.1's hashed set and `src(…)` is an annotation beside
  `confidence(…)`, never a relation argument. The two legacy spellings were never conformant, so
  nothing conformant is invalidated; the transition is stated rather than guessed (a resolver MAY
  accept either on **read** and MUST return the `activity` form as canonical; a minter MUST NOT emit
  either). `src` is **answered, not left standing** — it stays, because removing it would narrow a
  published closed enum while this fold widens one, and because the useful fact is that it is a **name
  collision** with the `src(…)` annotation of §4.2/§7.1 and not evidence of a use; a re-open condition
  is stated. **No new gate**: KINP's single count is unchanged — the KCS-encoding condition (**DR-8**, closed
  2026-09-12) — and
  **§5, §6 and §8–§11 are byte-unchanged**. §4 is deliberately **not** on that list: the
  reconciliation of every worked example to the one spelling lands in the same version, so §4.2's
  `same_as` link, §7.1's assertion envelope, §7.2's asset envelope and §3.4's `analyzer` *Notes*
  cell each carry the corrected *value* while **no clause of any of them moves**. KFT and KMI carry
  their own copies of the two spellings and are corrected in their own patch releases — **KFT
  0.7.1** and **KMI 0.3.6** (2026-09-12), each a value-only change under its own rules, with the
  schema twin and golden fixture moved with KFT and `finetune-job.schema.json`'s `kinpId` **pattern
  deliberately not tightened** to §3.1's charset (a KINP id may be world-scoped, so the third group
  must stay permissive; enforcing the full grammar is a KINP-side artifact, not opened here).
- `specs/grounding-pack.md` — KGP 0.8.2, **candidate** (0.8.2, 2026-12-25: a link between two claims takes the world of argument 2; ratified 2026-08-28 at 0.5.2; demoted again 2026-09-12 by the `arg_types` fold near the end of this bullet; 0.6.1, 0.7.0 — the licence-class fold — and 0.8.0 — the claim-identity fold, with 0.8.1 — close this bullet). Knowledge data plane; normative §3
  normalization (KINP delta B); §9 decisions closed. Per ADR-0006 the bespoke canonical is
  **retained** (TSV canonical, §3 the identity mechanism, §3.3 convergence untouched); §3.4 states
  the requirements RDF-star / PROV / JSON-LD do not meet natively plus the re-open test, and §4.1
  fixes the lossless RDF-star/PROV/JSON-LD **projection** mapping. **Re-validated** against
  `scenarios/e2e-worlds-to-fabric.md` (its *Re-validation — KGP 0.5.0* section): §3.3 claim-id
  convergence is byte-unchanged, the §7 confidence/license/`local-only` filters survive every
  encoding, and all §4 projections round-trip. That pass's two **minor projection findings** are
  **closed in 0.5.1** — KGP-1 by §4's normative *ProbLog — one fact per admitted prov record* rule
  (aggregation is the consumer's policy, never KGP's), KGP-2 by §4.1's normative **annotation
  vocabulary** (a named term per annotation; PROV / OWL-Time / DCMI Terms reused where they exist,
  `kgp:` terms minted where they do not and immutable once ratified). Projection surface only — §3,
  §3.1's hashed set, and §3.3 are untouched, so no claim id changes. 0.5.2 is **rationale and prior art only** — §3.4 gains the two
  engagements ADR-0006 had been missing (nanopublications / **Trusty URIs**, the nearest ancestor:
  a Trusty URI hashes all four graphs and so fingerprints a *publication event*, where §3 hashes
  the **claim alone** so producers converge; and **Frictionless / Data Package**, dismissed because
  it packages files and discharges no clause of §3/§3.3/§7) — with §3, §3.1 and §3.3
  byte-unchanged, so no claim id moves. **Promoted 2026-08-28** on the last gate it had — the
  downstream §4.1 **round-trip fixture** (a validator artifact per ADR-0001, cross-repo), verified
  2026-08-26 as *not delivered* (emitter, no reader, so rule 2 had never run) and delivered since:
  reader, rule 2 re-derived from the recovered graph and rejecting, four packs × three encodings and
  a mutation test per encoding, read at `agora af5b7dd3a1201eff70067f45e7824614a81769ac` by
  **running and perturbing** it (152/0 green; eight hand-made perturbations inside §3.1's hashed set,
  all refused) — never from a `passes` flag, which is the 2026-08-22 error the record exists to not
  repeat. Its other count, the KCS encoding, was met 2026-08-19 (`kcs:worlds-to-fabric`,
  `live-pass`); the two stay **separate evidence for separate things** (**DR-3**: the encoding never
  attempts the round-trip). Ratification does **not** freeze the evidence — the artifact is current
  only while `check-kgp-roundtrip-evidence` is green downstream — and a model-shape change returns
  KGP to candidate the ordinary way. Record:
  `docs/reference/kgp-projection-gate-verification.md`; §4.1 now names **no owner for an open
  remainder**, because it has none. The status change moved **no clause**: §2–§9 outside §4.1's gate
  paragraph are byte-unchanged and no claim id moves. The federation fold (2026-08-26) touches KGP **not at all**: an
  **Editorial** entry records its reading of MA-3/MA-4/MA-5 — the scenario names KGP a *consequence
  surface, not a gated spec* — and all three are answered in KINP §6/§4.2/§5 and KMI §2 by the
  define-once rule. §3.3's convergence is correct and intact (Step 4 records byte-identical canonical
  forms), §7's `world = consensus-reality` filter reads over KINP's new `world_aligns_with` closure
  without §7 moving, and KMI **reuses** §7.1/§7.2's classes on the asset envelope while KGP's own
  enforcement point (pack construction, for records) is unchanged. **No clause, no version, no second
  gate** — deliberately, on the spec closest to promotion.
  **0.6.0 (2026-09-12) is the argument-type fold, and it cost KGP the status.** It folds **INT-3**
  (blocking, and independently reproduced by an outside producer role): §3.2 rule 3 canonicalizes an
  identifier argument and rule 5 a literal one into different bytes, rule 1 rested the scheme on the
  registry, and **nothing fixed the type** — so one observation had three defensible renderings and
  three claim ids. The registry now carries `arg_types` (positional, parallel to `arg_roles`, typed at
  every position of all 29 published relations) and §3.2 **reads it**: rule 1 gains argument *type*
  beside arity and order with the token→rule mapping stated (`id` → rule 3; `string`/`integer`/
  `decimal`/`boolean`/`datetime` → that branch of rule 5) plus a MUST NOT on inferring a type from the
  value's syntax or a grammar's whitespace rule; rules 3 and 5 say which positions they are the rule
  *for*; rule 5's `^^` form is **closed off for a claim argument** (its *"when a bare literal is
  ambiguous"* trigger cannot arise once the registry names the branch — the second split INT-3 found
  between two producers who both read a position as a literal); a new NORMATIVE paragraph fixes **a
  position the registry does not type** as *not canonicalizable* — refuse, **no default and no
  fallback**, and a consumer never re-derives or merges such an id; §3.3 gains the settled worked case
  with all three renderings and their hashes; §9 decision 1 restates the signature to include types.
  **Minor, and the status moves**: normative surface a reader implements against, and it **narrows
  conformance** — a producer conforming to 0.5.2's text could mint a claim id 0.6.0 forbids — so it is
  a model-shape change and the demotion is the ordinary rule. The count of ratified specs is **0 of 6**
  again. What does **not** move was checked: §3.1's hashed set, every rule's byte discipline, §4/§4.1's
  mapping and annotation vocabulary and §5–§8 are byte-unchanged, **no claim id over an `id|id`
  relation moves** (27 of 29 published relations, and every claim in every scenario here), and the
  §4.1 round-trip fixture's evidence is untouched. **The re-ratification count is not the replay the
  0.5.2 entry named**: `kcs:worlds-to-fabric` predates the fold and every claim in
  `scenarios/e2e-worlds-to-fabric.md` stands on an `id|id` position, so it returns `green` asserting
  nothing — **DR-7's shape on a third spec**. It must be **extended**: one claim over a literal-typed
  position (two producers, one observation, one id) and one **refusal** over an untyped position. The
  scenario section is koine's, the encoding downstream under ADR-0001; both **unowned**. Record:
  `scenarios/e2e-worlds-to-fabric.md` § *Re-ratification — what KGP 0.6.0 gates here (2026-09-12)*.
  **0.6.1 (2026-10-31) is terms for a reproduction** — a patch: new §7.1.1 and an optional
  `reproduction` object on `$defs/provenance` (`$defs/reproduction`) carrying the three independent
  statuses behind a scan or photograph of a pre-existing work — `underlyingWork`,
  `reproductionRight` `{jurisdiction, status}`, `holderTerms` `{class, url, retrieved_at, text?}`.
  `license` stays the single admission field; the object is never an admission input, a consumer MAY
  re-check and reject with a report, and KGP does not define the statuses → class mapping. Additive:
  no claim id moves, no `kgp:` term is minted, §7.1's classes and §7.2 are unchanged. The count does
  not grow — §7.1.1's MUST NOT is a **third leg of the same** `kcs:worlds-to-fabric` extension.
  **0.7.0 (2026-10-31) is the licence-class fold** and folds **INT-8**: §7.1 and
  `policy/license-classes.json` (`policyVersion` 0.1.1 → **0.2.0**) disagreed on the class set and
  the default allowlist. The policy file gains **`non-commercial`** (five CC NC ids, outside the
  default) and is now the single definition of classes, mapping and default, winning on
  disagreement; §7.1 restates six classes (`permissive` dropped — `MIT`/`Apache-2.0` were always
  `attribution` — and `personal` named) and the default `public-domain` + `attribution`. A NORMATIVE
  **multi-class rule**: an identifier listed under several classes (the NC-SA ids sit in
  `share-alike` and `non-commercial`) holds all of them, is admitted only if every one is
  allowlisted, and carries every obligation. §4.1 mints `kgp:holdsLicenseClass` (one value per
  class held), superseding the 0.5.2-ratified single-valued `kgp:licenseClass` rather than editing
  it. Minor; status stays candidate; §3, §4, §7.2 untouched and **no claim id moves**. It adds two
  unowned re-ratification legs — a record holding two classes refused under an allowlist missing
  either (DR-7's shape), and the §4.1 round-trip fixture extended to the new term.
  **0.8.0 (2026-12-24) is the claim-identity fold**: IMP-1…5, 8, 9, 15 and INT-1, 2, 5, 6, 7, 9 closed.
  §3.1 fixes `HASH_INPUT` to the byte and makes the **bare** hash the identity (a namespace attributes);
  §3.2 requires the registry's spelling, names code-point collation and takes decimals from **RFC 8785**
  (pinned; NFC still comes first, which JCS does not do); §3.3 has four test vectors. New **§2.2**
  defines the assertion and entity records (`prov` = who asserted, `provenance` = where the material came
  from; one record = one assertion), new **§4.2** the canonical TSV, and **§2.1** a `pack_id` over a head
  plus those four files, with `manifest`, `producer` and `kgp_version` outside it. §7.2 carries egress on
  records only. **No published claim id moves; old pack ids do, none having been reproducible.** The
  pre-0.8.0 record shape and the `cs:` entity id are accepted until **KGP 0.9.0**. Walked and put to a
  clean-room implementer the same day. Status stays candidate: the scenario half of the count is
  written, the encoding (now five legs) is downstream and unowned, and the walk found §4.1's projection
  lossy where one claim has two records. **0.8.1**, the same day, folds that: one node per record
  (`kgp:record`, `kgp:recordId`, `kgp:method`), a relation IRI under `https://w3id.org/koine/relation/`, and
  the `kgp:` root and every schema `$id` moved from `koine.ecosystem` to `w3id.org/koine` (IMP-13; both
  `kgp:` roots are read until 0.9.0). §5: a pack of this version has no place for a
  rule, so its `dialect` is `grounding-only`, whatever its relations' registry `tier` (INT-10). §3.1 fixes an
  equivalence link's `world`, and KINP §3.5 pins the Unicode version NFC is taken over (15.1.0). **§6.1**, 2026-12-25,
  fixes what a withdrawal (`retracts`, `supersedes`) does; it was walked by hand in the *Lifecycle* legs of two scenarios.
- `specs/capability-bus.md` — KCB 0.5.12, **candidate** (**0.5.12**, 2026-12-26: a grant names its holder where `egress: local-only` is used, and whose material §4.8d protects is defined. **0.5.11**, 2026-12-25: §4.8 lets calls share a `budget`, report `spent` and pin
  `egress: local-only`; a card lists its `operands`; §5 takes A2A's card signature. An eighth count, walked in
  `scenarios/kcb-cross-owner-posture.md` Steps 9–12, where §4.6's walk also lives. **0.5.10**, 2026-12-25, folds the fifteen findings
  the paragraphs below still call open: MA-14…MA-18, MT-2, MT-3, BP-9, BP-10, AP-10, V-12…V-16. New §3.2 is the
  `find` query and answer, new §4.7 the one place that says where every operand, answer, refusal and frame
  travels. Walked by hand the same day: none of the fifteen reproduces;
  all seven counts close, (v) as text only (W3 stands), (ii) and (iv) on the last walk alone. The
  encodings predate it. §5 lets a grant expire, GOV-1). Control plane over MCP/A2A; cross-plane
  ports (§2.1), `fetch` verb + grant, `world_pattern` on media ports, capability `cost` + grant
  spend ceilings, dangling-ref tolerance. §2 manifest redefined as a named A2A **AgentCard
  extension** (`capabilities.extensions[]`) — collapses the two well-known files into one served
  card. 0.4.0 folds ADR-0009 into a normative **§7** (the old open question 2): a capability is
  `(name, semver version)`, every port carries a content-addressed `schema_id` with a fixed
  canonicalization (§7.1), the subscriber-compatibility table + ignore-unknown-fields +
  digest-without-a-bump-is-a-defect are normative (§7.2), the deprecation policy is stated once for
  every retiring surface (§7.3 — hence §2.2's standalone manifest is removed at **KCB 0.5.0**), an
  archival pin ≠ a live binding (§7.4), grants bind to `(capability, major)` and a `cost` change
  fails closed (§5). Additive; old open questions renumbered to §8. Two re-ratification gates now:
  re-validation vs `scenarios/e2e-media-transform.md` **and** a *clean* §7.5 mutate-live-schema
  break-test. That break-test has **landed and been run** —
  `scenarios/e2e-live-schema-mutation.md` — and is **not clean**: §7's model held under attack, its
  perimeter did not, giving deltas **V-1…V-8** (blocking V-2 digest blind on knowledge ports, V-4 no
  address for a second major, V-5 no version operand at invoke time, V-7 no signal reaches a live
  `subscribe`). All folds are additive → KCB **0.5.0**, the same minor that removes §2.2's standalone
  manifest. The scenario's *Re-ratification — what this pass gates* section is the note of record.
  0.4.1 (patch) moves the §2 extension URI's namespace **root** to a w3id.org permanent identifier
  (`https://w3id.org/koine/kcb/manifest/0.3`) — the old private hostname was verified unregistered
  and therefore squattable — and adds **§2.3**, the dual-accept window: until **KCB 0.6.0** a
  consumer MUST accept both roots, a producer MUST emit the w3id form. Path/version segment,
  payload shape and every other clause unchanged; both re-ratification gates restated, neither
  moved. Provenance in ADR-0007's amendment log; implementations pinning the old literal migrate
  downstream (ADR-0001). 0.4.2 (patch) corrects two **upstream** references that had drifted and pins
  both in a new **§1.1**: the §2 example AgentCard now shows the **A2A v1.0** shape
  (`supported_interfaces[]` of `AgentInterface{url, protocol_binding}`, replacing v0.x's top-level
  `"url"`) along with the prose and §2.2 row that read the endpoint off it, and §4's MCP methods are
  `tools/list` / `tools/call`. The **KCB manifest shape is byte-unchanged** — extension entry, `uri`
  and every `params` field — so only the host card and the method names move; both gates restated,
  neither moved. 0.4.3 (patch) adds the **MCP** row to §1.1 — **revision 2026-07-28**, a *breaking*
  change with a **stateless core** (no `initialize` handshake, no session id, per-request `_meta`)
  plus a mandatory `server/discover` — and a new **§4.1** auditing which wire each verb assumes.
  Result: **no KCB clause requires the handshake or a session id** (`params.mcp` is an address; the
  §3 crawl and §4 `describe`/`invoke` are request/response; `fetch` is not an MCP call); the one
  session-shaped clause is §4 **`subscribe`**, whose stream rides **A2A streaming** under the pinned
  revision, with "MCP notifications" named as the *pre-2026-07-28* wire — free, because KGP §6 deltas
  are ordering-independent and content-addressed. No field added or removed, no participant required
  to declare its revision; patch, and 0.5.0 is anyway spoken for by §2.2's removal. `KCS 0.2.0` stayed
  **ratified** through that patch-only change and gained only an INFORMATIVE §4 note that a run must record which MCP revision each
  participant speaks. Both gates restated, neither moved. 0.4.4 (patch) adds an INFORMATIVE **§1.2**
  recording the layer claim — *a convention over MCP/A2A, not a new runtime* — and its first external
  corroboration: **Kang & Diponegoro, arXiv:2606.31498, 30 June 2026**, whose gap analysis of five
  protocols against six **governance** dimensions (membership, deliberation, voting, dissent
  preservation, human escalation, audit/replay) concludes that governance is *"a missing architectural
  layer above current interoperability standards, not a missing feature within them."* §1.2 states the
  **non-overlap in both directions** — the paper's axis is collective decision-making, koine's is
  license/egress/tier/budget/grant, so it is validation and **prior art over nothing**, and equally
  koine is **not** an answer to it (no KCB clause implements deliberation, voting or dissent). Cited by
  **arXiv id + date**, deliberately **not** a row in `docs/reference/upstream-standards.md`: a taxonomy
  is not a specification, no clause delegates to it, and a prior-art citation is not a pin. No field,
  no clause, no manifest byte moves; both gates restated, neither moved. 0.4.5 (patch) points §1.2's
  closing bullet — *no KCB clause implements deliberation, voting or dissent preservation* — at
  **ADR-0011**, which decides all three as fabric **non-goals**: 0.4.4 left that as a bare fact, and
  "koine does not do X" reads as an omission until something says it is a choice. The ADR carries the
  evidence (every gate the specs define is **unilateral** and refusal is always available; a sweep
  dated 2026-08-18 found no standards-body specification of the three to profile), the **re-open
  trigger**, and the carve-out that G1/G5/G6 stay *Partial* with findings GOV-1…GOV-3 open. A
  cross-reference in an informative section: no field, no clause, no manifest byte moves; both gates
  restated, neither moved. 0.4.6 (patch) resolves **§8 open question 1** — registry federation — into
  a normative **§3.1** applying **ADR-0012**: one registry per authority domain stays conformant
  unchanged, and where a deployment needs more than one they **peer**. Peering forwards a *query* and
  merges entries, so what comes back is still an **address** and ADR-0001's route-by-lookup-not-proxy
  rule is preserved (a registry never carries `invoke`/`subscribe`/`fetch` for a peer); every peered
  entry is attributable to the peer that served it by KINP id + resolvable address; §3's
  version/deprecation ranking applies to the merged set and two authorities naming the same capability
  are **both** returned, never silently reconciled; an unreachable peer narrows discovery but
  invalidates no manifest, grant, pin, or live subscription. Patch, not minor: additive (no manifest
  field, no verb changes) and **0.5.0 is already spent** on §2.2's removal. New normative text, so it
  adds a **third** candidate count — the cross-authority break test
  `chief/53-multi-authority-scenario`, the same one KINP §11 decision 1 names — gating §3.1 alone;
  the two existing gates are restated, neither moved. 0.4.7 (patch) resolves that **last open question** —
  subscription backpressure — into a normative **§4.2**, after the focused pressure leg
  `scenarios/kcb-subscription-firehose.md` returned six deltas **BP-1…BP-6** (blocking BP-5, BP-3).
  BP-5 is why the fold could not wait: §8.1 parked flow control on *"the host's cost advisor"*, but
  §3/ADR-0001 keep the host **off the stream path** and §3.1 federation leaves no host with
  jurisdiction over both ends, so the assignment was **void, not deferred** — nothing downstream
  could ever discharge it. §4.2 puts the mechanism where the topology admits it, **between the two
  peers on the binding's own axis**: an optional port **`volume`** envelope outside the `schema_id`
  digest (as `cost` is) so a firehose is distinguishable from a trickle *before* binding, absent
  reading *unknown* and never *low* (BP-1); optional `subscribe` `max_rate`/`max_in_flight`/`window`/
  `on_overflow` operands under the normative rule that the contract governs **whether an adaptation
  is lossless**, not how fast — coalesce/defer are lossless for KGP payloads by construction, `drop`
  is lossy and must be named, and **a retraction is never shed** (BP-3); an optional
  content-addressed **`resume`** operand (an operand, **not** a sixth verb) a producer MUST answer
  resumed / `gap-unavailable` / `resume-unsupported` and never with silence, plus a
  never-silently-merge-past-an-unseen-`basis` rule, so a gap is **detectable** where content-addressed
  merge left no trace of one (BP-3); a metered subscription — `volume.cost` is the operand §5's
  *"at invoke"* ceiling never had, delivery is the evaluation point, and an exhausted ceiling MUST NOT
  be the **first** signal, which turns a cliff into a brake (BP-2); a `volume.references` operand plus
  the rule that the `fetch` fan-out is the **subscriber's** traffic, bounded by its own declared rate
  and refusable by the CAS holder onto delta L's existing pending-fetch tolerance, holding unchanged
  under KMI §7.1 and §3.1 (BP-4); and **one** in-band control channel in **both** directions — the
  same push channel **V-7** asked for, which V-7's fold MUST ride rather than mint a second. §4.2g
  fixes the boundary: shape, never a QoS contract. BP-6 is evidence for a KCS open question; no KCS
  version moves. Patch, not minor: every field optional on read and write, a subscription declaring
  nothing behaves exactly as at 0.4.6, no verb/plane/port kind added, §7.2's table undisturbed so no
  live subscriber breaks, and **0.5.0 stays spoken for** by §2.2's removal. §8 is resolved **in place**
  (numbering deliberately unshifted, like KFT §11.3 and KMI §9 q3) and **now holds no open questions**.
  New normative text, so a **fourth** candidate count: a re-run of that leg against the folded text,
  gating §4.2 alone; the three existing counts are restated and none moves. 0.4.8 (patch) adds
  normative **§4.3**, the autonomy-posture clause applying **ADR-0013**, after the pressure leg
  `scenarios/kcb-cross-owner-posture.md` returned **AP-1…AP-8** (blocking **AP-5**). The measured
  reason it could not stay downstream: a posture gates **spend and irreversibility**; §5 expresses
  spend exactly and *no field on any capability or port in any of the six specs* said what an
  invocation does that its caller cannot undo — so a cross-owner posture was **inapplicable**, not
  weak (AP-1). §4.3 mints one operand — an optional capability/port **`effect`** class
  (`reversibility` × `visibility`), outside the `schema_id` digest as `cost` and `volume` are, absent
  reading *unknown* and never *harmless*, with `fetch` deliberately getting none because KMI §7.1
  already gates it fail-closed in the right domain — plus a **posture** operand on the existing verbs
  that is a **set of admitted classes**, never a rung name (**koine adopts no rung names and defines
  no total order**; a product ladder is a projection with lossy edges named, ADR-0010's discipline),
  the **monotone-restrictive intersection** rule that answers *which posture wins* with **the
  restriction, always** — no arbitration, no trust, no host on the path (the BP-5 fact) and every gate
  still unilateral, so ADR-0011's **T3 does not fire** — a **floor** no posture may skip (KGP §7, §5,
  KFT §4/§8.1 fire identically at every posture; an unadmitted effect is a refusal, never a silent
  proceed *or substitution*; an undeclared class is not admitted), a **chain rule** (a declared class
  covers the **leg**, not the callee's own code, and a re-dispatch may narrow but never widen the
  posture it was invoked under — modelled on §5's spend ceiling, and the fix for blocking AP-5), KCB's
  **own** minimum refusal shape (AP-6 — KFT §8.1's grades are cited as the profile's richer form, not
  discharged onto), and a plain statement of **what a declaration is worth across a boundary** (AP-7 —
  silence costs the declarant, a misdeclaration breaches a signed and KCS-assertable term, and the
  grant binds where the posture is read). §4.3g is a NORMATIVE conformance requirement: the section
  names **no person and requires no console**, and a refused dispatch is not parked or resumable — a
  widened re-dispatch is a new invocation. Patch, not minor: every field optional on read and write,
  a dispatch declaring no posture behaves exactly as at 0.4.7, no verb/plane/port kind/authority role
  added, §7.2 undisturbed, and **0.5.0 still spoken for** by §2.2's removal. §8 still holds no open
  questions — this fold answers an ADR, not a parked question. New normative text, so a **fifth**
  candidate count: a re-run of that leg, gating §4.3 alone (the four existing counts are restated and
  none moves), with ADR-0013's retained **second-independent-implementation** condition (W3) gating
  §4.3's ratification alongside it. 0.4.9 (patch — 0.5.0
  **stays** spoken for by §2.2's removal, the same minor V-1…V-8 occupy, so this fold takes nothing
  `86` needs) is **the federation fold's control-plane half**, folding the three deltas the
  cross-authority break test left against §3.1: **MA-6** (blocking) — discovery federated and
  authorization did not, so **§5** now requires a grant to name its **issuing host** by KINP id and a
  provider to state which issuers it honours via an optional **`auth.accepted_issuers[]`** in §2, a
  federation being a **stated** set of accepted issuers and an unrecognized issuer **failing closed**,
  while a `budget_units` ceiling crossing a boundary states its unit or the `invoke` is refused for
  want of one; KMI §7.1(b)(e)'s `fetch:asset` leg inherits all of it by citing §5, needing no clause
  of its own. **MA-8** — three of §3.1's six clauses were asserted with no carrier, so **§3**'s `find`
  response gains a shape: per-entry `served_by` (the serving registry's KINP id, the peer's for a
  peered entry) with a resolvable address and `observed_at`, plus a result-level `incomplete[]`
  naming unreachable peers; mechanization of clauses already normative, deliberately **not** a
  ranking or trust weighting, which §3.1(d) refuses. **MA-9** — **§3.1(b)** gains a horizon (query id
  + remaining hop count, drop a query already seen) and **§3.1(d)** gains its **converse**: entries
  resolving to the same provider KINP id, `(name, version)` **and** `schema_id` are **one**
  capability with multiple attributions, never two. Patch: the one manifest field is optional on read
  and write, the response shape is emitted only by a federating deployment, and §7.1's digest and
  §7.2's compatibility table are undisturbed. Bounded on purpose: no token format/issuance/rotation
  or issuer-discovery protocol (§5's own boundary), and §3.1(b) bounds a **query**, not a topology.
  **Stays candidate**; the §3.1 count became a re-run of Steps 5–7 against the folded text, and that
  re-run was **walked by hand on 2026-09-03 and did not close it**: Steps 6/7 flip and MA-6/MA-8/MA-9
  all hold under re-attack, but **Step 5 breaks on ADR-0014's decided-but-unwritten clause** — §7.3's
  deprecated marking has no carrier in §2/§3 and §3.1(d)'s converse merges a stale and a fresh
  attribution into one entry whose marking is undefined, exactly the count ADR-0014 said it would land
  with. Count (iii) now reads *write ADR-0014's four-part clause, then re-run Steps 5–7*; the other
  four counts are restated, none moved, and **KCB is not promoted** — clearing one of five is not a
  promotion. The walk moved **no version and no clause**: a gate paragraph and an Editorial changelog
  entry only. 0.5.0 (**minor** — the one KCB had left, and the same
  one §2.2's removal was declared against) is **the capability-versioning fold**, folding the deltas
  of count (ii), the §7.5 break-test `scenarios/e2e-live-schema-mutation.md` (V-1…V-8, blocking
  V-2/V-4/V-5/V-7). §7's *model* was never in question; its **perimeter** was. Seven fold and one
  closes: **V-2** — **§2.1** gains an optional knowledge-port **`payload_schema_id`** and **§7.1**
  the rule that matters more, that a bare `shape` establishes **routing** identity and *not* payload
  identity, so a consumer MUST read it as §7.1's own *no cross-check available* (a silent break
  becomes a **declared absence**); the **shape registry** alternative is **rejected on the record**,
  because it would mint a commons two authority domains must agree on before exchanging a knowledge
  port, against KINP §3.4's one non-federated commons and ADR-0007. **V-4** — new **§2.4**, an
  optional per-entry transport **`binding`**, so §7.2's mandated dual-serving window is operable on a
  flat, name-keyed MCP tool namespace: **two namespaces, only one governed** — the capability *name*
  stays version-free because the registry matches it (§7.1 untouched), the transport id is local and
  nobody discovers by it, and it is read from the manifest, **never guessed**. **V-5** — new
  **§4.4a–c** with **§5**: an optional `version` operand on `invoke`, the granted major made
  **readable inside the token** (the grant's `invoke:<capability>` *name* unchanged, so §5's
  anti-fragmentation argument stands), and a resolution rule stated exhaustively — operand, else
  grant, else **refuse for want of a version**, never a default, with *highest published* forbidden
  **by name** because it inverts fail-closed into fail-open. Deliberately the shape 0.4.9 gave
  `budget_units` at MA-6: under ADR-0001 there is no hub to arbitrate which major was meant. **V-7** —
  new **§7.3g**, three named frames (`successor_published`, `deprecated` with its removal version,
  `removal`), each emitted **before** the fact it announces, on **§4.2d's existing** control channel,
  which already forbade minting a second; the binding forms it cannot reach (a cached discovery
  binding, a grant, which does not expire) are **stated**, not implied closed (DEFER-D). **V-3** —
  **§7.1 step 5**, a canonicalization **rule id** in the digest prefix, **absent meaning `kcb1`** and
  this version stating `kcb2`, with a port declaring no `payload_schema_id` canonicalizing
  byte-identically under both, so **no published digest moves**; an unknown rule id reads
  *incomparable*, never *mutated*. Not optional given V-2, which grows the very vocabulary V-3 says
  fires it. **V-6** — **§7.3c**'s floor split by axis: a retiring **capability major** waits for the
  successor's next major, while a **koine-spec** axis keeps one full minor, so §2.3's and KMI §4.4's
  removal versions do not move (`deprecated_at` is DEFER-E). **V-1** — **§4.4d**'s optional
  `quoted_cost` and a refusal that names *quote mismatch*; not a price lock. **V-8** — **closed**, not
  folded: KCS §7 open question 1 already cites it by name, and no KCS version moves. Minor rather than
  patch because seven folds are normative surface a reader implements against and §7.2's own table
  gains a reader's obligation. Publishing 0.5.0 also **discharges §2.2's declared removal** of the
  standalone `/.well-known/kcb-manifest.json` (§7.3f) — a deadline arriving, not a fold; §2.3's window
  is untouched and still runs to **0.6.0**. **No schema twin and no registry file moves.** **Stays
  candidate**: count (ii) is now a re-run of Steps 3, 5, 7, 8, 9 and 10 against the folded text — and
  per **DR-7** that re-run needs the KCS encoding **extended** to the scenario's new **F1–F13** set
  first, since the existing one deliberately asserts no unfolded delta — and the other four counts are
  restated, none moved.
  **The other four counts were walked by hand on 2026-09-03 and NONE of them closes** — one verdict per
  count, per scenario, never a replay (three of the four encodings return `green` over open blocking
  deltas: DR-7, DR-8). **Every folded delta holds under re-attack**, which is the headline: F/G/J/K/L
  against the card extension, V-1/V-2/V-4/V-5/V-7 against §2.4/§4.4/§7.1/§7.3g, BP-1…BP-5 against §4.2
  (including blocking BP-5 — §8's parking sentence is struck and no clause assigns the host anything),
  and AP-1…AP-8 against §4.3, **eight of eight**, including blocking AP-5. No fold is reopened and no
  model is in question; **every** new finding is a **carrier** or **perimeter** break. **(i)** →
  **MT-1** (High): §3's path plan names no `(name, version)` per leg and §4.4c(2) resolves a
  version-free `invoke` to the **granted** major, so a caller that planned over the top-ranked successor
  and holds a predecessor grant is served the predecessor **silently** — the symmetric case to the
  *highest published* default §4.4c forbids by name, disagreeing not with the grant but with §3's own
  plan. **(ii)** → **V-9** (High, `payload_schema_id` is not consumer-verifiable — no verb retrieves the
  declaration it digests and §7.1 states a canonicalization for `schema_id` and none for it, so failure
  mode 2 stays open on the branch that *declares* one), **V-11** (Med-High, the §7.1 step 5 rule id is
  `MAY` with a MUST NOT on the branch that does not need it and no MUST on the branch that does, so a
  `kcb2` digest published under the absent prefix restores V-3's non-recoverable verdict) and **V-10**
  (Med, §7.2's `binding` row and §2.4 route a MUST to §4.2d's channel *"(§7.3g)"* and §7.3g names no
  such frame, while the binding form that actually dials has no channel — DEFER-D). **(iv)** →
  **BP-7** (Med-High, §4.2b's *MUST refuse if it cannot honour* is stated at **registration** only and
  no clause says what a producer owes a **live** adjustment, so §4.2c's *silence is not one of them*
  stops one paragraph short of the lever Step 3 needs) and **BP-8** (Med). **(v)** → **AP-9** (Med).
  **BP-8 and AP-9 are one defect twice**: §4.2a and §4.3a each declare a **minor** bump under §7.2 for a
  field §7.2's normative table has **no row for** — the nearest reads *patch* — so the version movement
  both visibility claims rest on is unauthorized by the table that governs bumps. With **V-10** and
  ADR-0014's marking that is **four of six findings on one axis**: an operand deliberately kept
  **outside** the `schema_id` digest, with a declared consequence and nothing carrying it — the axis
  ADR-0014 named in advance. The walk also establishes that **ADR-0014 is a base carrier gap, not a
  federation one**: §7.3a(ii)/§7.3d/§3's ranking bullet read a *deprecated marking* and *removal
  version* that no field in §2 or §3 carries, and that reproduces at count (ii)'s Step 9 with a
  **single** registry and no peering, so the ADR's clause is a precondition of count **(ii)** as well as
  count (iii). One bookkeeping correction: count (ii)'s published step list mis-files **Step 6** exactly
  as *Fold status* found it mis-filing Step 3, so the flip list is Steps **3, 5, 6, 7, 8, 9, 10**. Every
  count **changed shape rather than closing**, every new fold is additive and KCB-only (V-10/BP-8/AP-9
  are literally one edit), and all are **unowned**. **No version moves and no clause moves** for any of
  the four walks — §1–§8 byte-unchanged, no canonicalization changes, no published digest moves; the
  edit is a *Pressure test* paragraph, a changelog entry and four scenario sections. **KCB is not
  promoted and is not promotable**: count (iii) and ADR-0013's **W3** stand regardless, and four clean
  re-runs would not have promoted it either.
  **What remains is written down flat, with an owner or an explicit *unowned*, in
  `docs/reference/promotability.md` § *The nine things that stand between KCB and `ratified`*** —
  **eight** items from 2026-09-12, when count (vi)'s walk added (8) the **MA-17 + MA-18** fold
  (§4.5(a), one edit for two findings), and **nine** since 0.5.9 (2026-10-31) added (9), count
  (vii)'s walk of §4.6. Read the ownership column as of its date: item (6) found an
  owner on 2026-09-11; items (2), (3), (4) **and (5)** have each had a tasklist **run** (0.5.6/0.5.7,
  0.5.3, 0.5.4/0.5.5, 0.5.8) and each is **unowned again**, its fold having landed and its count having
  changed shape rather than closed: (1) was ADR-0014's four-part clause, a
  precondition of counts **(ii) and (iii)**, not one — **written at 0.5.1 on 2026-09-12**, and item
  (1) is now the **MA-14 + MA-15 + MA-16** fold (§3/§3.1(d), one edit for three findings) that count
  (iii)'s re-run returned against it, gating count (iii) alone; (2) is now the **MT-2 + MT-3** fold (§3 and §4.4c, two edits for two findings) that
  count (i)'s re-run returned against **MT-1**, folded at 0.5.6/0.5.7 and not reproducing; (3) **V-9 +
  V-11** (§7.1); (4) is now the **V-16 + AP-10** fold (§7.3g, one edit for two findings) that counts (ii) and (v) returned against **V-10 + BP-8 + AP-9**, folded at 0.5.4/0.5.5 and none of the three reproducing; (5) is now the **BP-9 + BP-10** fold (§4.2b/§4.2d, one edit for two findings) that count (iv)'s re-run returned against **BP-7**, folded at 0.5.8 and not reproducing; (6) **DR-7**, the encoding extension to the F1–F13 set — **DONE 2026-09-12**
  (`agora:910`), **DR-12 and DR-13 being CLOSED** too, though §4.2's and §4.3's encodings predate 0.5.4 and later, so the same objection has restarted there and on §4.4c's `planned_leg`, §4.5 and §4.6 (encoded at
  `agora 378fd3c`, re-verified 2026-09-03 by **running** the gates at `agora c971fc2`: coverage 3
  passed, evidence 13 passed, both entries `green`/`partial-live` and naming §4.2 and §4.3 as what they
  gate); (7) **W3**, external to koine. Items 1–5 are additive and KCB-only; 6 and 7 are not koine work
  at all, which is why a reader watching only this repo will see KCB stop moving before it is
  promotable. Two **downstream** facts stand beside them, re-confirmed at `agora c971fc2` and stated
  here rather than fixed here (`docs/reference/fold-coordination-federation-versioning.md` §5.1):
  **AG-1** — the standalone `/.well-known/kcb-manifest.json` that 0.5.0 removed is still the reference
  registry's **only** crawl path — and **AG-2** — its `Capability` carries no `version` and no port
  carries a `schema_id`, so §7's identity pair is uncarried and the break-test's own premise is not
  representable there. **§7 is unexercised outside this tree.** AG-3 is two-thirds closed and **AG-5 is
  closed** in the way that matters: the downstream register pins KCB at **0.4.9** and *declares* the
  0.5.0 lag with a reason — a pre-1.0 minor is breaking under that build's own compatibility rule, so
  advancing would make every 0.4.x peer unreadable. That is §7.2's new reader obligation met by
  declining to move, not neglect.
  **0.5.1 (2026-09-12, patch) writes ADR-0014's clause — item (1) of the seven, and the only one of
  the seven that was a precondition of *two* counts.** The ADR was Accepted 2026-08-26 and
  decided-but-unwritten ever since; count (iii)'s 2026-09-03 walk returned it as Step 5's blocker, and
  count (ii)'s walk established it reproduces with a **single registry and no peering**. Part 1, the
  **carrier**: a `params.capabilities[]` entry MAY carry **`deprecated`** (boolean; **absent means
  *not deprecated***, safe because a deprecation is a declaration and an undeclared one does not
  exist) and **`removal_version`** (§7.3b's axis; absent on a deprecated entry reads *no planned end*,
  never *imminent*), carried through §3's `find` response as **entry data** in every response and not
  only a federated one — so MA-8's three registry-generated fields are untouched and it is **never a
  second envelope**, and the four clauses of §3/§7.3a/§7.3d that said *"marked, and carrying its
  removal version"* finally name a field. Parts 2–4, the **merge rule**, land on §3.1(d)'s converse,
  which keys on `(provider KINP id, (name, version), schema_id)` — none of which a marking moves: (i)
  a registry **MUST NOT synthesize** a value for a field outside the merge key, and on disagreement
  the merged entry carries **each attribution's own copy** bound to its `served_by`/`observed_at`,
  the per-attribution form *being* the machine-readable mark of disagreement, which is what §3.1(e)
  needs to fire and what keeps §3.1(a) intact; (ii) where the field is a **gate** the **restriction
  wins**, so any attribution marking the capability deprecated makes the merged entry deprecated for
  §7.3d's ranking — ADR-0013's monotone-restrictive discipline **reused**, on the measured asymmetry
  that a false deprecation costs a ranking demotion on an entry that keeps working while a missed one
  is §7.2's **non-recoverable** case — and the same reading governs `effect` and `volume` but
  deliberately **not** `removal_version`, a planning datum, because §7.3e forbids shortening a window
  and taking the earliest of two reads would be a registry doing exactly that; (iii) **no
  reconciliation is licensed** — two **authorities** are still both returned and never silently
  picked between, and (i)/(ii) apply **only within** the converse. **Patch, and the bump is decided
  rather than assumed**: every field optional on read and write, a card carrying neither behaves
  exactly as at 0.5.0 (§7.2's ignore-unknown-fields, both directions), no verb/plane/port
  kind/authority role added, §7.2's table **undisturbed**, a single-registry deployment gains no
  obligation, and **no published `schema_id` moves** — §7.1 step 1's *kept* set is unchanged, both
  keys landing on its drop list as a clarification, so `kcb1`/`kcb2` are unchanged and no next rule id
  is minted. The bump is deliberately **not** declared under §7.2's table: that table governs *a
  published capability*, has **no row** for a manifest field outside the digest, and declaring a spec
  bump under it is the defect **BP-8/AP-9** found in §4.2a/§4.3a — not repeated here and **not fixed
  here** either. **The minor axis is checked, not tripped**: **0.6.0 stays spoken for** by §2.3's
  legacy-extension-URI-root removal (the dual-accept window runs *to* 0.6.0, so publishing one would
  discharge a removal this fold has no mandate to discharge), and KMI's EDL removal rides **KMI
  0.4.0**, a different spec's axis. What the ADR left undecided stays undecided and §3.1(d) says so:
  no wall-clock timestamp (**DEFER-E** unmoved), no cadence or TTL on a discovery binding (**DEFER-D**
  unmoved), no §7.2 bump row for `volume`/`effect` (BP-8/AP-9 **stay open**), no peering topology or
  trust weighting. **Stays candidate and closes nothing**: a fold does not close its own gate, so
  count (iii) became *re-run Steps 5–7 against the folded text* and count (ii) loses one of its
  preconditions without closing; the other four counts are restated, none moves, and **KCB is no more
  promotable than it was** — items (2)–(5) of the seven are still unowned KCB-only folds, (6) is
  downstream and (7) is external.
  **That re-run was walked by hand the same day (2026-09-12) and count (iii) still does NOT close.**
  Steps 5–7 read against 0.5.1's prose, never replayed (`kcs:multi-authority` now predates **two**
  folds — DR-8). **The 2026-09-03 blocker does not reproduce**: the carrier exists on both surfaces
  §7.3d names — **`describe` needed nothing minted**, §4's `describe` returning the card the extension
  rides on — the merged entry's marking is no longer undefined because (ii) answers it, and §3.1(e) is
  no longer structurally unable to fire. **MA-6/MA-8/MA-9 hold under re-attack, Step 6 flips, Step 7
  half-flips**, and **Step 5 does not flip**, on two defects inside the new clause plus one of scope:
  **MA-14** (High) — (i) is a **cardinality switch** a consumer MUST detect (a field carried *once*
  when attributions agree, *per attribution* when they do not) and §3 names **no form** for the second
  case, saying only what it is not, so two conformant registries emit incompatible entries and §7.2's
  ignore-unknown-fields rule turns a disagreement into **silence**; ADR-0014's part 2 required an
  explicit *mark* and its *Consequences* accepted a *per-attribution shape*, and the clause delivers an
  implicit mark on an unnamed one. **MA-15** (High) — **(i) and (ii) collide on `deprecated`**: (ii)
  makes the merged entry deprecated *for §7.3d's ranking **and marking***, §7.3d defines *marked* as
  *the entry carries §2's `deprecated`*, and (i) forbids picking one of two disagreeing values, so the
  charitable **derived** reading is circular; the collision is in the ADR's Decision **verbatim**, and
  what is missing is the distinction between *the field as published* and *the merged entry's effective
  marking*. **MA-16** (Med-High, Step 7) — the merge rule keys on three per-**capability** facts while
  the address and issuer list a consumer dials with (`params.mcp`, `params.auth.accepted_issuers[]`)
  ride on the **manifest**; (i)'s MUST is broad enough to reach them and its framing paragraph
  enumerates only entry fields *"deliberately outside §7.1's digest"*, which those are not, and for the
  address (e)'s *resolve against the provider's own card* is **circular** — the card is reached at the
  field in dispute. Med-High because both modes are detectable at the dial and `accepted_issuers[]`
  fails **closed**. **No model is in question**: (ii)'s restriction-wins and (iii)'s no-reconciliation
  rules were attacked directly and did not yield, and all three findings are **carrier or scope**
  breaks — the class MA-8 folded and V-10 records, one clause further out. All three are **one
  additive, KCB-only §3/§3.1(d) edit** and **unowned**; count (iii) now reads *fold MA-14/MA-15/MA-16,
  then re-run Steps 5–7 again*. **No version and no clause moved for the walk** — every normative clause of
  §1–§8 byte-unchanged, §3.1(a)–(f) included, and no published digest moves; the edit is §3.1's
  *Re-ratification* gate paragraph, the 0.5.1 status note, a changelog entry and a scenario section. **KCB is not promotable**, and would not have been on a clean walk.
  **0.5.2 (2026-09-12, patch) folds MA-12 — `fetch` gains a named response vocabulary, and it is the
  half of a KMI delta whose carrier belongs here.** KMI §7.1(f) (the MA-10 fold) requires a store to
  answer, for an id it is asked for, *not held, and not expected* **distinctly from** *not reachable*
  and *not held, pending* — and **nothing carried it**: KMI §7 defines *the payloads, not the pipe*,
  §4 here typed `fetch` as *"a CAS GET by `asset` id"* with a grant and **no response vocabulary at
  all**, KCB cited §7.1(f) nowhere, and §4.2f independently spent *pending fetch* on a rate-limited
  refusal, so a fourth state shared (f)'s default word on the same verb — **MA-8's class of break,
  one plane over**. New **§4.5** carries the answers on the verb that delivers them, in the shape the
  2026-09-03 Step 10 re-attack fixed and which was not optional: the outcomes are **NAMED** in the
  table that types the verb (`held` / `not-held-pending` / `not-held-not-expected` / `refused`), not
  left to a status string — the failure **V-10** records; the answer is owed **per request** and is
  about the id asked for, never a registration-time property of a store — the failure **BP-7**
  records; and **`not-held-not-expected` is never synthesized** by a party that did not determine it
  — **ADR-0014**'s second decision read on this plane. **Absence reads *pending***: no outcome, an
  unknown outcome, or no response at all is `not-held-pending`, and *not reachable* is deliberately
  **not a value** — it is the absence of an answer, asserted by no one. §7.1(f) keeps the meanings and
  its **conclusion rule is cited, not restated** (a consumer concludes only for the set it reached);
  on disagreement §7.1(f) governs. §4.2f is **reconciled, not contradicted** — its *pending fetch* is
  the consumer's **handling**, which `refused`, `not-held-pending` and silence all still compose onto
  under delta L, while a rate-limited refusal MUST now answer `refused` and MUST NOT answer
  `not-held-pending`, since a busy holder is not evidence toward *no holder remains*. Additive: **no
  verb added** (§4 still types five), no `asset` id moves, no envelope field, no plane/port
  kind/grant/authority role, §7.2's table undisturbed, **no published `schema_id` or digest moves**,
  and a single-store deployment behaves exactly as at 0.5.1. **DEFER-C unmoved.** Patch, and **0.6.0
  stays spoken for** by §2.3's removal; the bump is deliberately **not** declared under §7.2's table
  (BP-8/AP-9's defect, not repeated). New normative text, so a **sixth** count: a re-run of **Steps
  8–10** of `scenarios/e2e-multi-authority.md` against the folded text, gating §4.5 alone — the
  **same walk** as KMI count (i), not a second one. The five existing counts are restated, none
  moves, and **KCB is no more promotable than it was**.
  **That walk was run by hand the same day (2026-09-12) and count (vi) does NOT close.** **MA-12 does
  not reproduce**: §4.5(a)–(e) were attacked clause by clause and none yielded, and KMI §7.1(f)'s
  conclusion rule is preserved word for word. The section breaks on its **perimeter**, in the class its
  own opening names — **MA-17** (High, carrier): (a) forbids a consumer to *infer* an outcome from a
  status code, an empty body or a timeout and then fixes **no field, key, header or response envelope**
  for it, and `fetch` is the one verb §4 types by no protocol, §4.1 audits as *not an MCP call at all*
  and §4.5 itself states is **not typed by a port** — so where every other structured response on this
  bus is typed somewhere (`find` by MA-8's named fields, `invoke` by a port `schema_id`, `describe` by
  the A2A card), this one is typed by nothing, two conformant stores put the same normative token in
  different places, and the implementation-private status string §7.1(f) forbids returns **as the
  slot** rather than the value; (c)'s absence-reads-*pending* then makes the failure **silent**, a
  store saying *not expected* into an unread slot being **heard to say *pending***, which is the answer
  MA-12 was folded to close. It reproduces with **one store and one authority**, as ADR-0014's carrier
  gap did with one registry. And **MA-18** (Med, mis-route): (a)'s closing SHOULD routes a `fetch`
  refusal's *why* to §4.3h, whose two MUSTs name §4.3 as the refusing gate and a posture **class**,
  both of which §4.3a/§4.3f exclude for `fetch` in terms — V-10's class again, which §4.5 cites by name
  as the failure it avoids. **One additive, KCB-only §4.5(a) edit for both** (name the field the
  outcome is carried in as MA-8 named §3's, carry `held` in it too rather than by the presence of the
  bytes, and state KCB's own minimum for a `fetch` refusal), and **unowned**. Count (vi) now reads
  *fold MA-17 and MA-18, then re-run Steps 8–10 again*; the five others are restated and none moves.
  **No version and no clause moved for the walk** — every normative clause of §1–§8 byte-unchanged,
  §4.5(a)–(e) included, and no published digest moves; the edit is §4.5's *Re-ratification* gate
  paragraph, a changelog entry and a scenario section. The axis tally is now
  **five** — MA-8, V-10, BP-7, ADR-0014's marking, MA-17 — every one *a rule with a declared normative
  consequence and nothing that carries it*.
  **0.5.3 (2026-09-12, patch) folds V-9 and V-11 — the payload cross-check gets a canonicalization
  with its reach stated instead of implied, and the canonicalization rule id becomes a MUST on the
  branch whose digest depends on it.** Two of the three findings count **(ii)**'s 2026-09-03 re-run
  returned, on Steps 5 and 6, both on §7.1, both additive, both KCB-only. **V-9** first: V-2's fold
  (0.5.0) minted `payload_schema_id` as *the* cross-check a knowledge port's free-form `shape` could
  not be, and then left it unverifiable in **both** of the two ways §7.1 opens
  by naming: the **rule was unstated** (five steps for `schema_id`, none for this) and the **bytes were
  unreachable** — `discover` returns addresses, `describe` returns the card plus `tools/list` **tool**
  schemas, `invoke` and `subscribe` carry payloads and never declarations of payloads — so §7.1's own
  *falsifiability* argument was true of one digest and false of the other while the section called both
  *the cross-check*. New NORMATIVE §7.1 paragraphs **(a)–(e)**: the digest is `sha256` over the
  declaration's bytes **as published** — a **content address of a document**, the form KINP §3 gives an
  `asset` id, with no key set and no value normalization because there is **no KCB-defined object to
  reduce** (a SHOULD applies step 3's byte discipline where the declaration is itself JSON, so
  re-serializing does not drift); what that determinism **is and is not** — same bytes always the same
  value, but **no cross-provider convergence**, so a consumer MUST NOT read two differing values as
  evidence of two different **payloads** (minting convergence would mean KCB fixing the declaration's
  *format*, which is the shape registry, already rejected); retrievability **checked verb by verb
  rather than assumed**, `fetch` being the one that can carry it because by (a) the digest already *is*
  an `asset` address, self-verifying on arrival (delta G); and the consequence — **two branches**,
  with which one a consumer is on a **fact it discovers, never one the card asserts**: retrievable is a
  **fact** (fetch, verify, read, compare), unretrievable is **provider-attested**, carrying a
  `version`'s evidentiary weight and not a digest's, taking the *no cross-check available* default with
  **failure mode 2 declared open** — V-2's move (silent break → declared absence) performed on the
  branch that **declares** one, as V-2 performed it on the branch that declares none. **No provider
  obligation is added**: a declared `payload_schema_id` with nothing retrievable behind it is
  **conformant**; what is forbidden is the consumer-side error V-2 named. The *falsifiability*
  paragraph is **scoped** rather than left to be over-read, and §2.1's closing pointer now covers a
  port carrying **one** as well as one carrying **none**. **Deliberately not done**: a sixth verb, and
  a reserved capability name every declaring provider must publish — both would make the cross-check
  unconditional and both are refused on the record (a verb is a plane-wide addition with no mandate
  here; a reserved name is a commons two authority domains must agree on, the shape registry's own
  ground, against KINP §3.4's one non-federated commons), with the re-open condition stated. **Patch,
  not minor**: the operand stays OPTIONAL on read and write, no verb/field/plane/port kind/grant/
  authority role is added, §7.2's table is undisturbed, **step 1's kept set and both rule ids are
  byte-unchanged so no published `schema_id` or digest moves and no next rule id is minted**, and a
  card carrying no `payload_schema_id` behaves exactly as at 0.5.2. The one narrowing is stated
  plainly — a provider that digested a *reduced* form of its own declaration must now digest the
  published bytes, which is the narrowest reading of 0.5.0's *"over the participant's own canonical
  declaration"* rather than a replacement of it. **0.6.0 stays spoken for** by §2.3's removal and the
  bump is deliberately **not** declared under §7.2's table (BP-8/AP-9's defect, not repeated). **No
  count closes and none is added** — V-9 was found *inside* count (ii)'s own re-run, so that count
  changes shape rather than gaining a sibling — the other five are restated unmoved, and **V-10**, the
  third finding of the same re-run, is **not** folded here, so **KCB is no more promotable than it
  was**.
  **The same publication folds V-11 — Step 6's finding, and it is the optionality of V-3's own fix.**
  V-3's fold answered canonicalization drift with a **rule id** in the digest prefix and **absent
  meaning `kcb1`**, then made naming it optional and put the strengths on the wrong branches: a
  `MUST NOT` on the branch that needs **no** name (a port declaring no `payload_schema_id`, which
  canonicalizes byte-identically under `kcb1` and `kcb2`) and **no MUST** on the branch that does. So a
  conformant provider could canonicalize under **`kcb2`** — step 1 keeps `payload_schema_id` — and
  publish the result under a **bare** prefix step 5 defines to mean `kcb1`: the digest is
  **mislabelled rather than unlabelled**, naming a rule that drops the very key it includes, and a
  consumer recomputing under the rule it was told gets a different value at an **unmoved version** and
  lands on §7.2's **silent mutation**, the one verdict that table makes non-recoverable, with **no
  rule id present** for §7.2's *incomparable* branch to catch it. Charitable reading does not repair it
  and the record says why: *"re-interpreting `kcb1` or `kcb2` is non-conformant"* governs **re-defining
  a named rule**, not **omitting the name**, and the section's own default makes the omission a
  positive assertion. Step 5 gains a third bullet written as the **mirror** of the existing `MUST NOT`
  rather than as a second rule — emit the rule id of the rule actually canonicalized under, **except**
  where that canonicalization is byte-identical to `kcb1`'s **for the port in hand** — so today the
  exception is exactly a knowledge port declaring **no** `payload_schema_id` and the MUST is exactly
  one declaring one. Both arms are stated by the **property** that makes them true and **neither names
  a rule**, so they carry to the next rule id §2.1's vocabulary mints without re-editing. Three things
  are stated rather than left to be derived: the absent prefix is a **statement, not a silence** (which
  is why this is a MUST and not a SHOULD); the **correction path** for a digest already mislabelled is
  safe and is **not itself a mutation** — re-publishing it with its true rule id moves the prefix and
  not the hex, the comparison bullet then makes it *incomparable* to what a consumer bound to, so
  re-discovery is the recovery and a provider MUST NOT leave a mislabel standing on the ground that
  correcting it would move a published value; and §7.2's *not a silent mutation* bullet now records
  that its own reservation — *the same rule, the same port, a moved digest, an unmoved version* —
  **holds only because** of this MUST. The **consumer-side rules are unchanged and were re-checked**
  (unknown rule id = *no cross-check available*, never a defect or a mutation; comparison meaningful
  only within one rule id; growing §2.1's shape vocabulary mints the next rule id), and **§2's worked
  AgentCard needed no correction** — checked, not assumed: its one input port declaring a
  `payload_schema_id` already carries `sha256/kcb2-…` and every port declaring none already carries a
  bare `sha256-…`. **No published digest moves**: every digest published to date is `kcb1` and stays
  prefix-free, both key sets are byte-unchanged, no next rule id is minted, and the
  `sha256/<rule>-<hex>` form is 0.5.0's. **Patch, and the narrowing is stated rather than hidden**:
  strictly this *is* a narrowing — a provider reading 0.5.2 permissively could publish a `kcb2` digest
  under a bare prefix and at 0.5.3 cannot — but it is a patch because the set it narrows is one 0.5.2's
  own text **does not determine**, the break-test's finding being that the text enforces **neither**
  reading, so making the stricter one normative **disambiguates** rather than replaces; and because no
  `schema_id` value moves, no key set moves, no field/verb/plane/port kind is added,
  `payload_schema_id` stays OPTIONAL, and **no live subscriber breaks** (a digest gaining a correct
  prefix reads *incomparable*, which is re-discovery, not the non-recoverable verdict). §7.2's table is
  consulted for the two questions it **does** answer — does a published digest move (**no**), does a
  live subscriber break (**no**) — and its **rows are undisturbed**; the bump itself is deliberately
  **not** declared under it (BP-8/AP-9's defect, not repeated). **§2.3's 0.6.0 removal is checked
  rather than tripped**, and **no count closes and none is added** — V-11 was found inside count (ii)'s
  own re-run alongside V-9 and **V-10**, which is still not folded.
  **Count (ii) was then re-run by hand the same day (2026-09-12) against 0.5.3 — the first text
  carrying this pass's own folds — and it does NOT close.** Steps **5, 6, 9 and 11** walked, Step **4**
  re-checked because §7.1 moved under it, Steps 1/2/3/7/8/10 **restated unmoved** on the verified
  ground that every clause they read is byte-unchanged (prose, never a replay —
  `kcs:live-schema-mutation` now predates **three** publications of the spec it gates, **DR-7**).
  **V-9 and V-11 do not reproduce**, each re-attacked on the ground it was filed on: (a)'s
  content-address canonicalization, (b)'s refusal to claim convergence, (c)'s verb-by-verb
  retrievability check and (d)'s two branches all hold, and step 5's third bullet holds on four probes
  including the correction path. **Step 9's blocker is also gone** — 0.5.1's `deprecated` /
  `removal_version` carrier discharges **ADR-0014** here with a **single registry and no peering**, and
  MA-14/MA-15/MA-16 do not reach the step because all three live inside §3.1(d)'s **federated**
  converse, so that clause **leaves count (ii)'s preconditions**; V-6 holds under re-attack and Step
  11's V-11 qualification closes. **Nine of this pass's eleven deltas are now folded and hold under
  re-attack**, and §7's model has not been in question across four walks — its perimeter is repaired in
  eight places and open in four. Four new **perimeter** deltas, beside unfolded **V-10**: **V-12**
  (High, scope) — §7.1(d)'s retrievable branch is a **content address**, which is an *integrity*
  instrument, while failure mode 2 is a *staleness* failure, so `fetch` returns the **superseded**
  declaration, the verification cannot fail for the reason that matters, and *compare it against what
  the port delivers* rests on a document (a) states KCB does not define — **failure mode 2 is open on
  both branches and declared open on one**, and what would close it is the very **verb** §7.1 refuses;
  **V-14** (Med-High) — the new MUST binds the provider and **no clause gives the consumer the
  reading** for a bare prefix it can locally detect, while the verdict the fold cites is not §7.2's
  (non-recoverable is defined over a **moved published value**; a mislabel produces a **recomputation**
  mismatch §7 states no verdict for, so conformant consumers diverge); **V-15** (Med, collision) —
  §7.3a(a)'s *a deprecation that names no removal is not a deprecation* against §2's `removal_version`
  **SHOULD** and its *read it as a deprecation with no planned end*, one card state with two conformant
  readings, §7.3d/§3's ranking and §7.3c's floor both downstream of it, reproducing with **one
  registry**; **V-13** (Med) — (d) omits **`refused`** from §4.5's four outcomes, the one answer §4.5
  says is *not* evidence of an absence. Count (ii) now reads *fold V-10 (one edit with BP-8 and AP-9),
  **V-12 + V-13** (one §7.1(d) edit), **V-14** (one §7.1 step 5 / §7.2 edit) and **V-15** (one §2/§7.3a
  edit), then re-run Steps 5, 6, 9 and 10*; the other five counts are restated and none moves. **Two of
  the four land on the fold published hours earlier — the third consecutive fold in this repo to break
  on its own perimeter** (after §4.5's MA-17 and KMI §7.1(d)'s MA-19/MA-20), and the shape is
  consistent: the mechanism is checked hard and the **claim the prose makes about it** is not. **No
  version and no clause moved for the walk** — every normative clause of §1–§8 byte-unchanged, §7.1's
  five steps and (a)–(e) included, no published digest moves; the edit is §7.5's gate paragraph, a
  *Pressure test* paragraph, a changelog entry and a scenario section. **KCB is not promotable.**
  **0.5.4 and 0.5.5 (2026-09-12, two patches, one publication cycle) are the V-10 / BP-8 / AP-9 fold —
  three findings, three pressure legs, ONE hole**, the axis ADR-0014 named in advance and explicitly
  deferred *"to whichever pressure test breaks it"*. Three did. **0.5.4 is the bump half.** §7.2's
  normative table *fixes what a provider MAY change under a given bump*, and `volume` (§4.2a, 0.4.7)
  and `effect` (§4.3a, 0.4.8) arrived afterwards, each declaring a **minor** *"(§7.2)"* in its own
  section on which the whole of its visibility rests — *the version moves, so a pinned subscriber can
  see it* — against a table with **no row for either**, the nearest reaching them reading **patch**.
  The table gains a `volume` row and an `effect` row, both **minor**, both **agreeing with** what those
  sections already declared, so **no provider obligation changes** and what changes is that the
  declaration has an authority behind it; the removed disagreement is **recorded in §7.2** rather than
  quietly repaired. The merge-key consequence is followed through to **§3.1(d)**, where the absent rows
  actually bit: a field outside the merge key is rescued **not by the key but by the `version` its
  declared bump moves** (because `version` *is* in the key), so **four** of ADR-0014's five carriers —
  `cost`, `binding`, `volume`, `effect` — now fail the converse and are returned as the two entries they
  are, and **one** is not rescued and cannot be, the deprecation marking being applied to a published
  capability **in place**, which is the case §3.1(d)(i)/(ii) were written for. **0.5.5 is the signal
  half.** Three sections told a live subscriber it would be signalled on **§4.2d's** channel — §2.4 and
  §7.2's `binding` row (0.5.0), §4.3a for an `effect` class (0.4.8), §7.2's `volume` row (0.5.4) — and
  **§7.3g named three frames, none of which is any of them** (`successor_published` carries a
  *successor's* `binding`, never the bound one's). §4.2d's own *tolerate a producer that never sends
  one* is what makes that a gap rather than a licence: a frame nobody names is one every conformant
  subscriber may discard, so an **undefined** signal and an **absent** one are the same signal, and
  §7.3g's contrasting property — a producer emitting none is **detectable** because the frames are
  *named* and KCS §5 can assert their absence — was true of three facts and false of three others.
  §7.3g's table gains a **fourth** frame, **`entry_changed`** — one **generic** frame rather than three,
  the shape the break-test's own fix column proposed, and the shape that carries to the next operand
  minted outside the digest without re-editing §7.3g — announcing that a **declared non-shape operand**
  on the bound entry has moved (`binding`, `volume`, `effect`), carrying the capability's **new
  `version`** and naming which moved. It obeys §7.3g's existing rules unchanged: rides §4.2d's
  **existing** channel and mints no second mechanism, **precedes** the fact it announces (a producer
  moving a bound `binding` without a preceding frame is now non-conformant, parallel to `removal`), is
  ignored by a subscriber that does not understand it, and is **bounded** — MUST NOT announce a change
  of **shape** (a new major, carried by `successor_published`) and MUST NOT stand in for `deprecated`,
  which has its own frame and its own §2 carrier. A `cost` change **MAY** ride it and is left a MAY on
  purpose (§5 states no telling obligation; a re-price fails closed at the gate). §2.4's *"never left to
  a failed dial"* is **qualified rather than deleted** — met for the binding form the channel exists on,
  **not** met for a cached discovery binding, which is **DEFER-D**, unmoved with its trigger intact —
  and §2.4's *bounded on purpose* paragraph is byte-unchanged. Both are **patch**: every field and frame
  additive, no verb/plane/port kind/grant/authority role added, **§7.1 step 1's drop list
  byte-unchanged so no published `schema_id` or digest moves** (the frame is not a card field), and
  **0.6.0 stays spoken for** by §2.3's removal. The bump axis is named rather than assumed, because this
  repo has got it wrong twice: §7.2's table governs **a published capability's** bumps and decides
  nothing about KCB's own spec version, which moves on §7.3b's axis — the table is consulted for the two
  questions it *does* answer (no digest moves, no live subscriber breaks) and both are **No**.
  **Counts (ii), (iv) and (v) were then each re-run by hand the same day, and NONE of the three
  closes.** Three verdicts, one per count, against the section that count gates — never a combined one,
  which would destroy the structure the six counts exist to keep — and all three against the **prose**,
  since the encodings of all three legs are green and now **predate** this fold (**DR-7**'s shape, on
  three counts at once; `kcs:live-schema-mutation` now predates **four** publications of the spec it
  gates). **V-10, BP-8 and AP-9 all fail to reproduce**, each re-attacked on the ground it was filed on.
  **(ii)** (Steps 2, 3, 7, 10 walked; 5/6/9/11 restated unmoved on byte-unchanged clauses, so
  **V-12/V-13/V-14/V-15 stand as filed**) → **V-16** (Med-High, payload): the frame is normative in
  exactly two things — carry the new `version`, **name** which operand moved — and carries **no new
  value**, so §7.3g's *puts the new address in its hands* and §2.4's *dials the new address* follow only
  from a re-`describe` **no clause requires** and §7.2's pull-side invariant says is not owed, with the
  asymmetry visible **inside the table** (`successor_published` carries a `binding`; this frame does
  not) and a second, smaller instance in naming the operand but not the **port**, `volume` being
  port-level. **(v)** (Step 6) → **AP-10** (Med-High), the same defect on the `effect` axis and
  **sharper**: §4.3f evaluates a `subscribe` posture **once at registration** and points a live binding
  at this signal alone, so §4.3c's intersection has no class to intersect and §4.3d's floor has **no
  evaluation point** on a live stream — §7.2's *refusal at the next dispatch* being right for `invoke`
  and being exactly what a stream does not have — and the direction of failure is a **class narrowing**
  a conformant subscriber keeps delivering under. **§4.3 itself needs no change.** **(iv)** (Step 8,
  Step 1 re-checked) → **nothing**, and the decision is recorded rather than left as an omission: the
  same omission was put to `volume` and does **not** bite, because §4.2a's purpose for `volume` is
  discrimination *before* binding, §4.2b's subscriber-declared limits still bind on a live subscription,
  and a moved `volume.cost` fails closed at §5's ceiling under §4.2e's delivery-time evaluation. That
  leg's Step 8 also corrects its **own** wording: the hold *"§7.2's table is not disturbed"* is now
  literally false (two rows), and the property it was asserting — **no live subscriber breaks** — is
  what holds, both new rows reading *No*. So count (ii) reads *fold V-12 + V-13, V-14, V-15 and **V-16**
  (one §7.3g edit, with AP-10), then re-run Steps 5, 6, 9 and 10*; count (iv) is held open by **BP-7**
  **alone**; count (v) by **AP-10** and by ADR-0013's **W3**. V-16 and AP-10 are **one additive,
  KCB-only §7.3g edit** and **unowned**. The **axis tally stays at five** (MA-8, V-10, BP-7, ADR-0014's
  marking, MA-17) because V-16 and AP-10 are not *nothing carries it* but *the carrier carries too
  little* — they are the **fourth consecutive** fold in this repo to break on its own perimeter rather
  than its model, after §4.5's MA-17, KMI §7.1(d)'s MA-19/MA-20 and §7.1's V-12/V-14. Dispositions:
  `docs/reference/capability-versioning-fold-dispositions.md` § *V-10, BP-8 and AP-9 — three findings,
  three legs, one hole*. **No version and no clause moved for the three walks** — every normative clause
  of §1–§8 byte-unchanged, §7.3g's four rows and §7.2's table included, no published digest moves; the
  edit is three scenario sections, three gate paragraphs, a *Pressure test* paragraph and a changelog
  entry. **All six counts stay open and KCB is not promotable.**
  **0.5.6 and 0.5.7 (2026-09-12, two patches, one publication cycle) are the MT-1 fold — count (i)'s
  delta, and the oldest count's first fold.** 0.5.4/0.5.5's form is reused because MT-1 has a
  **carrier** half and an **enforcement** half. **0.5.6, the statement.** §7.1 makes `(name, version)`
  — *"not the name alone"* — the unit of discovery and §3's *Ranking across versions* rule makes the
  registry match the **highest satisfying version** first, so a composed path is **already built over
  a specific version of each leg**; §3's *Composition* bullet named ports, planes, providers and a
  projected cost, and **no version**, so a plan could not **disagree** with anything. §3 gains a
  NORMATIVE bullet: each leg of a returned path MUST name the `(name, version)` it was matched over —
  an exact version, never a range, never the name alone, §7.1's **`0.0.0`-unknown as a value** where
  the entry carries none — the **projected cost is the cost of exactly those legs**, read from the
  same entries, so a caller gating spend on the plan gates against the leg it planned over; and a plan
  leg is stated to be the registry's **account of what it matched**, reserving nothing, expiring by
  nothing, binding no provider (ADR-0001's addresses-not-proxy rule untouched), with which major an
  `invoke` reaches left to §4.4. **0.5.7, the refusal.** `invoke` MAY carry an OPTIONAL
  **`planned_leg`** and where the **resolved** major differs from the presented leg's major the
  provider MUST refuse **plan mismatch**, naming **both** — not a new convention but **the instrument
  this bus already shares**, applied a **third** time (§5's unstated `budget_units` unit at MA-6,
  §4.4c(3)'s want of a version, and now a plan disagreeing with what was resolved). Five rules bound
  it: the comparison is on the **major and only the major**, so `1.4.0` against major 1 is not a
  mismatch; a leg naming another capability is refused and **never ignored** (§7.2's
  ignore-unknown-**fields** rule is about a field a party does not understand, and here the field is
  understood and its *value* is the disagreement); `0.0.0`-unknown is compared like any other and
  **nothing matches leniently**; it is a **cross-check, never an operand of resolution** — applied
  after the order, never a fifth case, never a stand-in for a missing `version`, minting **no default
  and no *highest published* fallback**, so V-5's fail-open inversion is not reintroduced from the
  other side; and the **grant is untouched and is a different party** — a resolved major outside the
  granted major is still refused at the gate, before the work. The **rejected alternative is on the
  record**: making §4.4a's `version` operand REQUIRED of a caller fulfilling a path leg would make
  planning through the registry a **pinning obligation**, against §4.4e. Both **patch**, and the axis
  is named rather than assumed — §7.2's table governs *a published capability's* bumps and decides
  nothing about KCB's own spec version, which moves on §7.3b's axis; the table is consulted for the
  two questions it answers and both are **No**. Additive: both operands OPTIONAL both directions, an
  `invoke` carrying none of §4.4's operands against a one-major provider behaves exactly as at 0.4.9,
  **no field, verb, plane, port kind, grant or authority role added**, no ranking rule and no
  resolution case changes, §7.1 step 1 byte-unchanged so **no published `schema_id` or digest moves**,
  §7.2's table undisturbed, and **0.6.0 stays spoken for** by §2.3's removal — checked, not tripped.
  **No count closes and none is added**: MT-1 was found inside count (i)'s own walk, so that count
  changes shape rather than gaining a sibling, and the clause re-enters validation on **(i)**, not on
  §7.5's (ii) — two clauses of one section may gate on two different counts.
  **Count (i) was then re-run by hand the same day (2026-09-12) against 0.5.7 / KMI 0.3.8 — the first
  text carrying both halves — and it does NOT close.** Steps **1, 3, 4** and **8** walked against the
  **prose**, never a replay: that encoding now predates **eight** publications of the spec it gates
  (**DR-7**), is the one `kcs:kmi-otio-roundtrip` re-titles over a single fixture (**DR-4**), and
  answered Steps 3/4's provider half from a `standin` (**DR-1**). **MT-1 does not reproduce**,
  re-attacked on the ground it was filed on: the plan says what it planned over, the refusal names
  both majors, the major-only comparison holds under probe, the operand cannot be used to select, a
  leg naming another capability is refused rather than discarded, and the grant rule is byte-unchanged
  and correctly names a different party. **F, G, J, K and L hold for a second consecutive walk**, and
  **K is stronger by construction** — the quote is now read from the same entries the legs are named
  from, so delta K and delta F compose rather than merely coexist. Two new **perimeter** deltas, both
  on the fold published hours earlier: **MT-2** (High, carrier) — §3's *"it mints no field"* is true of
  a **leg** and **false of a path**, since §3's *Query* bullet types `find` by four operand kinds
  returning *"matching manifests, ranked"*, §4's verb table types `discover` the same way, **neither
  takes a (start port, goal port) pair or returns a path**, and §4.4c nonetheless types `planned_leg`
  *"as §3 returned it"* against that absence — so a provider must compare a value whose shape is fixed
  nowhere, an **unparseable plan is an absent plan**, and MT-1's silence returns through the shape; it
  reproduces with **one registry and one provider**, and the contrast is MA-8, §4.5 and ADR-0014's
  marking, all of which minted a carrier for exactly this reason. **MT-3** (Med-High, scope) —
  `planned_leg` is OPTIONAL by design (§4.4e), so the refusal binds the one party that **cannot know a
  selection happened**, while a provider resolving at (c)(2) **selects among published majors** where
  (c)(3) forbids exactly that, and **no response names the resolved major** (KMI's `produced_by` names
  the run activity, not the capability version), so the disagreement is undetectable after the fact as
  well as before it — MA-12's shape on the other verb. Count (i) now reads *fold **MT-2** (§3's path
  request and result, in MA-8's shape) and **MT-3** (§4.4c names a resolved major where it selected
  among several), then re-run Steps 1, 3, 4 and 8 again*; both additive, both KCB-only, both
  **unowned**, and the other five counts are restated and none moves. **MT-2 is the seventh finding on
  ADR-0014's axis** (after MA-8, V-10, BP-7, the marking, MA-17 and MA-20) and this is the **fifth
  consecutive** walk in this repo to break on a fold's perimeter rather than its model. **No version
  and no clause moved for the walk** — §1–§8 byte-unchanged, §3's MT-1 bullet and §4.4c's cross-check
  included, no published digest moves; the edit is two gate paragraphs, a *Pressure test* paragraph, a
  changelog entry and a scenario section. Count (i) is also **KMI's second promotion condition**, so a
  clean walk would have been worth more than one spec's count — it closes only KCB count (i) either
  way, and **KCB is not promoted and is not promotable**.
  **0.5.8 (2026-09-12, patch) folds BP-7 — a producer owes a LIVE adjustment an answer, and silence is
  not one of them.** The finding count **(iv)**'s 2026-09-03 walk returned at Step 3, restated unmoved
  by the 0.5.5 walk, and the last thing that count stood on. §4.2b's honour-or-refuse rule was stated at
  **one moment** (*"MUST refuse the subscription **at registration**"*) while §4.2b's own preamble makes
  the operands *"set at registration **and adjustable in-band** (d)"* and §4.2d calls its
  subscriber → producer direction *"the lever Step 3 of the leg went looking for and did not find"* — so
  the section minted a lever and said nothing about what a producer **owes** when it is pulled, and a
  subscriber that learned it was behind ninety seconds in (which is when a merge queue tells you, not
  when a card does) could not tell *honoured* from *refused* from *not implemented*, returning it to the
  one lever that always worked — **disconnect**, which is what §4.2b exists to replace. The fix was
  **already written one paragraph away**: §4.2c governs the *other* in-band operand and gets it right
  (*"A producer MUST answer a `resume` in exactly one of three ways, and **silence is not one of
  them**"*). §4.2b gains that discipline over its own operands — `applied` (naming the operands now in
  force), `cannot-honour` (naming, per operand, the value it *can* meet — `gap-unavailable`'s shape) or
  `unsupported`, and **silence is not one of them**; a producer that cannot honour a live adjustment is
  **conformant by refusing**, one that takes the frame and keeps delivering under the old envelope is
  **not**. It is the registration-time rule **extended past the moment it was scoped to**, not a second
  convention: fail closed, as §5 and §7.2 do. Four things are stated rather than left to be derived,
  three of them findings this repo has already paid for: the answer **echoes the adjustment's
  subscriber-minted id**, because named outcomes with nothing to attribute them to is **MA-17**'s
  carrier failure one verb over and *which* answer arrived is the whole of the value (the id orders
  nothing and is not a cursor); an **unanswered adjustment reads *not in force***, fail-closed on the
  **reading** side as §4.5(c) reads an absent `fetch` outcome as *pending*, and fixed for the subscriber
  rather than left to the conformance verdict **because** silence from a producer in breach and silence
  from a participant that implements none of this section are the same signal on the wire — only one is
  a defect and which it is changes nothing the subscriber may conclude; the three named answers are what
  make the **outcome** assertable, closing §4.2d's own argument for preferring a frame over transport
  flow control, which through 0.5.7 was true of the *request* and not of its *outcome*; and the answer
  fixes a **shape, never a latency** — **§4.2g is untouched and re-affirmed**, `applied` committing to no
  drain time, ramp, schedule or liability, with scheduling, queue discipline, buffer sizing and admission
  policy staying in each participant's own infra. §4.2d is amended in three places to point at the rule
  rather than past it, and its **ignore-what-you-do-not-understand rule holds in substance and is stated
  in both directions for the first time** — its letter bound only a **producer** receiving an unknown
  frame, true when the channel was minted and untrue since §7.3g, whose four frames travel
  producer → subscriber and which cites this rule as though it already covered a subscriber; these three
  answers travel the same way, so the letter is widened rather than the additivity claim left resting on
  nothing, and it is safe on its own terms because (b) fixes an unread answer as an answer **not
  received**, which reads *not in force* and is fail-closed. It still governs the frames a producer sends
  **unasked** and is no licence for silence where (b) owes an answer. **Patch on §7.3b's
  axis**, named rather than assumed (§7.2's table governs *a published capability's* bumps and is
  consulted only for the two questions it answers, both **No**): additive at every surface, the answer
  riding §4.2d's **existing** channel and minting no second mechanism (§4.2d's own MUST), **no verb,
  plane, port kind, grant or authority role added** and §4's verb table still five entries, §4.1's audit
  unchanged so `subscribe` remains the one session-shaped clause, the lossless/lossy rule and *a
  retraction is never shed* byte-unchanged, a subscription declaring none of §4.2's operands served as a
  0.4.6 subscription and **never owed an answer**, **§7.1 step 1 byte-unchanged so no published
  `schema_id` or digest moves**, §7.2's table undisturbed, and **0.6.0 stays spoken for** by §2.3's
  removal — checked, not tripped. It composes across §3.1 federation for §4.2d's stated reason: the
  binding, and therefore its channel, runs between the two peers and never required a party with
  jurisdiction over both ends (ADR-0001). **No count closes and none is added** — BP-7 was found inside
  count (iv)'s own walk, so that count changes shape to *re-run Steps 1–8 against text carrying both
  folds*, BP-8's (0.5.4/0.5.5) and this one — and **KCB is no more promotable than it was**.
  **That walk was run by hand the same day (2026-09-12), against 0.5.8 — the first text carrying BOTH
  of count (iv)'s folds — and count (iv) does NOT close.** One walk rather than two each re-reading the
  other's absence, which is what the gate paragraph asked for. Steps **3, 6, 7 and 8** walked; Steps
  **1, 2, 4 and 5** restated unmoved on the verified ground that §4.2a, §4.2c, §4.2e and §4.2f are
  byte-identical to 0.5.7. Prose, never a replay — `kcs:subscription-firehose` is green and now
  predates **three** publications of the section it gates (**DR-7**). **BP-7 does not reproduce**,
  re-attacked on the ground it was filed on: the three answers hold, the conformant-by-refusing rule
  holds, the fail-closed reading of silence holds, and §4.2g is untouched so the answer commits to no
  latency. **BP-8 does not reproduce**, **blocking BP-5 does not reproduce for a third consecutive
  walk** — §4.2d's host-not-on-the-path and one-channel-not-two bullets are byte-unchanged and the new
  obligation names exactly the two peers — and Step 8's four holds survive re-probing in the corrected
  *no live subscriber breaks* form. Two new **perimeter** deltas, both on the fold published hours
  earlier and both **KCB's own**: **BP-9** (High, carrier) — (b) requires an answer to *"a subscriber →
  producer adjustment frame (d)"*, names three outcome **tokens** and requires an echoed
  subscriber-minted **id**, and fixes **no frame name, field, key or envelope** for the request, the
  answer or the id, while §4.2d's *ignore what you do not understand* rule — **widened by this very
  fold to run in both directions** — makes an unnamed frame one every conformant participant MUST
  ignore. The criterion is **§7.3g's own**, folded at 0.5.5 to close **V-10** and quoted **inside the
  bullet 0.5.8 widened**, so the MUST binds only a producer that already understood the frame, two
  conformant implementations discard each other's, and (b)'s fail-closed reading makes the failure
  **silent** — MA-17's defect one plane over, and worse in one respect, since §4.5's outcomes at least
  sit in the table that types the verb while §4.2's frames are named in **no** table and §7.3g states
  there is *"one place its vocabulary is named"*. It reproduces with **one producer and one
  subscriber**, and §4.2e's approaching-the-ceiling MUST has been routed at the same absent carrier
  since 0.4.7: **three** MUSTs on §4.2's half of the channel, **zero** named frames, against §7.3g's
  four. And **BP-10** (Med-High, collision) — the answer is owed *"in exactly one of three ways"* per
  **frame** while (ii) and (iii) are written per **operand**, so a multi-operand adjustment with one
  meetable and one unmeetable operand has **no correct answer** and the fail-closed default does not
  reach it (that frame *was* answered); and `applied`'s *"operands now in force"* does not fix whether
  it enumerates the adjustment's operands or the subscription's whole effective set, which differ
  whenever a registration-time operand is not restated. MA-15's and MA-19's rarer shape, a **collision
  between two clauses of one fold**. Both are **one additive, KCB-only §4.2b/§4.2d edit** and
  **unowned**; count (iv) now reads *fold BP-9 and BP-10, then re-run Steps 1–8 again*, and the five
  other counts are restated and none moves. **BP-9 is the eighth finding in this repo on ADR-0014's
  axis** (after MA-8, V-10, BP-7, the marking, MA-17, MA-20 and MT-2) and this is the **sixth
  consecutive** walk here to break on a fold's perimeter rather than its model. One thing is
  deliberately **not** swept in, with the reason: §4.2c's `resume` answers have no named carrier
  either and BP-9 is not filed against them, because they ride the `subscribe` request/response
  exchange the verb itself pairs and directs, where (b)'s answers ride an **unpaired** in-band frame
  with nothing to correlate to — which is exactly why (b) had to mint an id and (c) did not. **No
  version and no clause moved for the walk** — §1–§8 byte-unchanged, §4.2a–g included, no published
  digest moves; the edit is §4.2's gate paragraph, a changelog entry, a scenario section and the
  BP-7 disposition in `docs/reference/capability-versioning-fold-dispositions.md`. **KCB is not
  promoted and is not promotable**, and closing count (iv) would promote nothing on its own.
  **0.5.9 (2026-10-31, patch) adds §4.6, invocation context — new surface, not a fold.** `invoke`
  gains an OPTIONAL **`context`**: a flat map of KINP §3.4-namespaced keys (`<namespace>:<name>`,
  the namespace naming whose definition governs the key) to printable-ASCII strings. It is outside any
  signature and **never authority** (no grant, issuer, ceiling unit, posture or §4.4c reading); acting
  on a value is authorized as though it were input; a recognised key that cannot be honoured is refused
  **context refused**, an unrecognised one ignored. Named carriers: `_meta` member
  `org.w3id.koine/kcb-context` (MCP), the same `metadata` member (A2A), and one **`KCB-Context`**
  header — an RFC 9651 Dictionary, `:` written as `.` — for a participant already carrying a call over
  plain HTTP (KCB still binds no HTTP `invoke`); an unparseable header is a malformed request. Scoped to
  one call, never forwarded. Patch on §7.3b's axis, no digest moves, 0.6.0 still spoken for; one pin row
  added (RFC 9651). **A seventh count opens** — (vii), a hostile walk of §4.6, **unowned**, residual
  declared in advance (no echo, so a caller cannot tell a key read from a key ignored); no scenario file
  added (set-equality downstream), so where the walk lives is the owner's call.
- `specs/media-interchange.md` — KMI 0.4.2, **candidate** (0.4.2, 2026-12-26: a holder with a lost policy set that knows a `local-only` pair sends every pair it knows, and an unknown requester is outside the domain, §7.1(d)/(e); 0.4.1, 2026-12-25: a holder whose policy set was lost sends none on; **0.4.0**, 2026-12-25: the bespoke
  `edl+json` is removed, §4.4, as declared, and a perceptual match names its matcher, §3. The golden timeline, which OTIO v0.18.1 refused, was corrected and loaded. §9 has no open question. **0.3.9**, 2026-12-25: §7.1(d) sends the **set** of
  attributed `license`/`egress` pairs, never the ranked result, which folds MA-19 and MA-20; both hand-walked counts closed at 0.3.9; (i) has been reopened by three later walks, and 0.4.2 has not been walked). Media data plane; asset envelope +
  probe, asset-lineage graph (KINP delta E), analysis→KGP bridge, transforms typed by KCB ports;
  `source_world` conditional-on-ingest and per-asset. §4 **adopts OpenTimelineIO** as the
  canonical timeline model (ADR-0005) — koine adds only identity (asset id on the clip's media
  reference, via OTIO's namespaced `metadata`), lineage, and the knowledge bridge; NLE
  interchange goes through OTIO's own adapters (media map, delta I, retained). The bespoke
  `application/vnd.koine.edl+json` EDL is deprecated (§4.4) and, as of 0.3.1, names its removal —
  **KMI 0.4.0** — under the one fabric-wide deprecation policy at KCB §7.3 (ADR-0009); patch, not
  minor, because §7.3c forbids declaring and removing in the same publication. Machine-readable twin
  `schemas/media-timeline.schema.json` — a *profile over* an OTIO document, not a timeline model:
  OTIO's structure stays open, the schema checks only the additive layer. The OTIO side is
  **re-validated clean** vs `scenarios/e2e-media-transform.md` (its *Re-validation* section);
  still candidate because the same scenario also gates KCB 0.4.0's manifest change.
  0.3.2 narrows the **lineage claim from a vocabulary to a BRIDGE** (ADR-0010) with §3's relation
  set unchanged: §3.1 engages the prior art KMI had never named — **C2PA**'s *signed* derivation
  chain (`c2pa.ingredient` · `parentOf`/`componentOf`/`inputTo` + hash hard bindings, 159 certified
  products observed 2026-08-13) and **MovieLabs OMC v2.8**'s *richer* vocabulary (Revision /
  Variant / Derivation / Representation / Alternative) — so the lineage graph is no longer claimed
  as unoccupied ground; what KMI claims is the **analysis→knowledge bridge** (§5) + world-scoping.
  §3.2/§3.3 specify the projections onto each with their lossy edges named (`perceptual_match` never
  projected; KMI `prov` ≠ the C2PA signer; a KINP asset id ≠ a hard binding; OMC's Revision has no
  KMI source), and §3.4 fixes conformance as *complete or reported*, not lossless — the round-trip
  **is** the criterion, so no `schemas/` document shape and the fixture is a downstream follow-up
  (ADR-0001), **not** a new gate. Same version pins OTIO in §4.1 at **v0.18.1 — not 1.0** (1.0
  milestone due 2026-04-10, ~4 months overdue) with `target_url` under-specified enough that
  **Premiere Beta 26.1 and DaVinci Resolve 20.2 break against each other** (OTIO **#1985**);
  recorded as a *risk* in ADR-0005's dated amendment log with the adoption **reaffirmed**, since
  #1985 is the citable case for the asset-id envelope. Patch, not minor: nothing that conformed at
  0.3.1 stops conforming, and §4.4 has already spent **0.4.0** on the EDL removal.
  0.3.4 resolves **§9 open question 3** — the CAS operational model — into a normative **§7.1**
  applying **ADR-0012**: one shared store per authority domain stays conformant unchanged, and
  where a deployment runs more than one the stores **replicate on reference**. The `asset` id is
  the hash of the bytes, so it is **byte-stable across stores** — a store may never mint, rewrite,
  scope, or namespace an id for a copy, and a replicated copy is the *same asset*, not a §3
  lineage edge. *Which* store holds it is a control-plane lookup (KCB §3.1) after which the holder
  is dialed **directly**, so ADR-0001's route-by-lookup-not-proxy rule is preserved; a receiver
  MUST verify bytes against the id and reject on mismatch; provenance/lineage never replicate
  implicitly (no synthesized envelope or `prov`); replication is a `fetch`, so the **serving**
  participant evaluates license/egress/trust-tier in its own authority domain and fails closed, and
  an asset barred from leaving a domain is not replicated across it; an unreachable store is a
  **pending fetch**, never a broken identifier. Patch, not minor: additive and **0.4.0 is already
  spent** on the EDL removal. §9's numbering is deliberately *not* shifted — question 3 is marked
  resolved in place the way §9.5 already is — so every existing §9.x reference still resolves. New
  normative text, so it adds a **second** candidate count: the cross-authority break test
  `chief/53-multi-authority-scenario`, the same one KINP §11 decision 1 and KCB §3.1 name, gating
  §7.1 alone; the outstanding KCB re-run is restated and does not move. 0.3.5 (patch — 0.4.0 stays
  spent on the EDL removal) is **the federation fold's media half**, after that break test ran and
  left two deltas here: **MA-5** (blocking) — the §2 envelope gains optional **`license`** and
  **`egress`**, valued from KGP §7.1/§7.2 and **excluded from the id** so no `asset` id moves; §7.1(d)
  gains the one narrow carve-out its own reasoning implied (the governing policy is the single thing
  accompanying replicated bytes, and it travels because it is *carried*, never synthesized); §7.1(e)
  gains the consequence that makes the gate decidable at a second holder — the asset's own policy is
  evaluated **in addition to** the serving domain's, `local-only` never crosses an authority-domain
  boundary, and a copy whose policy did **not** travel MUST NOT be served onward, which closes the
  laundering-by-retention hole at the retainer. **MA-10** — §7.1(f) gains a three-valued answer, *not
  held, and not expected* distinguishable from *not reachable*, so a consumer polling the reachable
  set can conclude; (f)'s substance is untouched and still invalidates nothing. **No KGP clause
  changes and no enforcement point moves** — KGP §7.2 still filters `local-only` **records** at pack
  construction, while these fields govern **bytes** at `fetch` time — and **no schema twin changes**,
  since none models the §2 envelope. Deliberately unwritten: no minimum replica count, no retention
  obligation, no durability guarantee, and no designated durable holder (DEFER-C). **Stays
  candidate**; the §7.1 count became a re-run of Steps 8–10 against the folded text, and that re-run
  was **walked by hand on 2026-09-03 and did not close it**: Steps 8/9 flip and **MA-5 does not
  reproduce** — §2's `license`/`egress` give §7.1(e)'s gate its operand and (d)/(e) close
  laundering-by-retention at the retainer — but **Step 10 breaks on new delta MA-12**: §7.1(f)'s three
  answers have no carrier on the wire, since KCB §4's `fetch` defines no response vocabulary, §7 here
  defines *the payloads, not the pipe*, KCB cites §7.1(f) nowhere, and KCB §4.2f already spends
  *pending fetch* on a fourth state (held-but-rate-limited). Count (i) now reads *fold MA-12 (a
  two-spec carrier fold, KCB §4 + KMI §7.1(f), additive; no `asset` id moves and **DEFER-C is
  unmoved**), then re-run Steps 8–10*; count (ii) is KCB's work, untouched, so **KMI is not promoted**
  and would not have been on a clean pass. The walk moved **no version and no clause**: a gate
  paragraph and an Editorial changelog entry only.
  **Steps 8–10 were then re-attacked the same day, after KCB's four walks, and Step 9 REVERSES.** The
  re-attack was run for one reason: four of the seven findings those walks returned sit on **one
  axis** — *an operand deliberately kept outside a content digest, with a declared normative
  consequence and nothing carrying it*, the axis ADR-0014 named — and §2's `license`/`egress` pair is
  outside the `asset` id by exactly that design. **Step 8 holds**, and the reason separates the two
  planes: an operand outside a digest is a hazard for **decisions taken over it**, never for the
  identity the digest establishes, which is why every finding on this axis is a carrier or perimeter
  break and none is a model break. **Step 10 re-confirms MA-12** and constrains its fold — the three
  answers must land as a **named response vocabulary on KCB §4's `fetch`** (V-10's failure mode), be
  owed **per request** rather than at registration (BP-7's), and never be synthesized (ADR-0014).
  **Step 9 does not flip** → new delta **MA-13** (High, structural): §7.1(e) bullet 2 is a MUST over
  *"an asset's `egress`"*, but §2 makes the pair a **per-asserter** envelope field — unsigned, read
  off its own `prov` — while the `asset` id binds **bytes**, so two participants holding the same
  bytes hold the same id and may each assert a conformant envelope with a **different** pair, and (d)
  sources the travelling pair from *"the envelope the requesting participant already holds"*. A holder
  with only the permissive envelope satisfies bullet 1, breaches bullet 2, and **cannot discover** the
  restrictive one (no verb returns another envelope for an id; (d) rightly forbids synthesizing one),
  so MA-5's laundering hole returns through **divergence** rather than absence — with **no
  misbehaviour at any hop**, which is why §2's attribution answer, sufficient for the *downgrade* case
  the first walk declared a residual, does not reach it. The fold is **KMI-only, additive and mints no
  field**: (d) names the **serving** participant's evaluated pair as the one that travels; (e) states
  that where a holder has more than one conformant pair the **most restrictive governs** and a holder
  MUST NOT prefer its own (ADR-0013's monotone-restrictive discipline, reused as ADR-0014 reuses it
  and as KFT §4.2 already takes the most restrictive `egress` across a job's inputs); and bullet 2's
  MUST is scoped to the pairs a holder holds or has received, leaving the fail-closed default for
  **absence** unchanged. No `asset` id moves, no envelope field is added, no KGP clause moves, no
  schema twin is touched, **DEFER-C is unmoved**. Count (i) changed shape a **third** time — *fold
  MA-12 **and** MA-13, then re-run Steps 8–10 again* — and one inherited premise is corrected: count
  (i) is KMI's own as a **count** (it gates §7.1 alone) but only half KMI's as **work**, since MA-12's
  carrier belongs on KCB's verb. **All three conditions on KMI's promotion are now recorded together
  and NONE holds**: count (i) above; count (ii), the `e2e-media-transform.md` re-run, **walked the
  same day and not clean** (MT-1) and KCB's work either way; and the fabric-wide **conformance gate**,
  which fails on two documents for two reasons — **DR-4** (`kcs:kmi-otio-roundtrip` is
  `kcs:media-transform` re-titled over the same fixture) and **DR-8**/**DR-7**
  (`kcs:multi-authority` predates the 0.3.5 fold and asserts none of §2's `license`/`egress` or
  §7.1(d)(e)(f), so it must be **extended**), both downstream and unowned. This walk too moved **no
  version and no clause** — a §7.1 gate paragraph, two *Pressure test* sentences and an Editorial
  changelog entry.
  **0.3.6 (2026-09-12, patch) is the run-activity spelling arriving here**, the media half of KINP
  0.5.0's IMP-7 fold. §2's asset envelope wrote `"produced_by": "analyzer:run/1a2b"` and §6's bridge
  wrote the same id inside `src(…)`; KMI's was the **load-bearing** copy — it is why a spelling
  KINP's grammar never admitted reached a *third* spec, and why a consumer reading an asset envelope
  could not pattern-match a run activity against a KFT job id. Both now read
  `analyzer:activity:1a2b`. **Value-only**: no clause moves in §2, §3, §4 or §6, **no `asset` id
  moves** (the id hashes the bytes; `produced_by` is envelope metadata outside it), **no claim id
  moves**, and **no schema twin is touched** — `media-timeline.schema.json` profiles an OTIO
  document and models neither the §2 envelope nor a `prov` record. Nothing conformant is invalidated
  (the old spelling never was), **0.4.0 stays spent** on the EDL removal, and **all three counts are
  restated and none moves** — KMI is still not promotable. One cross-repo consequence stated rather
  than left to be found: `scenarios/e2e-worlds-to-fabric.md` carries the same example id, so a
  downstream encoding pinning the literal `analyzer:run/1a2b` needs the one-token update (ADR-0001,
  **unowned**).
  **0.3.7 (2026-09-12, patch) folds MA-12's KMI half, and it is one paragraph on purpose.** §7.1(f)
  has required the three-valued answer since 0.3.5 and **nothing carried it**; the carrier is KCB
  **§4.5** (KCB 0.5.2), and §7.1(f) now names it. KMI mints **no field, enum or envelope** for the
  answers — §7 defines *the payloads, not the pipe* — so this clause keeps the **meanings** (which is
  why §4.5 cites it rather than restating them, and why on disagreement about a meaning §7.1(f)
  governs) and states the three consequences of the split rather than leaving them to be derived one
  plane over: the answer is owed **per request**, *not held, and not expected* is **never
  synthesized** by a party that did not determine it, and silence is *not reachable* — the absence of
  an answer, never an assertion that no holder remains. §7.1(f)'s conclusion rule is unchanged in
  either direction. **Additive**: no clause of §2–§6 moves, **no `asset` id moves**, no envelope
  field, no lineage relation, media type, timeline shape or `fetch` grant changes, **no schema twin
  is touched**, and a single-store deployment behaves exactly as at 0.3.6 (a store that never
  distinguishes *not expected* from *pending* stays conformant — the fold requires only that one
  which **does** has a name its caller reads the same way). **0.4.0 stays spent** on the EDL removal;
  **DEFER-C is unmoved** and keeps its trigger — MA-12 asked that an answer be *sayable*, not that
  any store be obliged to *hold*. Extent reasoned as MA-12's own row in
  `docs/reference/federation-fold-dispositions.md`, beside the MA-1…MA-11 dispositions. **No count
  closes and none is added**: count (i) changes shape a **fourth** time — *fold **MA-13**, then
  re-run Steps 8–10* — since MA-13 stands and a fold does not close its own gate, count (ii) is
  **KCB's** work and unmoved, and the conformance gate still fails on DR-4 and DR-8/DR-7. KMI stays
  **candidate** and is not promotable.
  **Steps 8–10 were then re-run by hand the same day (2026-09-12) against KMI 0.3.7 / KCB 0.5.2, and
  count (i) does NOT close — it changes shape a fifth time.** Prose, never a replay
  (`kcs:multi-authority` now predates **three** folds — DR-8). **MA-12 does not reproduce**: §4.5's
  outcomes are named in the table that types the verb, owed per request, never synthesized, absence
  reads *pending*, §4.2f is reconciled, and §7.1(f)'s conclusion rule is preserved word for word — and
  the *set it can see* premise it rests on turns out to be **already carried**, since §7.1(b) routes
  store discovery through the registry (KCB §2/§4, §3.1) and §3.1's `incomplete[]` reports an
  incomplete one. **Step 8 holds a third time** — the digest axis was put to §7.1(a) once more and
  separates the same way (an operand outside a digest is a hazard for *decisions taken over it*, never
  for the identity the digest establishes), with one property worth recording as a strength: the
  §7.1(b)(e) fail-closed refusal lands on `refused`, which asserts **nothing** about holding, so the
  egress gate cannot be used as an oracle for it. **Step 9 does not flip — MA-13 stands, unfolded**,
  (d) and (e) byte-unchanged; and the question 0.5.2 made askable is answered *no*, correctly: §4.5
  gives MA-13 **no** route to the missing operand, because a `fetch` response disclosing a restrictive
  pair would be one holder learning another's envelope, which (d) forbids it to synthesize and no verb
  returns — so MA-13's answer stays the most-restrictive-governs rule **inside KMI**. **Step 10 does
  not flip either**, on two deltas that are **KCB's** and not this spec's: **MA-17** (High, carrier —
  §4.5(a) names four outcomes and fixes no field to read them from) and **MA-18** (Med, mis-route),
  one additive §4.5(a) edit and **unowned**. Count (i) now reads *fold **MA-13** here (queued,
  `chief/930`), and **MA-17 + MA-18** in KCB §4.5(a), then re-run Steps 8–10 again* — the half-KMI
  reading of this count holding for a **second** time: it is KMI's as a count and keeps landing on
  KCB's verb as work. Count (ii) is restated and unmoved (MT-1, KCB's), the conformance gate still
  fails on DR-4 and DR-8/DR-7, **DEFER-C is unmoved**, and **KMI stays candidate** — as it would have
  on a clean walk, since one of its two counts is not KMI's to discharge. **No version and no clause
  moved for the walk**: §1–§6, §8, §9 and §7's normative text byte-unchanged, no `asset` id moves, no
  schema twin touched; the edit is §7.1's gate paragraph, a changelog entry and a scenario section.
  **0.3.8 (2026-09-12, patch) folds MA-13 — which of two conformant policy pairs governs a serve —
  and it is the half of count (i) that genuinely is KMI's own work.** MA-5 gave §7.1(e)'s gate an
  operand; what the 2026-09-03 re-attack found is that the operand is not **singular**. §2 makes
  `license`/`egress` an ordinary envelope field — **per-asserter**, unsigned, read off its own `prov`
  — while the `asset` id binds **bytes**, so two participants holding the same bytes hold the same id
  and may each assert a **conformant** envelope carrying a different pair; (e) bullet 2 was a MUST
  over *"an asset's `egress`"* as though there were one, (d) sourced the travelling pair from the
  **requester's** copy, and a holder with only the permissive one satisfied bullet 1, breached bullet
  2 and **could not discover** the pair that would have stopped it — laundering by **divergence**
  rather than absence, with **no misbehaviour at any hop**, which is why §2's attribution answer
  (whose assertion a pair is) does not reach the question (which honest assertion **governs**). Three
  edits: **§7.1(d)** names the **serving** participant's pair *as it evaluated it under (e)* as the
  one that travels — measured, not a preference between equal sources, since the server must evaluate
  before it serves at all while the requester may hold **no** envelope whatever; **§7.1(e)** states
  that where a holder has more than one conformant pair for one `asset` id the **most restrictive
  governs**, taken **per axis** (narrowest `license` class; `local-only` over `exportable`), with a
  holder forbidden to prefer its own pair **or** the pair that permits the serve; and **(e) bullet
  2's MUST is scoped** to the pairs a holder **holds or has received** — an obligation to act on what
  it knows, never a duty to discover what it does not (no verb returns another participant's envelope
  and (d) still forbids synthesizing one). The rule is **reused, not minted**: ADR-0013's
  monotone-restrictive discipline, as ADR-0014 applies it to a federated merge and KFT §4.2 already
  applies it across a job's inputs, on the measured asymmetry that a restriction taken in error costs
  a **refused serve** (recoverable) while one missed is bytes across an authority boundary (nothing
  undoes it). Deliberately **not** written: a registry of pairs, a canonical asserter, a signature, or
  a discovery verb — each answers *whose pair is authoritative*, a different question from the one the
  break asks — and nothing **reconciles** the two assertions, both of which stay conformant and
  attributable to their own `prov`. **Patch and additive**: no field, enum or envelope minted, **no
  `asset` id moves**, no clause of §2–§6 moves, **no KGP clause or enforcement point moves** (KGP
  §7.1/§7.2 still classify and filter **records** at pack construction; these govern **bytes** at
  `fetch` time), no schema twin touched, a holder that only ever sees one pair behaves exactly as at
  0.3.7, **0.4.0 stays spent** on the EDL removal and **DEFER-C is unmoved**. Extent reasoned as
  MA-13's own row in `docs/reference/federation-fold-dispositions.md`. **No count closes and none is
  added**: count (i) becomes *re-run Steps 8–10 against text carrying **both** this fold and MA-12's*,
  **MA-17 + MA-18 stay KCB's** work on KCB's verb, count (ii) is KCB's and unmoved (MT-1 — folded at
  KCB 0.5.6/0.5.7 the same day, not reproducing, and replaced on that count by **MT-2 + MT-3**), the
  conformance gate still fails on DR-4 and DR-8/DR-7 — so **KMI stays candidate** and is not
  promotable — and the *no koine-side item of its own* reading that fold licensed lasted hours.
  **Steps 8–10 were re-run by hand the same day (2026-09-12) against KMI 0.3.8 / KCB 0.5.2 — the first
  text carrying BOTH folds — and count (i) does NOT close, for a sixth shape.** Prose, never a replay
  (`kcs:multi-authority` now predates **four** folds — DR-8). **MA-13 does not reproduce**, and the
  fold reads well under direct attack: (d) sources the travelling pair from the one party that must
  have evaluated it before serving at all; the restriction is **monotone along a chain**, since what
  travels is the pair *as evaluated under (e)* and it joins the next holder's set to be ranked again,
  so laundering-by-divergence closes **by construction** rather than by a rule about retainers; a
  holder may prefer neither its own pair nor the permissive one; bullet 2 is **meetable** where it had
  been a MUST a conformant holder could be in permanent undetectable breach of; and bullet 3's
  fail-closed absence default is byte-unchanged. **Step 8 holds a fourth time** — the digest axis
  separates the same way, two holders disagreeing about what *governs* an asset still agreeing about
  **which** asset it is — and **Step 10 is unchanged**, MA-17 and MA-18 unfolded and **KCB's**, with
  one cross-check recorded (a serve refused under a foreign or composed pair answers `refused` like
  any other gate refusal, so the divergence rule opens no new KCB delta). **Step 9 half-flips**, on
  the perimeter of the fold's own sentence, and both findings are **KMI's own**: **MA-20** (High,
  carrier) — (d) permits the pair to accompany a replicated copy and fixes **no shape, field, envelope
  or attribution** for it in transit, while §2 defines the pair's *meaning* by its carrier (*asserted
  by whoever asserted the envelope, read off its `prov`*), so what arrives is a §2 field **outside a
  §2 envelope**: two conformant stores put it in different places and neither reads the other (MA-17's
  failure on this plane, and worse — §4.5 at least names the *values*), the receiver cannot attribute
  what it gets, and the one thing that would carry attribution, the envelope with its `prov`, is what
  (d)'s narrowness excludes; because bullet 3 fails **closed**, an unread pair is heard as **no pair**
  and the failure is **silent**. It reproduces with **two stores, one authority and one pair**. And
  **MA-19** (Med-High, collision) — (e)'s **per-axis** most-restrictive reading composes, on
  cross-cutting divergence, a pair **no participant asserted**, which (d) then carries: against (d)'s
  MUST NOT synthesize and against the justification that makes the carve-out safe (*not synthesized …
  read off an envelope a participant asserted*; *passing on an assertion, not making one*). Fail-safe,
  so nothing leaks — what it costs is (e)'s own asymmetry argument, since a composed pair has no
  holding domain to ask and no asserters to reconcile, and composed at each hop it **ratchets**:
  tightening only, attributable to nobody, relaxable by nobody. Both are **one additive, KMI-only
  §7.1(d) edit**, and the answer is one this repo already decided — **ADR-0014** merges
  **attributions, never contents**: carry the **set** of attributed pairs, let (e) compose over it to
  decide *this serve*, and keep the composition a **derived governing value** rather than the thing
  that travels; 0.3.8 reused that ADR's second half (monotone-restrictive, from ADR-0013) and not its
  first. So count (i) takes its **sixth** shape — *fold **MA-19 + MA-20** here and **MA-17 + MA-18** in
  KCB §4.5(a), then re-run Steps 8–10 again* — all four **unowned**, the half-KMI reading holding a
  **third** time and now symmetric (one KMI-only edit, one KCB-only edit, neither closing the count
  alone). **KCB count (vi) is deliberately not re-answered and does not move** (§4.5 is byte-unchanged
  since its own walk; re-attacking it would be a replay). Count (ii) is restated and unmoved (MT-1,
  KCB's), the conformance gate still fails on DR-4 (DR-8 closed 2026-09-12), **DEFER-C is unmoved**, and **KMI
  stays candidate** — as it would have on a clean walk. MA-20 is the **sixth** finding in this repo on
  the *rule with a declared normative consequence and nothing that carries it* axis (after MA-8, V-10,
  BP-7, ADR-0014's marking and MA-17) and the **second consecutive one** to land on a fold written to
  close an earlier finding; MA-19 is MA-15's rarer shape, a **collision between two clauses of one
  fold**. **No version and no clause moved for the walk**: §1–§6, §8, §9 and every normative clause of
  §7 byte-unchanged, no `asset` id moves, no schema twin touched; the edit is §7.1's gate paragraph, a
  changelog entry and a scenario section.
- `specs/conformance-scenario.md` — KCS 0.6.1, **candidate** (**0.6.1**, 2026-12-26: five readings two runners could take apart are settled in §4 and §5.1; not yet re-read. **0.6.0**, 2026-12-25: §4 names a report's members and its two addresses, the report id
  and the outcome digest, over RFC 8785 bytes. 0.5.0, 2026-12-24: §3.1's `validate` step checks a supplied artefact with no
  second party, INT-11; §5.2 gives `structure_matches` a named list of invariants, which folds delta R, and the re-validation walked clean on 2026-12-25. The encoding is downstream. Added the same day and read by critics only, never run: a report's pins, its entry per assertion with the
  clause it tests, the reduced report, what a failed step does (§4), what `completes` tests (§5), and the gate-decision record, §9(j), for GOV-1…3). Declarative, replayable scenarios
  driving participants over their real MCP/A2A connections; cross-plane assertion vocabulary.
  The 0.3.0 determinism fold adds `structure_matches(a, b)` and requires generated-output
  scenarios to assert stable structure/invariants rather than exact bytes/content; §7.1 and §7.3
  remained open until 2026-12-25. Its single count — a re-validation of that fold against
  `scenarios/kcs-format-stress.md` — was **walked by hand on 2026-09-03 and did NOT close**. The walk
  states per delta which evidence carried it, deliberately: **M/N/O** and the assertion half of **P**
  lean on the 2026-08-24 run of `kcs:format-stress`, while **Q** in full, the firing half of **P** and
  every replayed delta's clause were **hand-read** — Q by necessity, since **DR-10** leaves the runner
  without the predicate. The regression set flips (**P** with one declared residual: no run has ever
  exceeded a `timeout_ms`, so §4's fails-liveness path is unexercised — a suite-coverage gap, not a
  delta). **Q half-flips**: byte equality is forbidden normatively, but `structure_matches` entered
  the fixed core with *only* that negative constraint and its **comparison basis is fixed nowhere** —
  no slot in §2/§3 where a scenario declares which invariants must match (the signature is fixed at
  two operands), no plane clause behind the *Determinism/invariants* group where every other §5
  predicate delegates to one, and two operands that are `asset` ids, i.e. hashes of
  deliberately-differing bytes. Two conformant runners may return different verdicts for one document
  and §4's content-addressed report hides the divergence → new blocking delta **R**. **KCS stays
  0.3.0 candidate; no version and no clause moved** (§2/§2.1/§3/§4/§5 byte-unchanged — a
  read-and-confirm pass, not a fold; the edit is a *Pressure test* record, a §7.2 evidence note and a
  changelog entry). The count **changed shape**: from *re-validate the fold* to **fold R — fix the
  basis in §5 by delegating it to named clauses one plane over, or give §2/§3 a declaration slot —
  then re-validate again**, a normal minor revision gated by a pressure test, and **unowned**. It is
  deliberately *not* §7.1 (that escape hatch is for predicates §5 cannot express; R is one it *does*
  express with an open basis) and §7.2 is **not reopened** — the fold is incomplete, its clause
  stands. **DR-10 is now two things**: as a *qualification* on this count it is **discharged** (a
  hand-walk did what a replay could not, and R is what was under it — a replay could not have found R
  even with the predicate implemented, one runner being internally consistent); as a *drift* it is
  untouched and stays **downstream and unowned** under ADR-0001, and must not be closed by editing the
  console's vocabulary from this repo. When KCS does promote it is under the **ordinary,
  conformance-gated** rule, not 0.2.0's grandfathering — that clause does not survive a demotion, and
  the artefact debt it covered was paid 2026-08-19.
  **0.4.0 (2026-09-12, minor) adds §9, the exchange record** — the emitted-telemetry shape a
  participant in the console role has been shipping and this format had never specified, while §5's
  `cost_within_ceiling` / `tier_resolved` / `refused` were being asserted downstream **over frames
  carrying it**. Gated by a **dated prior-art sweep** (`docs/reference/kcs-telemetry-prior-art.md`,
  2026-09-12, a *first* reading — no koine spec had cited this prior art) under ADR-0006/ADR-0010:
  the verdict splits, **correlation profiled by reference** (W3C Trace Context **Level 1**,
  Recommendation 2021-11-23, now a ✅ row in `docs/reference/upstream-standards.md`) and the other
  eight of eleven facts **minted**, with **OpenTelemetry resembled, not adopted** (no pin) and
  CloudEvents dismissed with a re-open trigger. **Emission is OPTIONAL in a NORMATIVE clause** — a
  participant that emits nothing is fully conformant (KCB §4.3g's rule on this plane), measured
  rather than polite, since OTel's SDK makes a `DROP` sampling decision conformant — so **an absent
  record asserts nothing** (KCB §4.5(c), §4.2b, KMI §2, KMI §7.1's reading). Two reconciliations are
  **answered rather than inherited** from the implementation: **spend denominates its unit** (an
  amount with no unit is *not evidence* for `cost_within_ceiling`, reading *unstated* and never
  *within* — KCB §5's refusal-for-want-of-a-unit, MA-6), and **`status` is a CLOSED enum**
  (`ok`/`refused`/`failed`/`unknown`, detail only beside the two negative tokens — OTel's `Status`
  rule; free-form documented and closed consumed is delta **R**'s defect on a field). The **carrier
  is named**: a record is an entry in §4's observation log discriminated by `kind: "exchange"`, and
  the one carrier KCS does not own is stated as *not specified here* (KCB §4.2d's single channel,
  §7.3g's single vocabulary) — §9 declines to be the **ninth** finding on ADR-0014's axis. It mints
  nothing a sibling defines and disambiguates the **three axes called *tier*** (`tier` is the
  **provenance trust tier**, never KGP §5's dialect tier and never KCB's `free`/`paid` price tier).
  Additive at every existing surface (§2/§2.1/§3/§4/§5 unchanged by this half, no step/field/binding,
  **no schema twin** — KCS has none for §2 either), minor because §9 is new normative surface.
  **The other half of the same publication is §5.1, the evidence-precedence rule, and it is the half
  that could not stay informative.** §9 fixes what a record *says*; §5.1 fixes what it is *worth*
  when a step carries **both** an emitted record and an outcome the runner observed itself — the
  three predicates decidable off either being `tier_resolved`, `cost_within_ceiling` and `refused`,
  the same three already asserted downstream over frames of that shape. Left unsaid, two conformant
  runners resolving one disagreement differently produce **different conformance reports from one
  run**: delta **R**'s defect moved from the *comparison* axis onto the *evidence* axis. §5.1 states
  the property it exists to guarantee **first** (two conformant runners, one run, the same verdict
  per predicate) and then makes it true in four clauses: **(a)** a direct observation **outranks** an
  attributed record, **always**, the reverse being forbidden — §9(a)'s own argument followed through,
  since a droppable document is a *declaration* and never a *measurement*, and evidence a subject can
  author by choosing what to emit is not evidence; **(b)** binding **precedes** comparison, on the
  facts §9(b) states and **never** on timing proximity or log adjacency, because two runners binding
  different records diverge before the ordering is reached; **(c)** four cases in a table a runner
  implements directly; **(d)** a disagreement **fails the assertion and is reported with both
  readings**, each named by evidence kind and, for a record, by its emitter's KINP id — the ordering
  fixes which account a runner reports as its own finding and does not make a contradiction go away,
  and since §4's report is **content-addressed** a silently resolved divergence is not merely
  invisible but *reproducibly* invisible, which is exactly how R's divergence hides. **No new report
  verdict** (a disagreement is a fail), and **(e)** fixes what a disagreement *is*: on the
  predicate's own fact and never the record as a whole, an **absence is never a disagreement** (an
  unstated `tier`, an absent ceiling, an un-denominated amount may not be defaulted into a
  comparison), and two emitting parties leave a runner holding **two attributions it merges
  nothing** from (ADR-0014 on this plane). **Minor on the nose rather than by courtesy**: §5.1
  **changes how three existing §5 predicates evaluate** — a predicate with **neither** an observation
  nor a bound record now **fails**, closing the reading under which a `cost_within_ceiling` passed
  because nothing refused the `invoke`, which is the fail-open inversion KCB §4.4c and KMI §7.1 refuse
  by name — so it is not a patch. Everything else is additive: **no predicate added, removed or
  re-signatured**, no step/field/participant entry/binding/report verdict minted, and a 0.3.0
  scenario runs identically against participants that emit nothing. It makes **§7 question 1 larger
  rather than smaller**, which is the opposite of what a fold usually does: a **name** check cannot
  see an evidence rule, so two runners may agree on every predicate name and still return different
  reports — the rule appears nowhere in a scenario document (§2 declares a `kcs_version` and no
  evidence profile, and §5.1 adds no field to change that), so the runner-side declaration that
  question contemplates would have to cover the vocabulary version **and** the evidence rule.
  **KCS stays candidate and this closes nothing**: delta **R** untouched and unowned — R is a
  *comparison* basis and §5.1 an *evidence* basis, and supplying one supplies nothing to the other —
  **DR-10** still downstream, and the downstream re-write against the folded text is the
  implementer's. Both sections are recorded in *Pressure test* as **published, not exercised**, and
  §5.1 is the sharper case: it is a rule about divergence **between two runners** and the fabric has
  one, so a green run from that runner is internally consistent by construction and cannot falsify
  it — the same property that made delta R unfindable by replay. What would exercise it is a leg
  putting a record and an observation in disagreement **on purpose**, and no document in
  `scenarios/` does.
- `specs/fine-tuning.md` — KFT 0.9.2, **candidate** (**0.9.2**, 2026-12-26: a model pins its run on its `derived_from` link, `spent_units` is the charge, previews inherit the run's policy; count (ii) is open until it is walked. **0.9.1**, 2026-12-25: `hyperparams.dpo.beta`, and `objective` in the terminal event and the
  record. **0.9.0**, 2026-12-25, minor, folds FT-W, FT-X, FT-Y and AU-1…AU-6:
  a silent envelope is `local-only`, a run's record lists its checkpoints, paired rows name their members; walked the
  same day, all three counts close; the encodings predate it. §3.1 says what an unpinned adaptation means and §5.3 how an artifact of several files
  is one asset; §11 has no open question. ratified 2026-07-23 on two pressure passes:
  `scenarios/e2e-finetune.md` → FT-A…H, `scenarios/e2e-finetune-multimodal.md` → FT-I…L; a **third**
  pass, `scenarios/e2e-producer-exhaust-finetune.md`, then pressure-tested a *producing application's*
  training exhaust arriving via ADR-0008 and found the §4 **intake** incomplete — FT-M `dataset.records[]`
  for a training-record JSONL as a KMI asset (`application/vnd.koine.dataset+jsonl`), FT-N `egress` on
  the `dataset-jsonl-header` (the gate MUST NOT infer it from the trust tier), FT-O one header per
  record file, FT-P `recordCount` so FT-E's before-you-fetch estimate survives, FT-Q doc cleanup. The
  0.4.0 fold is strictly **additive** — 0.3.0 manifests/headers stay valid and the gate's behavior is
  unchanged — but it touches a ratified normative surface, so status returns to candidate pending
  owner re-ratification; that scenario's *Re-validation — KFT 0.4.0* walks it clean.) Fine-tuning is
  **multi-provider** — a general
  trainer plus specialized providers, routed by the registry — and is a *profile* composing the
  four planes (no fifth plane): the `finetune` KCB capability + job manifest, KGP-egress-gated
  cloud/local placement (§4.2, operationalizes KGP §7.2's "training set" clause),
  models-as-KINP-entities + weights/exports-as-KMI-lineage (§5), training-telemetry metric
  stream (§6). Machine-readable twin `schemas/finetune-job.schema.json` lives here; validators
  live downstream (ADR-0001). Runtime work (trainers, provider adapters, bus clients) is
  recorded as downstream follow-ups (§9), not built in koine. §11.5's capability-versioning
  inheritance is **resolved** by ADR-0009 / KCB §7 and is now an informative pointer — a finetuned
  model's pinned `kft_version` is an *archival pin* (KCB §7.4), so no KFT clause changed and the
  version does not move.
  0.5.0 **stops restating what is already standardized** and says louder what is left, additively and
  with **§4's admission behavior byte-unchanged** (FT-A…FT-Q untouched, 0.4.0 manifests still
  conformant). Three adoptions **by reference**, each with a three-row seam table: **MLCommons
  Croissant v1.1** for dataset description (§4.1.1, reached by the optional `dataset.descriptor[]`),
  **KitOps / ModelPack** for weights packaging (§5.3.1 — `model.parts[].type` already covers LoRA, so
  KFT mints no layout and every KMI lineage obligation stays KFT's), and the Hugging Face
  **`base_model` / `base_model_relation`** convention for published lineage (§5.1.1 — a *projection*
  of §5.1's KINP relations, with *omit, never invent* when the base has no Hub coordinate). A fourth
  standard is **resembled, not adopted**: §3.2 records **Kubeflow `TrainJob`**
  (`trainer.kubeflow.org/v1alpha1`) as the dataset-and-model-by-reference precedent with a field-by-field
  correspondence, plus the optional `base_model_descriptor[]` and the NORMATIVE *a descriptor is never
  an admission input* rule — a **shape, not a scope**, since TrainJob has no license, egress,
  trust-tier or budget field anywhere. §1.1 collects the **four defensible claims** (objective ×
  adaptation taxonomy, egress-gated placement, graded refusal routing, cross-provider portability),
  each with the reason nothing else holds it; its `method` decomposition exposes one enum carrying both
  axes, recorded as §11.6 (fix is an additive optional field, never a change to `method` or FT-F).
  The fourth claim becomes an **artefact**: NORMATIVE **§3.3** maps a job onto **Axolotl,
  LLaMA-Factory, TRL and the OpenAI FT API** — three dispositions per field (mapped / carried out of
  band / **refused**), an exhaustive gating set that MUST be refused rather than silently dropped, a
  required conversion record on the PROV activity, and four normative consequences (no `local-only`
  job to a managed cloud target; an unexpressible adaptation axis is a refusal, not a substitution; a
  KCS `eval[]` is never demoted to a validation file; a target's silence is never `exportable`).
  **torchtune** is import-only legacy (wound down, v0.6.1 2025-04-07) — never an emit target or an
  engine-ladder backend. **§8.1** grades refusals (`invalid`/`incompatible`/`out-of-envelope`/
  `unsatisfiable-here`/`refused-policy`/`over-budget`) with a SHOULD-level `route_to[]` of resolvable
  addresses that MUST NOT breach the gate just enforced. Conversion conformance is the **round-trip**
  (§3.3.4) so no schema is minted; fixtures are a §9.1 downstream follow-up (ADR-0001). The four
  KFT rows of `docs/reference/upstream-standards.md` plus five §3.3 target rows are pinned. Status stays
  candidate on the same restated gate — the owner's re-run of `e2e-producer-exhaust-finetune.md`'s
  *Re-validation — KFT 0.4.0* — with §3.3/§8.1 recorded as new normative surface no pass has
  exercised, not as a second gate.
  0.6.0 folds the **focused** pressure leg `scenarios/kft-resume-checkpoint.md` (FT-R…FT-V), which
  attacked **§11 open question 3 alone** and split its two claims. **Warm start needed no new
  surface**: a prior finetuned model is a KINP `model` entity, so `base_model` already takes it and
  §5 lineage / §5.4 inheritance / §5.1.1 publication compose transitively. **Resumption did not
  carry** and is folded: NORMATIVE **§3.4** adds the optional top-level `resume`
  `{checkpoint, of_job, at_step}` — a pinned input (it enters §5.2's `used[]`, so FT-C's anchor keeps
  determining the run), the **only** slot for a resume ref (one carried in the permissive
  `hyperparams`, which no gate reads, is refused `invalid`), and **never corpus** (it gates without
  being priced). **§4.2** takes the effective egress over `{data ∪ base ∪ resume.checkpoint}` and
  **§4.3** puts it in the union license/tier, closing the continued-pre-training hole; **§5.4** binds
  a checkpoint's class **at publication** rather than at completion (that hole existed independently
  of resume, on the §6 `subscribe` stream); **§5.2** makes a continuation leg a **new** activity
  linked by the new core relation **`continues`** in `registry/relations.tsv` (distinct from
  `retrains` = re-train-from-scratch and `supersedes` = replaces); **§6** keeps `job+step` idempotency
  sound, counts `step` from the root leg so legs overlap deliberately, adds the NORMATIVE curve-**join
  rule** (order by the chain, later leg wins on an overlap) and an optional non-authoritative
  `attempt`; **§7** estimates the **remainder** with `at_step` verified against the prior leg's
  provenance, checked against the ceiling **net of cumulative `spent_units` across the chain**.
  §3.3.1's gating set and §3.3.2 (two rows + a fifth normative consequence) follow. §11.3 is marked
  **resolved in place** — numbering deliberately unshifted, like §11.5 — and §11.1/§11.2/§11.4/§11.6
  stay open. Strictly additive (a cold job with no `resume` is admitted and refused on exactly the
  inputs it was before, and `resume` is not `required`), adopts no new external standard, and adds no
  plane, artifact kind, media type, or KCB verb. It **does** add a **second** gate: a re-run of that
  leg against the folded text, alongside the restated-and-unmoved *Re-validation — KFT 0.4.0* re-run.
  0.7.0 (**minor**) adds **two `modality` tokens** to §3.1 — `text-to-audio` and `audio-to-audio` —
  over the **existing** `media(audio)` plane, verified in four independent places in KMI (§2's IANA
  `media_type`, §2's `probe` audio stream, **§6's own worked port example `media_types:
  ["audio/wav"]`**, §8's Audio-producer role) rather than asserted. `text-to-audio` is the third
  `text-to-image`/`text-to-video` diffusion row (`lora|full`; TTS rides it, deliberately not a sixth
  row — splitting later is cheap, unsplitting impossible). `audio-to-audio` is a **decided**, not a
  symmetric, row: the case against it (it is a filter, and KMI §6 already types `audio/wav →
  audio/wav`) fails because the enum is not generation-only, because §6 types an **invocation** where
  §3.1 types a **training target**, and because with no token a voice-conversion job must declare
  `text-to-audio` — making **FT-F**'s admission check validate a false declaration. It lands on **its
  own axes** (`typical_base` is small task-specific architectures — RVC, so-vits-svc, Demucs — not
  foundation models, so `full` leads its method ordering; corpus is paired asset↔asset with **no
  caption side**). **No clause of §4 moves** — checked, not inferred: both sides of a pair are
  `dataset.media[]` entries already inside §4.2's most-restrictive union and §4.3's — and **no plane,
  artifact kind, media type, KCB verb, or `registry/media-types.tsv` row** is added (`audio/wav` is
  IANA's, as `video/mp4` is; the commissioning framing that KMI "lists `audio/*` in its media types"
  is corrected on the record). Minor because §3.1's table is surface a reader implements against and
  two new admissible tokens widen what a conformant provider must recognise. A **forward
  declaration** with named consumers — formant (both rows; its `KftModality` must mirror this enum
  verbatim), lugh (`audio-to-audio` especially — `personal`/`local-only` recordings route to local
  compute by §4.2), agora (both, the all-`exportable` FT-F case). **No third gate**: both gates are
  restated and neither moves, but no pass walks an audio job, so the two tokens are recorded as
  **unexercised vocabulary** the way §3.3/§8.1 already are. Landed in all **four** statements of the
  vocabulary — `registry/enums/modality.tsv`, §3.1's table, `schemas/finetune-job.schema.json`'s
  `properties.modality.enum`, and `registry/README.md`'s prose bullet, the fourth being the one **no
  guard checks**. Record: `docs/reference/generative-audio-modalities.md`.
  **Gate (i) was executed on 2026-09-03 and did NOT close.** The FT-M…FT-Q producer-exhaust intake
  fold — open since 0.4.0, restated three times, never run — was walked by hand against 0.7.0 as
  published *and against the plane text those clauses cite today*. **FT-M/FT-O/FT-P/FT-Q flip** and
  Steps 1/6/7 hold, confirming the fold's additivity by execution rather than by reading; **FT-N
  half-flips** → new delta **FT-W**. §4.2's normative half is intact (the gate reads the header, never
  the `tier`), but the sentence carrying it calls the header *the only descriptor available at
  admission*, and **KMI 0.3.5's MA-5 made that false** — a `dataset.records[]` file is a KMI asset whose
  §2 envelope may now carry its own `egress`, no clause ranks the two carriers, a permissive envelope
  lets KMI §7.1(e) replicate out of the domain a corpus §4.2 pinned `local-only`, and the two absence
  defaults are **opposite** (`exportable` here, fail-closed there), so a job declaring `egress` nowhere
  is admitted and then fails at the fetch, after placement and around FT-J. Count (i) changes shape to
  **fold FT-W in §4.1/§4.2 (additive, one spec — KMI needs no change), then re-run**; gate (ii) is
  restated and does not move. The walk moved **no version and no clause** (§3/§4/§5/§7 and the schemas
  byte-unchanged; the edit is a scenario section, two gate paragraphs and a changelog entry). It also
  found the header's **re-check trigger fired three times unpulled** — KINP 0.2.x→0.4.0, KCB
  0.4.x→0.5.0, KCS 0.2.x→0.3.0, all 2026-08-26 — a precondition on the status transition that
  `chief/71` closed on 2026-08-13 and that has reopened, **not** a third gate. It has since fired a
  **fourth** time, on 2026-09-12: **KGP 0.5.x→0.6.x**, the argument-type fold, a minor bump in the
  plane §4 cites most directly (§4 → KGP §7/§7.2) — so four of five pins are stale. Recorded here
  and in `ROADMAP.md`, deliberately **not** fixed in the KFT header: re-pinning is KFT's own edit
  under its own gates, and a silent pin bump would be the drift the trigger exists to surface. Record:
  `scenarios/e2e-producer-exhaust-finetune.md` § *Re-run — the FT-M…FT-Q intake fold walked against
  KFT 0.7.0 (2026-09-03)*.
  **Gate (ii) was walked the same day and did NOT close either.** The six sections 0.6.0 changed —
  §3.4/§4.2/§4.3/§5.4/§6/§7 — were read **cold** against `resume`-carrying jobs, by hand, with **no
  replay available** — *corrected 2026-09-03: one **was** available and green; see the artefact
  paragraph at the end of this bullet* — **FT-R/FT-T/FT-V flip** (the `resume` slot
  and its schema twin; `continues` registered with the right signature; the remainder estimate against
  a chain-cumulative ceiling) and Steps 1/7 hold, so **the fold's model was never in question — its
  perimeter was.** Both breaks come from folds that landed *later on 2026-08-26* than KFT 0.6.0
  (`49e63e6`). **FT-S half-flips → FT-X** (High): the `hyperparams` bypass is closed twice over, but
  §4.2/§4.3 read the checkpoint's class off the **KMI §2 envelope** (MA-5, `7ee8da0`) and state no rule
  for a **silent** one — reachable by resuming a 0.5.0-era run or by holding bytes replicated without
  an envelope (KMI §7.1(d)) — and the two planes state **opposite** absence defaults (§4.2's nearest is
  KGP §7.2's fail-open `exportable`; KMI §2 says *absent is not `exportable`* and §7.1(e) fails closed),
  so the FT-S breach returns through the **carrier** rather than the slot, in-domain, where KMI §7.1(e)
  never sees it. Same plane fold as FT-W and a different failure — FT-W is a two-carrier *ranking*
  problem, FT-X a one-carrier *absence* problem — so fold both in one §4.2/§4.3 edit. **FT-U half-flips
  → FT-Y** (High): the `job+step` collision is gone and the join rule is right, but §3.4's REQUIRED
  `checkpoint`/`at_step` live **only** on §6's telemetry stream (§5.2 does not carry them; `generated[]`
  is written at completion, which an interrupted leg never reaches), and **KCB §4.2b** (`7c82abc`) then
  made that stream sheddable on a losslessness argument stated for *KGP payloads* — which a telemetry
  event is not — while §4.2c's recovery operand is typed to a KGP pack id and has no admissible value
  here; §7's *MUST verify `at_step`* therefore has no durable source. Fold: §5.2 records the last
  published checkpoint id + step per leg (including a `failed` leg), §6 makes a checkpoint-bearing event
  non-sheddable. **One clause was rescued rather than broken**, recorded because nothing else records
  it: §5.4's *"carries them on its KMI envelope"* named a slot KMI §2 did not have until MA-5 landed
  hours later. Count (ii) changes shape to **fold FT-X and FT-Y (additive, KFT-only), then re-run**;
  gate (i) is restated and **does not move**, its independence walked rather than inherited (`resume` is
  absent from the schema's top-level `required` and every resume clause opens *"Where the job carries
  `resume`"*; §5.4's bind-at-publication is the one cold-run obligation 0.6.0 added and it is
  output-side, downstream of admission). The walk moved **no version and no clause** (§2–§7, the schema
  and `registry/relations.tsv` byte-unchanged; the edit is a scenario section, a gate paragraph and a
  changelog entry). **The artefact gate is met — DR-11 is CLOSED, and it changes nothing.** Re-verified 2026-09-03 by
  **running** the downstream gates at `agora` `main` = `c971fc2`: `coverage.test.ts` 3 passed
  (`KOINE_SCENARIOS.length === 12`, set-equal to `scenarios/*.md`, 0 skipped), `evidence.test.ts` 13
  passed with the artifact current at `sha256-eb8fdc9c…36dd5`. `console/src/kcs/scenarios/resume-checkpoint.ts`
  has existed since `agora` `378fd3c`, 2026-08-26 12:30:18 — **forty-nine minutes** after the koine
  document recording it as missing was last written — and ran **`green`** / `partial-live`. That green
  sits over the not-clean hand-walk above and is **DR-7/DR-8's hazard on a third spec**: the encoding
  asserts only folded clauses, leaves FT-T/FT-U/FT-V's properties explicitly unasserted for want of a
  KCS §5 predicate, and reaches neither FT-X nor FT-Y, which are perimeter breaks in KMI §2 and KCB
  §4.2. **KFT is not promotable**, and the reason is entirely koine-side and unowned: three additive
  KFT-only folds (FT-W + FT-X in one §4.1/§4.2/§4.3 edit, FT-Y in §5.2/§6), then two re-runs, plus the
  reopened dependency-pin precondition on the header. The **audio** rows were re-checked the same day
  at named shas — four of `generative-audio-modalities-downstream.md`'s six findings are discharged
  downstream (formant's verbatim mirror + `KFT_VERSION 0.7.0`; agora's vendored enum and
  `out-of-envelope` refusal), AUD-4 is open under lugh's dated ADR-0007 deferral, and **AUD-6 — no pass
  walks an audio job — is koine's own, and since 2026-09-11 it has a row**. The sharper reading is
  that this was never simply missing: `generative-audio-modalities.md` *declined* the modality row
  and wrote down its own reversal trigger — **the first consumer that asks for it** — and that
  trigger has since fired without anything here noticing. Records:
  `docs/reference/kcs-encoding-gate-verification.md` §6.4 and
  `docs/reference/generative-audio-modalities-downstream.md` §8.
  Record: `scenarios/kft-resume-checkpoint.md` § *Re-run — the FT-R…FT-V resumption
  fold walked against KFT 0.7.0 (2026-09-03)*.
  **0.7.1 (2026-09-12, patch) is the run-activity spelling arriving here**, the other half of KINP
  0.5.0's IMP-7 fold. KFT carried the *second* non-conformant spelling —
  `orchestrator:activity:ft-run/9f2a`, kind segment right and solidus outside `<local-id>`'s charset
  — in §3's `job`, §3.4's `resume.of_job`, §5.2's worked PROV activity, §6's telemetry event and
  `schemas/finetune-job.schema.json`'s `kinpId` description; all five now read
  `orchestrator:activity:ft-run.9f2a`, with the golden fixture moved too (`job`, `resume.of_job`,
  and a third occurrence the obvious grep misses — `dataset.knowledge[].provenance.run`,
  `analyzer:activity:gen-run.7c1a`). Not cosmetic: §5.2 makes `job` the run's PROV activity and
  **FT-C**'s reproducibility anchor, §6's `of_job` is what makes a continuation leg attributable,
  and §3.4's `resume` names a prior leg **by that id**. The `kinpId` **pattern is deliberately not
  tightened** to §3.1's charset and the reason is on the record: a KINP id may be world-scoped
  (`worldsim:world:alderforest:ent:npc-renaud`), so the third group must stay permissive or the
  schema would reject ids §3.1 admits; enforcing the full grammar would have to model the kind enum
  and world scoping together, which is a **KINP-side** artifact and is not opened. **Value-only** —
  no clause of §3–§8 moves, `registry/enums/modality.tsv` and `registry/relations.tsv` are
  byte-unchanged, nothing conformant is invalidated — **both gates are restated and neither moves**
  (FT-W; FT-X/FT-Y), and no third is added. The header's **re-check trigger has fired again and is
  again recorded rather than pulled**: the KINP pin reads `0.2.x` and KINP is now **0.5.0** (the
  2026-09-03 walk recorded 0.4.0), alongside KGP's `0.5.x`→**0.6.0**; re-pinning obliges re-reading
  every in-body cross-plane citation and is a **precondition on the status transition**, so doing it
  silently inside an example correction would be the drift the trigger exists to surface. Same
  cross-repo consequence as KMI's: `scenarios/kft-resume-checkpoint.md` carries the literal
  `ft-run/7c3d`, and a downstream encoding pinning it needs the one-token update (**unowned**).
  **0.8.0 (2026-09-12, minor) mints the third audio row — `audio-text-to-text` — and it is koine
  answering its own published trigger.** `docs/reference/generative-audio-modalities.md` §4 declined
  an audio-*understanding* row at 0.7.0 **in terms** (*"not minted here because nothing has asked for
  it … the trigger: the first consumer that does"*), and a **specialized `finetune` provider role**
  asked for it in a proposal dated **2026-08-25** — this token, at `lora`/`qlora`, `sft` deliberately
  not requested. The reading is recorded in **§7 of the document that declined the row**, with the
  landing in §7.6: the trigger's three clauses each read false-now/met, and what it does **not** say
  is recorded too, so the bar is not raised retroactively — §5 contracts *ahead of* providers, so the
  probe, processor, memory profile and committed Apache-2.0 base are **corroboration, not the
  qualification**. A fired trigger says *when* to decide, not *what*, so the row was then put through
  §3.1's own columns: no new plane (`knowledge + media (KMI audio)`, the `image-/video-text-to-text`
  pairing); distinguishable from both sibling families on *Data-plane port* and from the two audio
  rows on the thing `modality` names (this run adapts a model to **emit text**); and without it an
  audio-understanding job must declare `text-to-audio` — false **and reversed** — making **FT-F**
  validate a false declaration, or is refused `unknown-modality` at the **vocabulary** gate, which
  runs before placement, base anchor and probe, so it blocks an **arm** rather than a combination.
  **No clause of §4 moves**, checked against §4's text per AU-2's lesson: its paired **asset + text**
  corpus is exactly §4.1's **FT-I** shape, the side of §4.1 that *carries* — with the one consequence
  stated rather than left to be found, that FT-I's bullet **enumerates** its members, so **AU-1's
  fold widens from two rows to three** (same sentence, same defect, **no new delta**; AU-3 does not
  widen, the new port being discriminable). **The grain was the real question** — closed, additive,
  tokens **immutable once published**, so minting is cheap and unminting impossible — decided as
  **one** token over transcription/captioning/audio-QA, the grain `image-text-to-text` and
  `text-to-audio` already use, with the split condition stated (a provider whose admission check must
  accept a `method` or a base for one and refuse it for another). Landed in **all four statements**
  of the vocabulary — `registry/enums/modality.tsv` (8 rows), §3.1's table, the inline enum in
  `schemas/finetune-job.schema.json` (8 tokens), and `registry/README.md`'s prose bullet, the one
  **no guard checks** — **appended, never inserted**, because the four are equal *including order*
  and a mirror may index positionally; `registry/entity-types.tsv`'s `refinement_enum` is a **path**
  and was checked rather than edited, and `registry/media-types.tsv` does not move. **Minor** because
  §3.1's table is surface a reader implements against and a new admissible token widens what a
  conformant provider must recognise, **additive** (nothing conformant at 0.7.x stops conforming),
  and the status does not move. **No count closes and none is added**: the row is **unexercised
  vocabulary** the way 0.7.0's two were, and it re-enters validation on `scenarios/kft-audio-modalities.md`,
  which **reserved the slot in advance** — so KFT's third condition **widens in scope** rather than
  gaining a fourth, and counts (i) (FT-W) and (ii) (FT-X/FT-Y) are restated and neither moves. The
  header's stale-pin trigger is **again recorded rather than pulled** (re-pinning is a precondition
  on the *status transition* and obliges re-reading every cross-plane citation; doing it inside a
  vocabulary fold would be the drift the trigger exists to surface). The mirrors are told in §10 of
  `docs/reference/generative-audio-modalities-downstream.md` — a validator on the 7-token enum
  refuses a **conformant** 8-token job `invalid` (terminal) instead of `out-of-envelope`, which is
  AUD-5's failure mode — and **AUD-6 stays open for this row alone**: it is *published*, not
  *exercised*. The leg's encoding landed downstream the same day (**DR-14**, closed), asserts none of
  AU-1…AU-6 and does not walk this row.
  **0.8.1 (2026-12-24, patch) fixes id kinds and re-pins the header.** A model is `<ns>:ent:…` (type `model` on
  its record), a provider `<ns>:agent:…`, a pack its bare `pack_id`, a Hub anchor `hf:ent:…` (KINP §4.4), an
  `eval[]` entry `kcs:<name>`; the earlier spellings are read until **KFT 0.10.0**. All five pins are current and
  the cited sections were re-read, so the precondition the paragraphs above record as reopened is **met**
  until the next minor bump of a pinned plane. No count closes: FT-W, FT-X, FT-Y and AU-1…AU-6 stand.
- `registry/` — shared **agnostic** vocabularies only: `relations.tsv` (core, **binary** relations
  only) + `relations/cinematography.tsv` (cine:) + `relations/media.tsv` (media:) +
  `relations/social.tsv` (soc:) + `relations/eval.tsv` (eval: — **added 2026-09-12**, two
  `grounding-only` rows, `eval:evaluated_by` and `eval:verdict_of`, typed `id|id` at every
  position; the proposal, the ACCEPT verdict and the **no-score boundary** with its reconsideration
  trigger are `docs/reference/eval-relation-domain.md`, and the landing moved **no clause, no
  version and no claim id** — a registry addition by PR is the mechanism working), plus
  `entity-types.tsv`, `media-types.tsv`, `equivalents.tsv` (nearest SKOS/PROV/DCMI terms; informative, no clause
  reads it, correctable in place), and `enums/`.
  A relation's signature is immutable once published (changing it changes every dependent claim
  id), so a change means a NEW relation name, never an edit in place — and since **KGP 0.6.0** the
  signature includes each argument's **type**, published in the `arg_types` column (positional,
  parallel to `arg_roles`, every published relation typed at every position — 29 when the column
  landed, **31** since the `eval:` domain; `id` → §3.2 rule 3, a literal
  token → that branch of rule 5). That cost is now a **standing rule** in `registry/README.md`
  § *The ordering rule for a signature-bearing column*, not a note about one column: a
  signature-bearing column lands **before wide production use** or it re-mints every claim that
  disagrees with it; a new relation is typed **when it is minted**; and a new such column is
  proposed **at full width**, because refining a published token later is an edit in place under
  another name. **INT-3 is CLOSED** (2026-09-12) in `docs/reference/interop-trial.md` § *C3*, with
  the independent outside reproduction recorded there as corroboration — by **role**, never by
  product — and that document's §6 measurement deliberately **not** re-taken (1 of 5 / 0 of 5 stands
  as the reading of 2026-08-18; re-taking it is a new trial). Ten of its eleven findings remain
  open. Bridge/predicate mappings
  and a deployment's own canonical node/edge ontology are **instance data** and were moved to the
  private integration repo — do not reintroduce them here.
- **All four planes** validated by a pressure test (`scenarios/`); contract layer complete. Deltas
  F–L from `scenarios/e2e-media-transform.md` were folded into KCB 0.2.0 + KMI 0.2.0 and are intact.
  Both are now **0.3.0 candidate** on model-shape changes made after that fold — KCB's §2
  manifest→AgentCard-extension redefinition, KMI's §4 OTIO adoption. KMI's half has been re-run
  (scenario *Re-validation — KMI 0.3.0*: additive layer holds, no delta reopened); KCB's is
  outstanding, and both stay candidate until it lands.
- **The downstream run is recorded and citable, and reading it wrong is the live hazard.** Every
  `scenarios/*.md` carries a populated `## Downstream results` section. The artifact of record is
  `agora/console/evidence/kcs-live-run.json` = **`sha256-fe3dba96…b69e3`**, generated 2026-09-13,
  **thirteen** scenarios, 27/48 slots live, verdict `partial-live`, every scenario `green`; it
  superseded `sha256-eb8fdc9c…36dd5` (2026-08-26, twelve scenarios, 26/44), which superseded
  `sha256-2d9e6c43…c17bb3`. Fourteen findings **DR-1…DR-14** are indexed in `scenarios/README.md`, each
  defined once in the document it bites; **DR-7, DR-8 and DR-11…DR-14 are CLOSED**, and a sentence in
  the bullets above that holds one of them open is dated before 2026-09-12 and reads as of its date.
  Four rules a reader needs: (1) **`green` is not a gate verdict** — it means every encoded step and
  assertion passed, and four scenarios are green over deltas that no assertion covers, all folded by 2026-12-25 (`kcs:live-schema-mutation`
  over V-12…V-16, `kcs:multi-authority` over MA-14…MA-20, `kcs:resume-checkpoint` over FT-X/FT-Y,
  `kcs:audio-modalities` over AU-1…AU-6), because an encoding deliberately does not assert an unfolded
  delta and nobody has extended these since; (2) a green encoding is evidence only for what it **encodes**, and three clauses no assertion
  reaches are recorded (DR-3 KGP §4.1 round-trip, DR-4 KMI M-1, DR-5 KFT §3.3/§8.1); (3) every scenario
  has an encoding, and the artefact objections left are **DR-4** and 0.3.8's rule for KMI, the **KGP**
  `kcs:worlds-to-fabric` extension for 0.6.0 onward, and KCB's folds after 0.4.7/0.4.8 on §4.2/§4.3
  (with §4.4c's `planned_leg` and named resolved major, §4.5, §4.6, §4.8) — an encoding that *predates* its fold must be
  **extended**, as DR-7's and DR-8's were on 2026-09-12 (`agora:910`), and **every future fold restarts
  that hazard**; (4) **the cross-repo obligation has no red light here in either direction** — nothing
  in `.chief/verify.sh` goes red when a scenario arrives without an encoding, and nothing goes green
  when one lands, which left this record a week stale in August and three months stale by December.
  Re-verify against the downstream artifacts by running them, never by reading a status line — nor the
  artifact's address, whose unit is the participant slot, so an extension leaves it unmoved.
  `scenarios/README.md`'s **KCS encoding** column is the register of record; `ROADMAP.md` Phase F4 and
  `docs/reference/promotability.md` restate it and are the bug on disagreement.
- `schemas/` — the machine-readable twin of the prose specs (JSON Schema draft-2020-12):
  `provenance.schema.json` shared `$defs` + grounding-pack / entity-grounding-snapshot /
  canonical-world-export / canonical-graph-export / dataset-jsonl-header, updated to KGP 0.8.2
  (a pack's declared `kgp_version` selects which record shape it is held to)
  (grounding-pack = the §4 **JSON** encoding, not a JSON-LD document; no schema models a §4
  projection — a projection's conformance is the round-trip, not a document shape);
  `media-timeline` (KMI §4) + `finetune-job` (KFT §3) + `participant-self-description`
  (ADR-0007 decision 7 — the odd one out: a **source** document a participant keeps in its own
  repo, never served and not an interchange payload), each with one golden-positive fixture under
  `schemas/fixtures/`. `grounding-pack` has one too, in both its JSON and canonical TSV forms.
  Nine schemas, four fixtures, one TSV pack and a KCS example (`fixtures/conformance-scenario/`). (Corrected 2026-09-03 — this bullet named
  eight of the nine and omitted `participant-self-description.schema.json`, which is the schema an
  adopter meets first.)
  Every schema is role-scoped: no title, `$id`, or description names a product, and illustrative
  CURIEs use the KINP §3.4 placeholder namespaces. `canonical-graph-export` is the neutral name the
  downstream runtime mirror uses too — keep the two identical.
  `policy/` holds the license-class + trust-tier policy. Validators/CI + conformance fixtures live
  downstream (ADR-0001), **not** here.
- `decisions/` — the **agnostic** ADRs only: ADR-0001 (control-plane stance — direct-dial peers,
  thin shared commons; koine specifies, `agora` implements), ADR-0005 (adopt OpenTimelineIO as
  KMI's canonical timeline model — **amended 2026-08-13**: risks now record that OTIO is pre-1.0
  and that `target_url` breaks between shipping NLEs (#1985); adoption reaffirmed unchanged), and ADR-0006 (KGP keeps its bespoke TSV + content-addressed-claim
  canonical; RDF-star / W3C PROV / JSON-LD become a specified, round-trip-tested **projection**, and
  KINP §9's "not adopting RDF" narrows to *storage and identity*), ADR-0007 (a participant is
  self-describing — namespace, KCB manifest, egress policy and bridge mappings are published by
  that participant, and the registry returns an **address** to a self-description, never the
  self-description), ADR-0008 (an application joins as a producer through a thin **adapter**
  that only translates; every generic data-plane bridge is built once in the runtime commons),
  ADR-0009 (semver states intent, a content digest establishes identity — capability versioning
  plus the one fabric-wide deprecation policy), ADR-0010 (KMI is a **bridge** between C2PA and
  MovieLabs OMC, not a third lineage vocabulary — §3's relations are retained as the fabric-internal
  form and projected onto both, explicitly *not* losslessly), and ADR-0011 (deliberation, voting and
  dissent preservation are **non-goals** — koine specifies what crosses an organizational boundary,
  not how one organization decides; every gate it defines is unilateral, nothing exists to profile as
  of 2026-08-18, and the record states the trigger that re-opens the verdict, while leaving G1/G5/G6
  measured *Partial* with findings GOV-1…GOV-3 open), ADR-0012 (authority roles may **federate**
  without becoming dependencies — one holder stays conformant, several peer; applied by KINP §11
  decision 1, KCB §3.1 and KMI §7.1), and ADR-0013 (**autonomy posture is a contract clause, in the
  boundary half only** — decided against the two cross-owner edges in `ECOSYSTEM.md` §3, it takes up
  the **G5** carve-out ADR-0011 §4 left open: a posture governing a cross-owner dispatch is
  interchange, but the console **ladder is not adopted** — postures are named by the classes of
  effect they permit unattended, and a product's rungs are a *projection* onto them. The measured
  reason is that a posture gates spend **and** irreversibility, and while KCB §5 expresses spend,
  **nothing in the fabric names irreversibility**, so a cross-owner posture is not weak but
  *inapplicable*; and since only the callee's unilateral gates plus the caller's narrowed grant bind
  across the line, an advisory mode flag buys nothing. Mints one operand — a port **effect class**,
  absent reading *unknown*, never *harmless* — plus a posture operand on existing verbs, and one rule:
  posture is **monotone-restrictive**, so the effective posture is the **intersection** and the
  restriction always wins, which is also why ADR-0011's trigger T3 does **not** fire. The **floor**:
  no posture relaxes KGP §7, KCB §5 or KFT §4/§8.1; an unadmitted effect is a refusal, never a silent
  proceed or substitution. No new plane, verb or authority role, and it MUST be expressible with **no
  console at all**. The second-independent-implementation condition is kept as a **ratification** gate
  beside the pressure-test scenario — both now recorded in KCB §4.3, which is where the clause landed
  the same day (0.4.8), so the ADR's "no spec version moves" applies to the record and not to the day; withdrawal triggers W1–W3 are stated; the approval mechanism, the
  human authority, intra-org supervision and GOV-2's decision record are explicitly out of scope. No
  spec version moves), and ADR-0014 (**a federated merge merges attributions, never contents** — the
  one finding of reading the federation fold (KCB 0.4.9) against the capability-versioning fold
  (KCB 0.5.0), two folds that landed in one spec on one day from two tasklists; ten of eleven seams
  agree, and the eleventh is a **gap at the seam** rather than a contradiction, which is why it is a
  record and not a patch to whichever fold merged second. §7.3's *deprecated marking* and its removal
  version have **no carrier** in §2 or §3 — MA-8's class, unreached by that fold — and §3.1(d)'s
  de-duplication converse keys on `(provider KINP id, (name, version), schema_id)`, none of which a
  marking moves, so a stale attribution and a fresh one come back as **one** entry whose marking is
  undefined and §3.1(e) cannot fire; V-7 is what makes it bite, having just established that for a
  discovery binding the pull side is the *whole* contract. It generalizes: §3.1(d)'s key is the digest
  key plus `version`, so every operand deliberately kept **outside** the digest — `cost`, `binding`,
  `volume`, `effect`, the marking — is outside the merge key too, and only the two with a declared
  §7.2 bump are rescued. Decides: the marking gets a **carrier** extending MA-8's response shape; a
  registry **MUST NOT synthesize** a value for a field outside the key; where the field is a **gate**
  the **restriction wins** (ADR-0013's monotone-restrictive discipline reused); and none of it licenses
  reconciling two **authorities**. **No spec version moves** — the clause spans both folds' sections and
  lands with KCB counts (ii) and (iii). The read of record is
  `docs/reference/fold-coordination-federation-versioning.md`, which also carries the six **agora**
  findings AG-1…AG-6 and the plain answer that KCB is **not** promotable).
  `decisions/README.md` carries the full table — keep this list and that table in step. The deployment-history ADRs (ADR-0002/0003/0004 — bridge
  reconciliation, contract-layer consolidation, the Erlang provider-router) moved to the private
  integration repo, which continues koine's ADR numbering, so **0002–0004 are permanently
  reserved**: new agnostic ADRs start at 0005 and go up.
- `ECOSYSTEM.md` — the root-level **living topology**, informative and shape-level: the ADR-0001
  topology principles, the six planes with their version + status (a mirror of the spec headers —
  the header always wins), an informative "known implementations" role map, and the cross-repo
  conventions. It binds no clause, and no spec, schema, registry, or policy file depends on it.
  Keep it *shape only*: the instance topology — real hosts/endpoints, bridge/predicate mappings, a
  deployment's node/edge ontology, the adoption program map — stays in the private integration
  repo (its §7). A pointer to that repo may appear here or in a README-level doc, never in a spec,
  schema, registry, or policy file.
