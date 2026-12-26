# Scenario: Worlds → Fabric (end-to-end pressure test)

**Purpose:** stress-test [`../specs/identity.md`](../specs/identity.md) (KINP 0.1.0) against
concrete data flowing through **three** participants, deliberately hunting for places it breaks.
Each step names what *held* and what *broke*; the *Findings* section collects the required spec deltas.

**The story:** a designer using a **world producer** (`worldsim`) builds a fiction
(`alderforest`) containing an NPC *Général Renaud*, modeled on the real Napoleon. A player
records a playthrough; the footage is uploaded to a **knowledge producer** (`analyzer`), which
extracts knowledge from it. The **identity authority** (`refkb`) reconciles the extracted
entities against consensus reality. The user then runs cross-participant queries.

---

## Step 1 — the world producer authors the world

```prolog
% World + entity (world-scoped namespace, §3.4/§5)
world(id(world, worldsim, alderforest), inherits(id(world, refkb, 'consensus-reality'))).
entity(id(ent, 'worldsim:world:alderforest', 'npc-renaud'), type(person)).

% Lineage to the real figure — based_on, NOT same_as (§4.3 firewall)
based_on(id(ent, 'worldsim:world:alderforest', 'npc-renaud'),
         id(ent, refkb, 'napoleon-i'), confidence(0.8)).

% An in-fiction claim, world-scoped
commands(id(ent,'worldsim:world:alderforest','npc-renaud'),
         id(ent,'worldsim:world:alderforest','army-of-ash')) @ world(alderforest).
```

✅ **Held.** Provisional/authored entity minted offline (§6); firewall link present; claim
scoped to its world.

---

## Step 2 — player records; footage uploaded to the knowledge producer

The asset is bytes; it attaches to entities. **Critical:** the asset must carry the
*source world*, or the knowledge producer has no way to know the footage is fiction.

```jsonc
{ "id": "analyzer:asset:blake3-a1b2…", "media_type": "video/mp4",
  "attaches_to": ["worldsim:world:alderforest"],          // source world travels WITH the asset
  "prov": { "activity": "analyzer:activity:1a2b", "asserted": "2026-07-17T…" } }
```

🔴 **BROKE (found gap #1).** KINP §7.2 defines `attaches_to` as *entities*, and asset
envelopes have no dedicated **source-world** field. Without it, Step 4's reconciler defaults
extracted claims to `consensus-reality` and the firewall never engages — fiction leaks into
the real graph. **Delta A required.**

---

## Step 3 — the knowledge producer extracts knowledge from the footage

Vision/ASR yields a new *local* entity and a claim. The producer does **not** yet know this
equals Renaud or Napoleon.

```prolog
entity(id(ent, 'analyzer:local', 'e-8842'), type(person)).
% Extracted claim — lands in the SOURCE world (once Delta A lands), high-uncertainty
commands(id(ent,'analyzer:local','e-8842'),
         id(ent,'analyzer:local','e-8842-army')) @ world(alderforest) :- confidence(0.55).
```

✅ **Held** (given Delta A): entity content-addressing avoided — a stable provisional local
is minted (§2/§6), so learning more attributes later won't orphan these claims.

🔴 **BROKE (found gap #2).** The extracted claim `commands(e-8842, e-8842-army)` and
the world producer's `commands(npc-renaud, army-of-ash)` are *the same fact about the same referents*,
but they mint **different** `claim` hashes because (a) the entity IDs differ pre-reconciliation
and (b) normalization is unspecified. Content-addressed dedup (§2) silently fails across
producers. This is the dependency KINP §6 flags on `grounding-pack.md`, but the scenario
shows it is **load-bearing, not optional**. **Delta B required.**

---

## Step 4 — the identity authority reconciles

The resolver matches `analyzer:local:e-8842` against consensus reality via `reconcile` (§4.5).
Two candidates score high: the real Napoleon, and (via Step 1's `based_on`) the fictional
Renaud.

```prolog
% Cross-world, differing ontological status → based_on, NOT same_as (§4.3)
based_on(id(ent,'analyzer:local','e-8842'),
         id(ent, refkb, 'napoleon-i'), confidence(0.83), src('analyzer:activity:1a2b')).
% Same world, same ontological status → same_as
same_as(id(ent,'analyzer:local','e-8842'),
        id(ent,'worldsim:world:alderforest','npc-renaud'), confidence(0.9)).
```

🔴 **BROKE (found gap #3).** KINP §4.5 says reconciliation *proposes* links but never states
**how the resolver chooses `same_as` vs `based_on`.** The correct rule emerges only here:
*when a candidate lives in a different world AND that world does not inherit-as-identity, emit
`based_on`; when same world (or identity-inheriting), emit `same_as`.* That rule must be
written into the spec. **Delta C required.**

✅ **Held:** because Renaud→Napoleon is `based_on` (Step 1) and e-8842→Napoleon is `based_on`
(here), no `same_as` path connects the fictional footage entity to the real Napoleon. Firewall
intact through two hops.

---

## Step 5 — cross-participant queries

**Q1: "Which real historical figures inspired characters in my footage?"**
Traverse `attaches_to` → entities in `alderforest` → `based_on` → `same_as`(wikidata).
Returns **Napoleon (Q517)**. ✅ Held.

**Q2: "List facts true of the real Napoleon."**
Query `world = consensus-reality`, traverse `same_as` only.
Returns his real biography; **excludes** `commands(_, army-of-ash)` and any Renaud/e-8842
claim (they're in `alderforest` and linked by `based_on`, not `same_as`). ✅ **Held — the
core anti-contamination property.**

**Q3 (in-playthrough): "Is Paris intact?"** where the fiction overrides a real fact.

```prolog
destroyed(id(ent, refkb, 'paris')) @ world('worldsim:world:alderforest#save-7f').
```

Query at `save-7f` sees the override; the same query at `consensus-reality` does not. ✅ Held
— world inheritance + override precedence (§5) behaves.

---

## Step 6 — A wrong belief, later corrected

The `commands(e-8842,…)` extraction (confidence 0.55) turns out wrong. Claims are immutable
and content-addressed (§2) — you cannot delete one. You assert a retraction with a later
**transaction time** (§7.1 bitemporal split):

```prolog
retracts(id(claim,analyzer,'sha256-…'), reason(misdetection)) @ world(alderforest)
    :- prov(asserted('2026-07-20T…')).
```

✅ **Held:** bitemporality lets "what we believe now" diverge from "what we asserted then"
without mutating immutable claims. But 🔴 **minor gap #4:** KINP lists relation kinds for the
*equivalence* layer (§4.2) but never reserves `retracts` / `supersedes`. **Delta D (minor).**

---

## Step 7 — The dedup limit (honest boundary)

The media producer renders `kick.wav`; the knowledge producer re-encodes it during editing.
Byte hashes differ →
**two** `asset` IDs though the audio is "the same." Content addressing is byte-exact; it does
not capture perceptual identity.

⚠️ **Not a break — a documented boundary.** Resolution: link them with a `derived_from`
*asset-level* relation (media-interchange concern), and let entity-level `attaches_to` carry
the shared meaning. KINP should explicitly scope perceptual/near-dup matching **out**. **Delta E (doc-only).**

---

## Findings — required spec deltas

| # | Severity | Gap | Delta |
|---|---|---|---|
| A | **High** | Asset envelope can't carry the source world → firewall never engages on ingested media. | Add `source_world` to the asset envelope (§7.2); ingestion MUST populate it. |
| B | **High** | Cross-producer claim dedup fails without shared normalization. | Elevate claim-normalization from a `grounding-pack.md` footnote to a **normative, load-bearing** KINP requirement (§6); specify canonical arg order, ID normalization (CURIE↔IRI), literals. |
| C | **High** | Resolver has no stated rule for choosing `same_as` vs `based_on`. | Add the world/ontological-status rule to §4.5: different non-identity-inheriting world ⇒ `based_on`; else `same_as`. |
| D | Minor | No reserved relations for retraction/supersession. | Reserve `retracts`, `supersedes` alongside the equivalence relations (§4.2). |
| E | Doc | Byte-exact asset hashing ≠ perceptual identity; unstated. | Scope perceptual/near-dup matching out of KINP; introduce asset-level `derived_from` in media-interchange. |

## Verdict

The **core thesis survives the stress test**: the `same_as`/`based_on` firewall (§4.3) plus
world scoping (§5) delivers the decisive property — real-world knowledge stays uncontaminated
by fiction *and* the two remain queryable together (Q1/Q2). The breaks are all at the
**seams** (media↔knowledge boundary, cross-producer dedup, resolver decision rule), not in the
model's spine. Deltas A–C should land before KINP is ratified past `candidate`; D–E are
cleanups. None require redesign.

> **Resolution (2026-07-17):** deltas A–E were folded into **KINP 0.2.0** (A `source_world` on the
> asset envelope, B normative claim normalization → [`../specs/grounding-pack.md`](../specs/grounding-pack.md)
> §3, C the `same_as`/`based_on` resolver rule, D reserved `retracts`/`supersedes`, E perceptual
> matching scoped out). KINP is **ratified**; this document stands as the historical record of what
> the pressure test found.

---

## Re-validation — KGP 0.5.0 (bespoke canonical retained; RDF projection specified)

**KGP 0.5.0** ([ADR-0006](../decisions/ADR-0006-kgp-rdf-prov-jsonld-relationship.md)) decides what
this scenario's **delta B** was fixed *with*. Delta B installed a mechanism — a normative byte
canonicalization minting a content-addressed claim id (KGP §3) — without ever asking whether three
mature standards that model the same object should have supplied it instead. ADR-0006 asks, and
**retains** the bespoke canonical: TSV stays canonical, §3 stays the identity mechanism, and
RDF-star / W3C PROV / JSON-LD become a specified, lossless **projection** (KGP §4.1) rather than the
canonical. Because that is a normative change to the mechanism this scenario forced into existence,
KGP dropped back to **candidate** (ADR-0006 decision 6), and the legs that mint or move claims —
**3** (extraction), **4** (reconciliation), plus a new pack-construction and export leg the original
pass never ran — were re-run against 0.5.0.

The question is narrow and adversarial: *now that the standards have been considered and declined,
does the retained canonical still deliver the three properties the decision was staked on?* Each
probe below states what would have counted as a break.

### R1 — the §3.3 convergence result still holds

> **Break condition:** any change to `HASH_INPUT` for Step 3/4's claims, or a claim id that differs
> between KGP 0.4.0 and 0.5.0. Either would mean the decision silently re-minted the graph.

Step 4's post-reconciliation state, re-run under 0.5.0's §3 (§3.1–§3.3 are byte-unchanged from
0.4.0 — 0.5.0 adds §3.4, which is *informative rationale* sitting beneath them, and §4.1, which
sits outside the identity path entirely):

```
world producer (Step 1)
  worldsim:world:alderforest | commands(worldsim:world:alderforest:ent:npc-renaud,
                                        worldsim:world:alderforest:ent:army-of-ash)

knowledge producer (Step 3), re-expressed via the resolver's same_as (Step 4)
  → the identical byte string

  ⇒ one claim id   C := "sha256-" · lowerhex(SHA-256(UTF8(HASH_INPUT)))
  ⇒ MERGE — prov(worldsim, conf 1.0) and prov(analyzer:activity:1a2b, conf 0.55) both retained
```

✅ **Held, byte for byte.** The merge of Step 4 is unchanged, and because the hash input is
unchanged, **no already-minted claim id moved**: 0.5.0 is additive over 0.4.0 for every producer
that already had a conformant pack.

**Counter-probe — the option (a) that was declined.** The same two records, projected to RDF
*first* and hashed there: the world producer's graph carries `<<…>>` annotated with its confidence
and PROV agent, the knowledge producer's carries `0.55`, a different agent, and a `valid_time`.
W3C RDF Dataset Canonicalization hashes the **dataset**, so those annotations land *inside* the
digest → **two ids, no merge** — precisely the break delta B was raised to fix, reintroduced by the
alignment that was supposed to subsume it. Recovering KGP's property under (a) means hashing a
per-statement sub-graph with the claim's own annotations stripped, which is §3 re-derived in RDF
syntax. ✅ **Confirms ADR-0006 decision 2, row 1 on this scenario's data** rather than in the
abstract — and it is the row to re-test if RDF ever standardizes a per-statement canonicalization
(the ADR's re-open condition).

### R2 — the §7 filters survive the decision

> **Break condition:** any of confidence / license / egress becoming unavailable, becoming part of
> claim identity, or becoming enforceable only in some encodings.

New leg. The knowledge producer builds a boundary-crossing snapshot for the identity authority
(`analyzer` → `refkb`, `dialect: grounding-only`, KGP §2), from the claims this scenario produced
plus one the original pass never modeled: the player's footage is *personal* media, so extraction
over it yields records that must never leave the personal tier.

| Record | conf | license | egress | tier | At pack construction |
|---|---|---|---|---|---|
| `commands(npc-renaud, army-of-ash)` — the merged claim of R1 | 1.0 / 0.55 (one per prov record) | `CC-BY-4.0` (attribution) | `exportable` | synthetic / acquired (one per prov record) | **admitted** |
| `based_on(npc-renaud, refkb:napoleon-i)` (Step 1) | 0.8 | `CC-BY-4.0` | `exportable` | synthetic | **admitted** |
| `same_as(e-8842, npc-renaud)` (Step 4) — the resolver's supporting evidence came from a share-alike corpus, so the link inherits it | 0.9 | `CC-BY-SA-4.0` (share-alike) | `exportable` | acquired | **admitted** — the consumer decides |
| `cine:shows(analyzer:local:ent:shot-114, analyzer:local:ent:p-owner)` — the same extraction pass, on a shot that depicts the *player*, not the fiction | 0.9 | `PERSONAL` | **`local-only`** | personal | **filtered out** (§7.2), counted in the construction report, never encoded |

- **Egress.** ✅ **Held.** The `local-only` record is gone *before* any encoding exists, so it cannot
  appear in the TSV, the JSON twin, the Neo4j projection, or the new RDF projection — §4.1's rule
  that enforcement is never delegated to a projection is not an extra check, it is a statement about
  ordering. The consumer's reciprocal duty (reject-and-report a pack containing `local-only`) is
  unchanged by the decision because it reads the pack, not a graph.
- **License.** ✅ **Held.** The share-alike `same_as` is admitted into the pack and **rejected per
  record with a report** by a consumer running the §7.1 default allowlist. Decisively: its claim id
  is unchanged by the rejection, so the same record re-admitted later under a share-alike-labeled
  partition **merges** rather than duplicating.
- **Confidence.** ✅ **Held.** Slicing at `confidence ≥ 0.9` drops the `analyzer` prov record of the
  merged claim and keeps the `worldsim` one — the *claim* is untouched and keeps id `C`, because
  confidence never entered the hash (§3.1). This is the §7 property that made the standards question
  a question about *syntax*, not semantics: it survives whichever way the ADR had gone.
- **Axis separation.** ✅ **Held.** The four axes stay independent on the same records: the merged
  claim carries two trust tiers (one per prov record) and one license; the filtered record is
  `personal` *and* `local-only` — and it is the **egress class** that removed it, the tier being
  descriptive (§7.2). The pack's `grounding-only` dialect (§5) constrained none of the above.

🟡 **New exposure (not a delta).** The gate is a property of the **pack-construction step**, and the
RDF projection is the encoding most likely to be produced *not* by that step — a consumer's own
triplestore mirror can emit RDF-star straight from a store, with no manifest and no gate in front of
it. KGP §7.2 and §4.1 already forbid treating that as a transfer ("never delegated to a serialization
or projection"), but nothing *in the encoding itself* carries evidence that the gate ran; the pack
manifest (§2) is where that evidence lives. The conformance consequence is worth stating plainly:
**the unit of transfer is the pack, never a bare projection** — a validator must refuse a projection
that arrives without its manifest. That is a downstream validator obligation
([ADR-0001](../decisions/ADR-0001-control-plane-topology.md)), not a missing clause.

### R3 — every §4 encoding still round-trips, the new one included

> **Break condition:** an encoding from which the canonical cannot be recovered, or a recovered
> claim whose re-derived id differs from `C`.

| Encoding | Round-trip of R1's merged claim + its §7 axes | Result |
|---|---|---|
| **TSV** | source of truth — nothing to round-trip | ✔ canonical |
| **JSON** | field-for-field twin of the rows | ✔ lossless |
| **Prolog facts** | `commands(…,…) @world(alderforest)`; confidence/prov/license/egress ride the record, not the term | ✔ lossless, tier-gated (§5) |
| **Datalog (`.dl`)** | ground facts only; the pack is `grounding-only`, so nothing is dropped | ✔ lossless |
| **ProbLog** | `0.55::commands(…)` — the *record's* confidence becomes the fact probability | ✔ lossless per record — see **KGP-1** ✅ *resolved* |
| **Neo4j** | entities→nodes, the claim→edge, prov/license/egress→edge props | ✔ lossless |
| **RDF-star / PROV / JSON-LD** | worked below | ✔ lossless over the binary core — see **KGP-2** ✅ *resolved* |

**Worked round-trip of the new projection.** Per §4.1 the world becomes the named graph (by its KINP
canonical IRI), the binary relation becomes the triple, and everything §3.1 excludes from identity
becomes an annotation on the quoted triple:

```
GRAPH <world IRI of worldsim:world:alderforest> {
  <npc-renaud IRI>  <commands IRI>  <army-of-ash IRI> .

  << <npc-renaud IRI> <commands IRI> <army-of-ash IRI> >>
      claim-id     "C" ;                       # annotation — NOT recomputed from the graph
      confidence   0.55 ;                      # per prov record; 1.0 for the worldsim record
      prov         <PROV activity analyzer:activity:1a2b> ;   # W3C PROV terms
      license      "CC-BY-4.0" ;
      egress       "exportable" ;
      dialect      "grounding-only" .
}
```

Back the other way: the named graph yields the world, the triple yields relation + arguments, and
§3.2 is applied to those recovered values to **re-derive** the id — which is then compared against
the `claim-id` annotation and must agree (§4.1 rule 2). ✅ **Held**, and the re-derivation is what
makes the round-trip *verifiable* rather than merely asserted.

**Probe — lexical vs. value round-trip.** A conforming triplestore may re-serialize
`"1.00"^^xsd:decimal` as `"1.0"^^xsd:decimal`, and a byte-level reading of "round-trips losslessly"
would fail on that immediately. ✅ **Held anyway**, and for the right reason: §4.1 rule 2 re-derives
the id from the *recovered canonical*, and §3.2's literal rules (shortest round-tripping decimal,
NFC strings, fixed-precision UTC datetimes) re-normalize the value before it is hashed. The
obligation is therefore lossless at the level of **canonical values**; a projection's lexical form is
free to differ, which is exactly why §3 could not have been retired by adopting RDF.

**Probe — symmetric operands.** `same_as(e-8842, npc-renaud)` is symmetric, so §3.2 rule 2 sorts the
operands before hashing while RDF forces a subject/object direction. ✅ **Held** — the projection
emits the sorted order, and the round-trip re-sorts, so the authored direction is not identity-
bearing in either form.

**Probe — arity > 2.** Every relation in [`../registry/`](../registry/) is binary today, so this
probe is run against a *prospective* domain extension (a ternary `cine:` relation fixing shot,
subject and frame-range). §4.1 declines to project it as a bare triple and requires it in the
**report** instead. ✅ **Held as specified** — the result is *complete or reported*, never silently
lossy — and the ProbLog/Datalog/Neo4j projections are unaffected, since only the RDF direction has
the arity constraint.

### Findings — new, minor, neither reopens A–E

| # | Severity | Gap | Direction |
|---|---|---|---|
| **KGP-1** ✅ resolved | Minor | **Which confidence a merged claim projects to ProbLog is unstated.** A claim carrying two prov records (R1) has two confidences; a ProbLog fact has one probability. Round-trip and claim identity are unaffected — the ambiguity is *which records to project*, not whether the projection is lossless. Pre-existing — the §4 ProbLog row predates this decision — and surfaced only because R2 made a multi-prov merged claim explicit. | State in §4 that the projection emits one fact **per admitted prov record** after the §7 slice, and that folding several into one probability is the consumer's aggregation policy, not KGP's. **Closed** in [KGP 0.5.1](../specs/grounding-pack.md#changelog) (2026-08-13) — §4's normative *ProbLog — one fact per admitted prov record* rule, exactly as directed. |
| **KGP-2** ✅ resolved | Minor | **The projection's annotation vocabulary is unnamed.** §4.1 fixes the *structure* (which KGP construct becomes an annotation on the quoted triple) but names actual terms only for `prov`, where PROV supplies them. Two conformant producers can therefore emit structurally identical, mutually unreadable projections — an interop gap inside the feature whose whole purpose is interop. | Name the annotation predicates in §4.1 — a koine-owned term namespace for `claim-id` / `confidence` / `valid_time` / `embedding_model` / `license` / `egress` / `dialect`, reusing an external term wherever one already exists. **Closed** in [KGP 0.5.1](../specs/grounding-pack.md#changelog) (2026-08-13) — §4.1's normative *annotation vocabulary*: one named term per annotation, reusing W3C PROV / OWL-Time / DCMI Terms where they exist and minting `kgp:` terms (immutable once ratified) where they do not. |

Both are **projection-surface** findings, and both are now **closed** in KGP 0.5.1. Neither
touches §3, the §3.3 convergence result, or any already-minted claim id, and neither reopens deltas A–E — which is the load-bearing outcome of this
pass: the decision was made *around* the mechanism this scenario forced into the spec, not *through*
it.

### Verdict

The three properties ADR-0006 staked the retention on all hold on this scenario's data: **claim-id
convergence is byte-unchanged** (R1), **confidence / license / egress remain first-class filters
outside claim identity and outside every encoding** (R2), and **every §4 projection round-trips,
the new RDF-star / PROV / JSON-LD one included** (R3) — with the counter-probe in R1 showing the
declined option would have broken the merge this scenario exists to protect.

> **Resolution (2026-08-02):** this pass is recorded against **KGP 0.5.0** (§3.4 retention rationale,
> §4.1 projection mapping) and its machine-readable twin
> [`../schemas/grounding-pack.schema.json`](../schemas/grounding-pack.schema.json) +
> [`../schemas/provenance.schema.json`](../schemas/provenance.schema.json). Promotion back to
> **ratified** was *not* claimed here: **KGP-1** and **KGP-2** were open against §4/§4.1, and the
> projection's round-trip is desk-verified in prose here while ADR-0006 makes it a standing
> obligation — a machine-checked round-trip fixture belongs to a downstream validator
> ([ADR-0001](../decisions/ADR-0001-control-plane-topology.md)) and does not exist yet.
>
> **Update (2026-08-13):** both findings are **closed** in
> [KGP 0.5.1](../specs/grounding-pack.md#changelog) — §4's ProbLog rule (KGP-1) and §4.1's
> annotation vocabulary (KGP-2), each landed as directed above and neither touching §3, §3.3, or an
> already-minted claim id. The **only** gate still outstanding is the downstream round-trip
> fixture: KGP remains **candidate** until that fixture lands and this pass is re-run against it.

---

## Downstream results

> **What this section is.** The recorded result of a **downstream run** of this pressure test's
> KCS encoding, in the shape [`README.md`](README.md#downstream-results-where-a-real-runs-result-lands)
> fixes: the run date, the participants **by role**, what passed, what broke. It is instance-free —
> the namespaces below are the KINP §3.4 illustrative placeholders this document already uses, not
> any deployment's cast. It **promotes nothing**: a spec owner MAY cite a recorded pass as evidence
> alongside a hand-walked re-validation, and MUST answer a recorded failure.

**Run of 2026-08-24** · encoding `kcs:worlds-to-fabric` · KCS 0.3.0 · evidence
`sha256-2d9e6c43…c17bb3` **(superseded 2026-08-26 by `sha256-eb8fdc9c…36dd5`, twelve scenarios — this scenario's own per-scenario entry is byte-identical in it, checked 2026-09-03)**, held downstream at `console/evidence/kcs-live-run.json` and verified
against the artifacts in
[`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md).

| | |
|---|---|
| Participants, by role | world **producer** (`worldsim`) · knowledge **producer** (`analyzer`) · identity **authority** (`refkb`) |
| Over what links | **3 of 3 live** (100%) over real MCP/A2A connections — the **only** scenario in the suite with no delta-N stand-in |
| Encoded as | 12 steps + **17** assertions, of which **2** are `expect: reject` |
| Result | `green` · verdict **`live-pass`** · `transport_failures: []` |

**What passed.** Every encoded assertion, over a fully live cast. The load-bearing ones, by the
delta or step they carry:

- **Step 1 / §4.3** — `claim_in_world` on the authored claim, and `based_on_exists` (not `same_as`)
  from the NPC to the real figure. The firewall edge is the one this pass exists to protect.
- **Delta A** — `source_world_is` on the ingested footage: the source world travels *with* the
  asset, which is the precondition for the Step 3 extraction scoping itself at all.
- **Delta B / R1** — `claims_converge`: post-reconciliation the extraction reduces onto the
  claim the world producer already published rather than minting a second hash. Run against
  KGP 0.5.1, so this is the **byte-unchanged convergence** R1 asserted, now observed by a machine
  rather than desk-checked.
- **Delta C** — `based_on_exists` across a non-identity-inheriting world.
- **Q2, the core property** — `firewall_holds` plus two `no_sameas_across_worlds` probes, the
  second running the full path *npc → e-8842 → napoleon-i → external anchor*. No `same_as` path
  joins the fiction to the real figure through either hop.
- **R2** — both egress legs are `expect: reject` steps carrying `refused`: the `local-only`
  shot was refused **before transfer**, and the share-alike record was rejected per record with a
  report rather than swallowed.

**What the run does not say.** R3 — the RDF-star / W3C PROV / JSON-LD **projection round-trip** of
the *Re-validation — KGP 0.5.0* pass above — has no encoded counterpart: KCS §5 has no predicate for
a round-trip and the encoding declares none. A green run here is therefore **not** evidence for the
one gate KGP still carries. See **DR-3**.

*(Later: the round-trip fixture DR-3 speaks of was delivered and read on 2026-08-28. Since 2026-12-24 this encoding owes five legs of its own, see above.)*

### Findings — from the downstream run

| # | Severity | Gap | Consequence |
|---|---|---|---|
| DR-3 | **High** (for KGP's gate only) | The encoding covers R1 (convergence) and R2 (the §7 filters) but **not R3**, the §4.1 projection round-trip. No KCS §5 predicate expresses a round-trip and the encoding mints no extension for one. | KGP's single outstanding gate — the downstream RDF-star / PROV / JSON-LD round-trip **fixture** ([ADR-0001](../decisions/ADR-0001-control-plane-topology.md)) — is **untouched** by this run. KGP stays candidate on exactly the same terms as before it. A reader who takes `live-pass` here as discharging KGP's gate has misread it. |

Suite-wide limits that also apply to this run — **DR-1** (stand-in coverage; not binding here, this
scenario was fully live) and **DR-2** (the evidence artifact records a per-scenario aggregate, not
pass/fail per assertion) — are recorded once in
[`README.md`](README.md#downstream-results-where-a-real-runs-result-lands).

---

## Re-ratification — what KGP 0.6.0 gates here (2026-09-12)

**KGP 0.6.0** folds [INT-3](../docs/reference/interop-trial.md#c3-is-an-argument-a-curie-or-a-literal-int-3-new-blocking)
into §3.2: an argument's canonicalization **type** is fixed by the registry's `arg_types` column, so
`id` selects rule 3 and a literal token selects that branch of rule 5, the `^^` typed-literal form is
closed off for a claim argument, and a position the registry does **not** type is not canonicalizable
— refuse, no default, no fallback. That narrows conformance in the section this scenario exists to
exercise, so the spec is `candidate` again and this scenario is its gate.

**This pass, as written, does not reach the fold — and that is a measurement, not an opinion.** Every
claim minted anywhere above stands on an argument position the registry types `id`: `commands`
(Steps 1/3/4), `same_as` and `based_on` (Step 4), `cine:shows` (R2), `destroyed` (Step 6). All are
`id|id`. Not one literal-typed position appears, so **every byte of every `HASH_INPUT` in this
document is unchanged by 0.6.0** — R1's convergence result included, which is why the fold moves no
claim id here — and a replay of `kcs:worlds-to-fabric` would return `green` while asserting nothing
about the clause under test. That is **DR-7**'s shape (an encoding that predates the fold it would
have to assert) arriving on a third spec, and it is why the count below says *extend*, not *re-run*.

**What the extension must add.** Two legs, both new:

1. **A literal-typed position, two producers, one id.** A claim over a relation the registry types
   `id|string` — `cine:reads` is the natural one here, since Step 2 already puts footage in front of
   the knowledge producer — asserted independently by two participants from the same observation, and
   the two claim ids MUST be identical. The point is not that a string hashes; it is that the
   *producer does not choose*, so a participant whose adapter renders a single-token span as an
   entity CURIE (the `csid` no-whitespace fallback an outside producer actually shipped) mints a
   different id and **fails** the leg rather than merging.
2. **A refusal over an untyped position.** A relation whose registry entry types some position with
   no token — a stale copy, or a private extension — and a producer that **refuses to mint** rather
   than guessing. `expect: reject`, on the same footing as R2's two egress legs.
3. **Added by KGP 0.6.1 (2026-10-31): a reproduction's terms do not admit.** §7.1.1 adds an
   optional `provenance.reproduction` object whose one consumer-side MUST NOT is that it is never an
   admission input. A record carrying an all-open `reproduction` (`underlyingWork:
   public-domain-by-age`, `reproductionRight.status: none`, `holderTerms.class: open`) under a
   `license` outside the consumer's allowlist MUST still be rejected with a report. `expect: reject`,
   on the same footing as leg 2. A third leg of the **same** extension, not a second count: it rides
   the scenario section and encoding legs 1 and 2 already require.

**What this section does not change.** §4.1's round-trip **fixture** gate stays closed: §4 and §4.1
are byte-unchanged at 0.6.0, so the artifact read at `agora af5b7dd` on 2026-08-28 still discharges
what it discharged ([`../docs/reference/kgp-projection-gate-verification.md`](../docs/reference/kgp-projection-gate-verification.md)).
**DR-3** is untouched and still says what it said. This pass's own verdict — deltas A–E, R1, R2, R3 —
is not reopened; nothing here contradicts it.

**Owner: unowned.** The scenario half is koine's and the encoding is downstream under
[ADR-0001](../decisions/ADR-0001-control-plane-topology.md), and neither is claimed as of
2026-09-12 (and the third leg added on 2026-10-31 is unowned with them). Until both land, KGP is **not promotable**, on one count, which is the fewest of any spec
in the repo — see [`../docs/reference/promotability.md`](../docs/reference/promotability.md).

---

## Re-ratification — what KGP 0.8.0 gates here (2026-12-24)

**KGP 0.8.0** fixes the bytes of a claim id and of a pack id, defines the records and the canonical
TSV, and adopts RFC 8785 for decimals and JSON cells. This section is the walk of this scenario against
that text, by hand, together with the clean-room attempt that tested whether the text is enough.

### The walk

| Leg | Against 0.8.0 | Result |
|---|---|---|
| **R1** convergence | Steps 1, 3 and 4 write the relation as `commands`. The registry has `cine:commands`, and §3.2 rule 1 now says the registry's spelling is the one hashed, so the ids printed above are ids of an unregistered relation. Read with the prefix, both producers reach vector **V1** of §3.3, `sha256-f9993df2…`. They carry it as `worldsim:claim:…` and `analyzer:claim:…`, and §3.1 says the two are one claim. | **holds**, on corrected bytes. The steps are left as written |
| **R2** the §7 filters | Licence, confidence and egress are per record, and §2.2 makes each producer's assertion its own record, so a filter can admit one assertion of a claim and refuse the other. | **holds** |
| **R3** the projections | §4.1's mapping is unchanged except that `kgp:confidence` is written without an exponent. It never carried `provenance`, which is a separate object since 0.8.0, and no annotation term exists for it. Worse, the mapping annotates **one quoted triple per claim**, and since §2.2 a claim can have several records: the golden pack's two `cine:commands` records land two confidences, two licences and two agents on one triple with nothing pairing them, and the record's namespace has no term. | **broke** for a pack holding one claim twice; **folded the same day** in KGP 0.8.1 §4.1 ([below](#identifier-grammar-kinp-060-walked-2026-12-24)) |
| Step 6, a correction | `retracts` now says what its first argument is: the withdrawing run's `activity` id. The step's own form gives one operand and a `reason(…)`, which §3 cannot hash. | **the step's syntax does not mint**; the clause does |
| *Leg 1*: a literal-typed claim, two producers, one id | `cine:reads(mediastore:ent:frame-9,"EXIT")` from two participants gives vector **V3**, `sha256-1893b75a…`, in both. A participant that renders the span as a CURIE mints another id. | **holds in the text** |
| *Leg 2*: an untyped position | §3.2 refuses it. Every published position is typed, so the leg needs a stale or private registry entry. | **holds in the text** |
| *Leg 3*: `reproduction` does not admit | §7.1.1 is unchanged; the object has a column (`reproduction`) and is still never read for admission. | **holds in the text** |
| *Leg 4* (0.7.0): one identifier, two classes | §7.1's rule is unchanged. Its counting sentence contradicted the schema, which counts per identifier, and is corrected. | **holds in the text** |
| *Leg 5*, new: one pack, one `pack_id` | The golden pack in [`../schemas/fixtures/grounding-pack/`](../schemas/fixtures/grounding-pack/), through TSV → JSON → TSV byte for byte, and its `pack_id` recomputed. | **holds**, by two implementations |

### The clean-room attempt

An implementer with no access to this tree was given the text of KGP and KINP, the registry, and a
shuffled JSON pack with every hash redacted. From the text alone it reproduced the four vectors, every
claim id, the five canonical files byte for byte and the `pack_id`. That is the first time a producer
working only from the specs reached the reference bytes; the
[2026-08-18 trial](../docs/reference/interop-trial.md) could not.

It also reported nineteen places where the text forced a guess. Two passes were run:

| Pass | Reproduced | Reported | Disposition |
|---|---|---|---|
| 1, first draft | all ids, all files, `pack_id` | 19: 5 blocking, 8 high, 6 minor | 17 folded into 0.8.0 before publication; 2 are KINP's and older (below) |
| 2, revised draft, new input | all ids, all files, `pack_id` | 5 new or remaining: a `null` in an unknown member (blocking), oversized integers, repair or reject, which bytes the `pack_id` is checked over, the `world` of a `retracts` | all folded; **the final wording of these five has not itself been through a third pass** |

The two left open are blocking for a claim that touches them, and neither is KGP's to decide: **how an
external authority's id is spelled** (`wikidata:Q517` in the registry, `wikidata:ent:Q517` by KINP §4.4,
and an uppercase `Q` that KINP §3.1's charset does not admit), and **percent-encoding** (IMP-6, INT-4).
Both were folded the same day, in KINP 0.6.0 ([below](#identifier-grammar-kinp-060-walked-2026-12-24)).

Two limits. The implementer is a second implementation, not a second organization. And the golden pack
holds no external id, no `reproduction` and no `retracts`, so those clauses were read and tried but have
no reference bytes.

### What is still owed

**KGP stays candidate.** *Holds in the text* means a reader working from the text reaches the stated
answer; nothing runs it. The one count is what it was, `kcs:worlds-to-fabric` extended downstream, and
it now has **five** legs: the four above, and leg 5, the golden pack read by a participant and its
`pack_id` re-derived. The encoding must also move from `commands` to `cine:commands`, which the
downstream document hashes today. Beside the count, §4.1's round-trip fixture still owes the
`kgp:holdsLicenseClass` term. §4.1 owed a fold of its own for R3, made in 0.8.1. All of it is downstream under
[ADR-0001](../decisions/ADR-0001-control-plane-topology.md) and **unowned**.

The downstream implementation also lags this fold as a whole: its packs carry `provenance` and no
`prov`, and its decimal form is the pre-0.8.0 one. Both are admissible in a pack that declares the
older `kgp_version` until KGP 0.9.0.

## Identifier grammar — KINP 0.6.0, walked 2026-12-24

KINP 0.6.0 §3.5 and §4.4 and KGP 0.8.1 §4.1 and §5 close what the walk above left open. This is the walk of
those clauses, by hand and with a throwaway script that is not checked in.

**The grammar over this tree.** The script implemented §3.5 from its text and read every CURIE-shaped
string in `specs/`, `schemas/`, `registry/`, `scenarios/`, `policy/` and `docs/`.

| What | Result |
|---|---|
| Distinct strings read | 119 |
| Admitted by the grammar | 88. Each expands to an IRI and comes back byte-identical, both directly and after a normalizer that uppercases percent hex and decodes unreserved characters |
| Refused, and missed by the first reading of this table | 2 provisional ids with no kind, `analyzer:local:e-8842` (Step 4) and `archivekb:local:e-2210` in the federation scenario. KINP §6 offered that form until 0.6.0. The present spelling is `analyzer:local:ent:e-8842`; the steps are left as walked |
| Refused, correctly | 7 are legacy or example text about another form (`analyzer:run/1a2b`, `subscribe:world/…`, `hf:model:…`, `wikidata:ent:Q517` quoted as a wrong spelling); 11 are cut off by an ellipsis or a placeholder |
| Refused, and a real defect | 11 strings with a kind KINP §3.1 does not have: `refkb:model:…`, `orchestrator:model:…`, `provider:org:…`, `kgp:pack:…`. All come from KFT's examples. On the board as `kft-kind-segments` |

**Spellings the grammar's shape admits and the encoding rule refuses:** `refkb:ent:%6eapoleon`, `x:ent:%ff`,
`x:ent:%2e`, `x:ent:e%cc%81`. The first text of §3.5 left them to the reader, and a review caught it.

**Hostile cases.** `%C3%A9`, a literal `Q517`, `wikidata:Q517`, a leading `-`, an unknown shape
(`a:b:c:ent:x`), a kind as a prefix (`ent:ent:x`) and a world inside a world are refused. `%51wen`, `a%3bb`,
`%7ea`, `%2dq`, `a%25b` and a fork whose name contains an encoded `;` survive the normalizer and come back
as they were.

| Leg | Against 0.6.0 / 0.8.1 | Result |
|---|---|---|
| Step 1's anchor | `same_as(refkb:ent:napoleon-i, wikidata:ent:q517)` has one spelling. Asserted by two participants of one identity authority it is one claim, since KGP §3.1 fixes the link's world; by participants of two authorities it is two, which the equivalence view reads alike | **holds**, within one authority |
| The trial's *Élodie* | `…:ent:npc-%c3%a9lodie` only. The uppercase form is not an id | **holds** |
| **R3** the projections | Each record is its own node, so the golden pack's two `cine:commands` records keep their confidence, licence and agent apart. Two producers of one relation emit one predicate IRI | **holds in the text**; no reader has run it |
| A pack's `dialect` | The golden pack is `grounding-only` though it holds a `located_in` fact, which is `horn-safe` in the registry | **holds** |

**What it costs downstream.** The reference implementation refuses a relation above the consumer's tier and
computes a pack's dialect as the highest of its relations', which §5 now says is over-declared; its identifier
grammar admits no triplet; and it hard-codes the old schema and `kgp:` roots. Those are its own changes to make
([ADR-0001](../decisions/ADR-0001-control-plane-topology.md)). Until **KGP 0.9.0** both `kgp:` roots are read,
and a schema `$id` is a name inside the document it ships with, so a vendored copy keeps working as it is.

**No count closes.** KINP's count gains the grammar as a clause with no encoded assertion. KGP's is unchanged
in number: the round-trip fixture's owed extension now covers `kgp:holdsLicenseClass`, the record node, the
relation IRI and the new root together.

## Lifecycle leg — withdrawing, replacing and restoring (2026-12-25)

Step 6 reserved `retracts` and `supersedes`, and no walk had ever used them. This leg does, over a claim two producers hold:
`commands(npc-renaud, unit-9)` in `alderforest`, asserted by the analyzer (`A`) and by the archive (`B`). Both ids have the one hash `h`.

| Step | What happens | What must follow (KGP §6.1) |
|---|---|---|
| L1 | `A` retracts `A:claim:h` | `A`'s assertion is withdrawn. `B`'s stands, so the claim is still held, on `B`'s word alone |
| L2 | `A` retracts `B:claim:h` | nothing is withdrawn. The record is an opinion, and may go to review |
| L3 | the delta with L1 arrives before the snapshot with the claim | the same end state as in order |
| L4 | `A` asserts the claim again, later | the claim has its old id. The new record is in force, with its own confidence and license, and the first record is history |
| L5 | `A` supersedes `A:claim:h` with `A:claim:k`, then retracts `k` | neither `h` nor `k` is in force from `A` |
| L6 | `A` retracts its own retraction of L1 | no effect. L4 is the way back |
| L7 | the claim was `exportable` and `A` marks the withdrawal `local-only` | not conformant: whoever has the claim would never learn |
| L8 | a consumer filters at confidence 0.9, and the withdrawal says 0.6 | the withdrawal is applied first, so the claim goes |
| L9 | a consumer that missed the delta takes `A`'s next snapshot | the withdrawal is in it |
| L10 | `A` withdraws a `same_as` that joined two entities | where nobody else asserts the link, it leaves the closure, and facts that crossed it no longer do |

**Walked by hand, 2026-12-25, by a reader who had not written the text: every step holds, on the third version of KGP §6.1.** The first let a
restored claim bring its old records back and gave a relay no duty. The second owed a withdrawal to readers who may not see it. No runner has
executed this leg, and no encoding asserts it.
