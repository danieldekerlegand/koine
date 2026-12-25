# Koine Grounding-Pack Protocol (KGP)

**Spec version:** 0.8.2
**Status:** candidate
**Last updated:** 2026-12-25
**Applies to:** knowledge authorities (producer/authority), knowledge producers and consumers,
and control-plane hosts that broker packs on behalf of agents.
**Depends on:** [`identity.md`](identity.md) (KINP 0.6.x) — uses its identifiers, envelopes,
worlds, and resolution semantics; **satisfies KINP's normative dependency on claim
normalization (KINP §6, delta B).**

> The **knowledge data plane**. A GroundingPack is the unit in which facts move between
> participants: authority → consumer (grounding real-world knowledge), media producer →
> authority (knowledge extracted from ingested media), world producer → authority (facts
> contributed by fictional worlds). KINP makes cross-participant *identity* possible; KGP makes
> cross-participant *knowledge transfer* possible, and its §3 Normalization is what makes
> content-addressed claim dedup (KINP §2/§6) actually work.

KGP generalizes the shape that grounding bundles converge on independently — a manifest plus
claims plus provenance, exported to Prolog / Datalog / probabilistic backends — into one
ratifiable contract, so that a producer's export is any consumer's import.

---

## 1. Scope

KGP defines:
- the **GroundingPack** bundle: manifest + contents + content-addressed pack id (§2),
- **claim normalization** — the normative byte-canonicalization that produces a `claim` id
  (§3), and why that canonical is a byte discipline rather than a graph model (§3.4),
- **serializations**: TSV (canonical), JSON, Prolog facts, and projections to
  Neo4j / Datalog / ProbLog and to RDF-star / W3C PROV / JSON-LD (§4, §4.1),
- **dialect & portability tiers** governing what a consumer may safely ingest (§5),
- **directionality**: snapshot vs. delta/subscription (§6),
- **confidence, provenance, license & egress filtering** (§7),
- the per-role **producer/consumer mapping** (§8).

KGP does **not** define media/asset transfer (that is `media-interchange.md`), reasoning
semantics, or storage engines.

**Upstream pins.** KGP names external standards in three normative places — §4.1's annotation
statement model and vocabulary (RDF-star, W3C PROV-O, W3C OWL-Time, DCMI Metadata Terms, XSD datatypes, JSON-LD as a wire form) and §7.1's
SPDX licence identifiers, joined since 0.8.0 by RFC 8785 for number form and JSON cells (§3.2 rule 5,
§4.2), Unicode for NFC and ISO 8601 for date/times (§3.2) — and one rationale place, §3.4's argument from RDF / RDFC-1.0. Every one
of those is pinned to a version or dated revision in
[`../docs/reference/upstream-standards.md`](../docs/reference/upstream-standards.md), which is the **table of record**
and carries the drift-check cadence; the clauses below cite the standards by name and do not
restate their versions, so there is one place a pin can be wrong. A pin says what KGP was validated
against, not that the upstream is frozen — see [`README.md`](README.md) § *External standards — the
pin rule*.

---

## 2. The GroundingPack bundle

A GroundingPack is a content-addressed, self-describing bundle of knowledge, all scoped to
one or more **worlds** (KINP §5). Logical shape:

```jsonc
{
  "kgp_version": "0.8.0",
  "pack_id": "sha256-7b1e…",            // hash of the pack head + canonical records (§2.1)
  "producer": "refkb",                  // KINP namespace
  "worlds":   ["refkb:world:consensus-reality"],
  "kind":     "snapshot",               // "snapshot" | "delta"  (§6)
  "basis":    null,                     // for delta: the pack_id this delta applies against
  "dialect":  "grounding-only",         // portability tier (§5)
  "entities":  [ /* entity records (§2.2) */ ],
  "assertions":[ /* assertion records: KINP §7.1 envelopes + pack members (§2.2) */ ],
  "links":     [ /* equivalence + lifecycle relations: same_as/based_on/part_of/…/retracts */ ],
  "provenance":[ /* W3C-PROV-shaped activities/agents referenced by assertions */ ],
  "manifest":  { "counts": {…}, "created": "2026-07-18T…", "signing": {…}, "license_policy": {…} }
}
```

- **`assertions`** carry the full KINP assertion envelope (world, subject/relation/object,
  confidence, valid_time, prov). Their `id` is the normalized content hash (§3).
- **`links`** are assertions using KINP's reserved relations. The list is closed, because placement
  changes the `pack_id`: `same_as`, `exact_match`, `based_on`, `world_aligns_with`, `part_of`,
  `instance_of`, `retracts` and `supersedes` go in `links`. **Every other relation goes in
  `assertions`**, one added to the registry later included.
- **`entities`** are the referenced entity records (§2.2). An entity's attributes and its external
  anchors are *assertions* (`exact_match` / `same_as` in `links`), not inline scalars, so nothing
  escapes provenance.
- **License** rides on records: every entity/assertion record carries an SPDX `license`, and
  the manifest carries a `license_policy` (which licences the pack holds, and how many of each; §2.1).
  See §7.1.
- **`provenance`** is PROV-*shaped* in the bundle and is named in W3C PROV's own vocabulary
  only in the RDF projection (§4.1); the bundle itself carries no RDF dependency.

### 2.1 Pack identity (NORMATIVE)

```
PACK_INPUT :=  "kgp-pack/1" LF
               HEAD LF
               "entities.tsv"   LF  <the bytes of entities.tsv>
               "assertions.tsv" LF  <the bytes of assertions.tsv>
               "links.tsv"      LF  <the bytes of links.tsv>
               "provenance.tsv" LF  <the bytes of provenance.tsv>
pack_id    :=  "sha256-" · lowerhex( SHA-256( PACK_INPUT ) )
```

`LF` is the single byte `0x0A`. The four files are the canonical TSV of §4.2, whose bytes §4.2 fixes
completely, row order and final `LF` included; a file with no rows is its header line. `HEAD` is the
JSON object with exactly the members `basis`, `dialect`, `kind` and `worlds`, serialized per RFC 8785
(§4.2, *JSON cells*). `basis` is `null` for a snapshot, and `worlds` is sorted ascending by Unicode
code point with duplicates removed.
`worlds` is **exactly the set of `world` values its assertion and link records carry**, an equivalence link's
included (§3.1), so it is not a second thing two producers can disagree about. A pack holding neither kind of
record names the one world its producer declares (KINP §5). A consumer MUST check it against the records and
reject the pack, with a report, on a mismatch. A JSON pack that lists `worlds` in another order, or repeats one, is converted. A pack received in another encoding is converted to the TSV and
hashed there; no other encoding has a `pack_id` of its own.

**What is inside.** Every record, and the four envelope members that change what a consumer does with
them: a delta is not a snapshot, a delta against one `basis` is not a delta against another, and a
pack's world scope and dialect tier decide whether it may be loaded at all.

**What is outside, and why.** `manifest`, `producer` and `kgp_version`:

- `manifest.created` is a clock reading, and `manifest.signing` is made over the `pack_id`.
  `manifest.counts` (the rows of `entities`, `assertions` and `links`, after identical rows are
  dropped; `provenance` is not counted) and `manifest.license_policy` (over the same records: each `license` value present, with
  the number of entity, assertion and link records carrying it) restate the records. Both are
  required, and a consumer MUST check them against the records and reject the pack, with a report, on a mismatch.
- `producer` says who shipped the pack. It is **not** authenticated by the `pack_id`; a signature
  (§9 decision 3) is what binds it.
- `kgp_version` selects the layout above. A change to the layout moves the first line of
  `PACK_INPUT`, never this one in place.

A consumer MUST recompute the `pack_id` of a pack declaring `kgp_version` 0.8.0 or later, and MUST
reject the pack, with a report, where it disagrees. A member of the envelope that this version does not
name is outside the hash; it is written to `manifest.json` and kept.

So two participants holding the same records under the same head compute the same `pack_id`, whenever
and wherever they build the pack. That is a statement about **records**, not facts: two producers
that independently assert one fact emit two records, because their `prov` differs. It is the `claim`
id (§3) that converges on the fact.

A `pack_id` minted under 0.7.0 or earlier was not reproducible from the text and is not recomputable
under this rule. It stays a valid opaque reference in `basis` and in an archived record; a consumer
MUST NOT reject a pack declaring `kgp_version` 0.7.x or earlier because its `pack_id` disagrees with
the formula above.

### 2.2 Records (NORMATIVE)

KINP defines the assertion envelope (KINP §7.1) and the asset envelope (KINP §7.2). It defines no
entity envelope, because an entity's identity is minted and what is known about it is asserted (KINP
§2). A pack still has to carry rows, so their shape is fixed here. The machine-readable twin is
[`../schemas/grounding-pack.schema.json`](../schemas/grounding-pack.schema.json).

**An assertion record** (`assertions[]`, and `links[]` with the same shape) is the KINP §7.1 envelope
with its names unchanged, plus the members a pack adds:

| Member | Required | Meaning |
|---|---|---|
| `id` | yes | `<namespace>:claim:sha256-<hex>` — the asserting participant's namespace, then the `claim` id (§3.1) |
| `world`, `relation`, `subject`, `object` | yes | the claim. `subject` is argument 1 and `object` argument 2 of the registry's `arg_roles`; for a `symmetric` relation they are the operands **in §3.2 rule 2's sorted order**, so a record never holds a pair in one order and its hash in the other. An `id`-typed argument is its CURIE. A literal argument is the plain JSON value of its registry type: a string for `string` and `datetime`, a number for `decimal`, a boolean for `boolean`, and for `integer` a number, or a string of digits where its magnitude exceeds 2^53 − 1 |
| `confidence` | yes | this assertion's confidence, 0 to 1 |
| `prov` | yes | the KINP §7.1 `prov` object: `agent`, `activity`, `asserted`, and optionally `method` |
| `license` | yes | §7.1 |
| `egress` | no | §7.2; absent reads `exportable` |
| `valid_time`, `embedding`, `embedding_model` | no | per KINP §7.1. An open side of `valid_time` is `null`; with both sides open the member is absent |
| `provenance` | no | the acquisition record, below |

**One record is one assertion by one participant.** Two producers asserting the same claim are two
records whose `id`s differ in the namespace and agree in the hash, each with its own `confidence`,
`prov`, `license` and `valid_time`. A merge (§3.3, §7) is the **grouping** of records by hash. It
rewrites none of them, so no rule is needed for which `license` or `confidence` wins, and *a claim's
`prov` records* elsewhere in this spec means the `prov` of each record in the group. A pack relaying
another participant's assertion keeps that participant's `id`; the pack's `producer` never replaces
the namespace.

**An entity record** (`entities[]`):

| Member | Required | Meaning |
|---|---|---|
| `csid` | yes | the entity's canonical KINP CURIE, world-scoped or provisional-local forms included |
| `entityType` | yes | the entity's type as a short token: the [`../registry/entity-types.tsv`](../registry/entity-types.tsv) token where one applies, otherwise the producer's own |
| `fields` | yes | an object of descriptive values for display and matching, such as a label; `{}` when there are none. It **asserts nothing**: a consumer MUST NOT treat a member of `fields` as a fact, and a producer MUST emit anything it means as one as an assertion |
| `provenance` | yes | the acquisition record, below |
| `license` | yes | §7.1 |
| `egress` | no | §7.2; absent reads `exportable` |

**`prov` and `provenance` are two objects that answer two questions.** `prov` is KINP's: *who
asserted this, by which activity, when*. `provenance` is the acquisition record: *where the material
came from* — `source`, `confidence`, and optionally `source_url`, `retrieved_at` and `reproduction`
(§7.1.1). An assertion is made, so it always has a `prov`; an entity record is gathered, so it
carries a `provenance`. Neither substitutes for the other, and no member of one is copied into the
other. Where an assertion record carries a `provenance` too, its `provenance.confidence` MUST equal
the record's `confidence`, which is the one §7 filters on.

**A `provenance[]` element** describes an agent or an activity the records' `prov` names: `id` (its
KINP CURIE), `kind` (`agent` or `activity`), and any further descriptive members. It is optional per
agent and activity. A consumer MUST NOT reject a pack because a `prov` names one the list omits.

**Packs from before 0.8.0.** The schema keeps accepting the earlier assertion shape, `provenance`
without `prov`, in a pack that declares `kgp_version` 0.7.x or earlier. A pack that declares 0.8.0 or
later MUST carry the shape above.

---

## 3. Normalization (NORMATIVE)

> This section satisfies KINP §6 / delta B. It is load-bearing: cross-producer claim dedup
> works **only** if every producer reduces a claim to the identical byte string before
> hashing. A claim hashed under any other rule is non-conformant.

### 3.1 What is hashed

The `claim` id is a hash of **only the claim's identity-bearing content**:

```
HASH_INPUT :=  world_curie · "|" · relation · "(" · arg1 · "," · arg2 · … · ")"
claim_id   :=  "sha256-" · lowerhex( SHA-256( UTF8( HASH_INPUT ) ) )
```

`·` is concatenation and adds nothing. The four separators are the single ASCII characters bar `|`, open parenthesis `(`,
comma `,` and close parenthesis `)`. `HASH_INPUT` has no space or line break around any of them, no byte-order mark and no
trailing newline. §3.3's test vectors print it exactly.

**The `claim` id is the bare hash; an envelope's `id` attributes it (NORMATIVE).** `claim_id` has no
namespace in it. The KINP form `<namespace>:claim:sha256-<hex>` (KINP §3.2, KINP §7.1) is what a record
carries: the same hash, with the namespace of the participant that asserted it in front.

- Two records state the **same claim** if and only if the `sha256-<hex>` parts of their ids are equal.
  Comparing, deduplicating and merging claims MUST use that part alone. A consumer MUST NOT read two
  namespaces over one hash as two claims, and MUST NOT rewrite one namespace into the other: the
  namespace says who asserted it.
- "The same `claim` id" everywhere in this spec means the same `sha256-<hex>`.
- Where a claim is itself an argument (`retracts`, `supersedes`) the argument is the **namespaced**
  CURIE, emitted under rule 3 like any other. It names one participant's assertion of the claim, so
  withdrawing it leaves another participant's assertion of the same claim standing.
- Argument 1 of `retracts`, the registry's `retraction`, is the `activity` CURIE of the run that
  withdraws the claim. It is never the record's own `claim` id, which cannot contain itself.
- Where an argument is a claim, the record's `world` is **that claim's world**, and where both are, it is the world of
  argument 2 as hashed (for `supersedes`, the superseded claim). This holds for every relation, an equivalence link between claims included, so two participants
  withdrawing one assertion do not disagree about where the withdrawal holds.
- An **equivalence link** (`same_as`, `exact_match`, `based_on`, `world_aligns_with`) says which ids denote
  one thing, which is not a fact inside some world its asserter may pick. Its `world` is therefore fixed by its
  arguments, in the order they are hashed: the world the first world-scoped argument is scoped to
  (`worldsim:world:alderforest` for `…:alderforest:ent:npc-renaud`). Where no argument is world-scoped, a pair
  of world ids included, it is the `consensus-reality` world of the asserter's own identity authority (KINP
  §5), or the asserter's declared default world where it has designated no authority (KINP §6). A producer MUST NOT emit such a link under another world. So participants of one authority reach one id
  for one link, and participants of two reach two for a link between unscoped ids, as KINP §6 has it for every
  other claim. The links still agree: an equivalence view reads their arguments.

**Excluded from the hash** (metadata *about* the claim, not the claim's identity):
`confidence`, `embedding`, `valid_time`, and all of `prov`. Consequence — and this is the
point: the *same* fact asserted by two producers with different confidence/provenance mints
the *same* `claim` id and therefore **merges**, while their provenance records both survive
(§7).

### 3.2 Canonicalization rules

1. **Relation** — a name drawn from the shared **relation registry** (`registry/relations.tsv` and
   `registry/relations/<domain>.tsv`, added to by PR), emitted exactly as the registry's `relation`
   column spells it. A core relation is bare (`located_in`); a domain relation **includes its
   prefix** (`cine:commands`, never `commands`). A name in no registry file is not a relation. Arity, the semantic order of arguments, **and the
   canonical *type* of each argument position** are fixed by the registry, so neither argument
   order nor **which of the rules below an argument is emitted under** is producer-dependent.
   The registry's `arg_types` column is positional and parallel to `arg_roles`
   ([`../registry/README.md`](../registry/README.md)): the token at position *i* types argument
   *i*, and it **selects the rule** — `id` selects **rule 3**, and every other token
   (`string`, `integer`, `decimal`, `boolean`, `datetime`) selects the **rule 5** branch it
   names. A producer MUST emit an argument under the rule its position is typed with, and MUST
   NOT infer the type from the argument's own syntax, from a grammar's whitespace rule, or from
   what the value looks like.
2. **Symmetric relations** (`same_as`, `co_occurs`, …; flagged in the registry) — the two
   operands are sorted ascending, **lexicographically by Unicode code point** of their canonical
   form, before emission, so `same_as(a,b)` and `same_as(b,a)` hash identically. That order equals
   the order of the UTF-8 bytes. It is never a locale-aware or numeric-aware collation:
   `…:banner-100` sorts before `…:banner-9`.
3. **Identifier arguments** — the rule for a position the registry types `id`, and for no
   other. Emitted as the **canonical CURIE**, never the IRI, in the one spelling KINP §3.5's grammar
   admits: lowercase throughout, a percent triplet's hex digits included, and nothing encoded that the
   grammar admits literally. An external authority's id is spelled as KINP §4.4 fixes
   (`wikidata:ent:q517`). An argument the grammar does not admit is not canonicalizable. A provisional-local id is emitted as-is (it will re-normalize post-reconciliation
   — KINP §6).
4. **World** — the claim's world as a canonical CURIE, prepended as shown. A claim with no
   explicit world uses the producer's declared default world (KINP §5). An equivalence link never does by
   default; §3.1 fixes its world.
5. **Literal arguments** — the rule for a position the registry types with a literal token,
   and for no other. **The token names the branch**; a producer does not choose among the
   branches below, it reads which one applies:
   - *string*: NFC, over code points assigned in the Unicode version KINP §3.5 pins, wrapped in `"`, inner `"` and `\` backslash-escaped; no other escapes, so a
     line break or tab inside the string stands as itself. This is **not** a JSON string.
   - *integer*: base-10, no leading zeros, no leading `+`, `-0` → `0`.
   - *decimal*: the value as an IEEE 754 binary64 number, as RFC 8785 takes it, serialized as its §3.2.2.3 does, which
     is ECMAScript's Number-to-String: shortest round-tripping digits, positional from 1e-6 up to but
     not including 1e21, otherwise an exponent with a lowercase `e` and an explicit sign (`1e+21`,
     `1e-7`). `-0` → `0`. A NaN or an infinity is not canonicalizable.
   - *boolean*: `true` / `false`.
   - *date/time*: ISO-8601 in **UTC**, `Z` suffix, millisecond precision fixed
     (`2026-07-17T12:00:00.000Z`); finer digits are truncated, not rounded.
     The year has four digits, or a sign and six digits outside 0000–9999 (`-000043-03-15T…`, where
     year `0000` is 1 BCE). Seconds run from 00 to 59: a leap second has no
     form here, and a producer that holds one refuses it or resolves it to an instant it can state. A value with no time or no UTC offset is not a date/time: a producer
     resolves it to an instant first, and a reader MUST NOT assume an offset.
   - *typed literal*: `value^^type-curie` (e.g. `"42"^^xsd:integer`) when a bare literal is
     ambiguous — a condition that **cannot arise for a claim argument**, because rule 1 has the
     registry name the branch. A producer MUST NOT emit the `^^` form for a registry-typed
     argument position; the bullets above are exhaustive there. (The form remains available where
     a literal appears outside `HASH_INPUT` — a projection annotation, §4.1 — and carries no
     claim identity.)
6. **No insignificant whitespace** anywhere in `HASH_INPUT`, and none around a separator.
7. **Hash** — SHA-256 (pinned in the same table), lowercase hex, `sha256-` prefix. (Assets may use `blake3-` for large
   bytes per KINP §6; claims are small — SHA-256 is mandated for interoperability.)

**Where this section and RFC 8785 meet, and where they part (NORMATIVE).** RFC 8785 (JCS) is pinned in
[`../docs/reference/upstream-standards.md`](../docs/reference/upstream-standards.md) and used twice:
for the *decimal* form above, and for JSON inside a pack (§2.1, §4.2). `HASH_INPUT` itself is not JSON
and is not JCS output. Three differences would each mint a different id if a producer missed them:

- **Unicode.** JCS preserves a string as it is and performs no normalization. Rules 3 and 5 require
  **NFC first**. A producer that hands decomposed text to a JCS library and hashes the result has
  skipped a step.
- **Strings.** JCS escapes control characters. Rule 5 escapes only `"` and `\`.
- **Integers.** JCS numbers are binary64. An `integer` argument is exact at any size and never takes
  an exponent.

**A position the registry does not type (NORMATIVE).** Rule 1 reads a fact out of the registry, so
it has to say what happens when the fact is not there. Every relation published in
[`../registry/`](../registry/) is typed at every position — 31 of 31 relation names across the core
file and the four domain files as of 2026-09-12 — so this rule does not bite on a current copy.
It bites on the two cases that exist anyway: a **stale registry copy** taken before the `arg_types`
column, and a relation a participant minted in an extension of its own that did not type it.

- An argument position carrying no `arg_types` token is **not canonicalizable**. A producer MUST
  refuse to mint a `claim` id for a claim over that relation, and MUST obtain a registry copy that
  types the position (or publish the missing types before asserting the claim).
- There is **no default and no fallback**. `id` is not a default, `string` is not a default, and
  the value's own syntax is not evidence — the whitespace-free rendering of a short span is exactly
  the heuristic that produced the divergence this rule exists to stop
  ([INT-3](../docs/reference/interop-trial.md#c3-is-an-argument-a-curie-or-a-literal-int-3-new-blocking)).
- A consumer that receives a claim over a relation **its own** copy does not type MUST NOT
  re-derive or verify the `claim` id against a guessed type. It refuses the claim, or retains it
  **unmerged** with the divergence recorded; it MUST NOT merge it onto a re-derived id.
- Failing closed is the cheap side of this trade. The cost of refusing is fetching a current
  registry; the cost of guessing is a `claim` id no other participant mints, which merges with
  nothing and is discovered only by its absence.

### 3.3 Worked example

The world producer's claim and the knowledge producer's extracted claim from the pressure test
converge **iff** their entity references have been reconciled to the same canonical ids first:

```
world = worldsim:world:alderforest
relation = cine:commands   (registry arity 2, order: commander, force)

Before reconciliation (distinct — expected):
  worldsim:world:alderforest | cine:commands(worldsim:world:alderforest:ent:npc-renaud,
                                         worldsim:world:alderforest:ent:army-of-ash)
  worldsim:world:alderforest | cine:commands(analyzer:local:ent:e-8842,
                                         analyzer:local:ent:e-8842-army)
      → different HASH_INPUT → different claim_id   ✔ (KINP §6: convergence not yet possible)

After the resolver links e-8842 → npc-renaud and the extracted claim is re-expressed:
  both →  worldsim:world:alderforest | cine:commands(worldsim:world:alderforest:ent:npc-renaud,
                                                 worldsim:world:alderforest:ent:army-of-ash)
      → identical HASH_INPUT → identical claim_id → MERGE, provenance from both retained ✔
```

The blocks above are wrapped and spaced for reading. The bytes are vector V1 below.

**Test vectors (NORMATIVE).** Each `HASH_INPUT` is one line, printed exactly, with no trailing
newline. A producer whose implementation does not reproduce all four ids is non-conformant.

```
V1  a domain relation, two identifier arguments
    worldsim:world:alderforest|cine:commands(worldsim:world:alderforest:ent:npc-renaud,worldsim:world:alderforest:ent:army-of-ash)
    sha256-f9993df20972ff4437b3189561ece6d2dbf2e52832bcf40b6684df0189412154

V2  a symmetric relation, asserted as co_occurs(…banner-9, …banner-100)
    worldsim:world:alderforest|co_occurs(worldsim:world:alderforest:ent:banner-100,worldsim:world:alderforest:ent:banner-9)
    sha256-0ff0bd9ca0dd5b8a90f566ac263d0f4f674b51b1a6d451a3a2bc976163c36d66

V3  a string argument
    worldsim:world:alderforest|cine:reads(mediastore:ent:frame-9,"EXIT")
    sha256-1893b75a06fa5a3ecee321795a7cf0f484f20934b240109255b733da3af726d2

V4  a string argument with a quote, a backslash, and an â supplied decomposed (U+0061 U+0302)
    and emitted composed (U+00E2); the text is:  He said "hâte-toi" \ go
    worldsim:world:alderforest|cine:says(worldsim:world:alderforest:ent:npc-renaud,"He said \"hâte-toi\" \\ go")
    sha256-848cc061c266c3022880600f371731912feed2aeb05ab852629cd630e12b0cea
```

No published relation types a position `integer`, `decimal`, `boolean` or `datetime`, so those
branches have no claim vector. The *decimal* branch by itself: `100.0` → `100` · `0.1` → `0.1` ·
`-0` → `0` · `1e16` → `10000000000000000` · `1e21` → `1e+21` · `0.000001` → `0.000001` · `1e-7` →
`1e-7`.

**The second worked case — a literal-typed position, settled.** The example above turns on
*reconciliation*; this one turns on *typing*, and it is the case the registry column was added for.
`cine:reads` is published with `arg_roles = frame|text` and `arg_types = id|string`, so one
observation — the on-screen text `EXIT` read from a frame — has exactly one canonical form, and it
is the same one for every producer:

```
world = worldsim:world:alderforest
relation = cine:reads   (registry arity 2, order: frame, text; types: id, string)

CONFORMANT — rule 1 types argument 2 `string`, so rule 5's string branch applies:
  worldsim:world:alderforest|cine:reads(mediastore:ent:frame-9,"EXIT")
      → sha256-1893b75a06fa5a3ecee321795a7cf0f484f20934b240109255b733da3af726d2

NON-CONFORMANT — argument 2 emitted under rule 3, as a minted entity:
  worldsim:world:alderforest|cine:reads(mediastore:ent:frame-9,mediastore:ent:txt-exit-0001)
      → sha256-a5155f18d2570290228cc4c51503233ce471a6896a869669744002b839ea50d2

NON-CONFORMANT — argument 2 emitted under rule 5's typed-literal form:
  worldsim:world:alderforest|cine:reads(mediastore:ent:frame-9,"EXIT"^^xsd:string)
      → sha256-f6f292b740e407ba4f34d131eee5e9ae49b4e04a10feb7cdc063e75f19be9c69
```

Three renderings of one observation, three `claim` ids, and **two of the three are now wrong rather
than merely different**. That is the whole content of this fold: before it, all three were readable
out of §3.2 and a producer that emitted the second was *differently opinionated*; after it, the
registry names the branch, so such a producer is **non-conformant** and its claim ids merge with
nobody's. The second rendering is the worse of the two — it also **mints an entity**, so the two
producers disagree about how many *things* exist as well as about the claim's identity — and the
third is the split that survives even between two producers who both read the position as a literal,
which is why rule 5's `^^` form is closed off for a claim argument rather than left to judgement.

A producer whose adapter reaches the second or third rendering by falling back to a grammar rule —
notably the `csid` no-whitespace rule, which renders a single-token span as an identifier — does not
have a different reading of §3.2. It has a defect, and the registry row is where it is settled.

### 3.4 Why the canonical is a byte discipline (rationale, INFORMATIVE)

A claim is structurally a provenance-stamped, world-scoped, named-graph triple — the same object
RDF 1.2 / RDF-star, W3C PROV, and JSON-LD already model. That KGP nonetheless canonicalizes to
bytes of its own is a decision, not an omission:
[ADR-0006](../decisions/ADR-0006-kgp-rdf-prov-jsonld-relationship.md) weighed adopting those
standards as the canonical against retaining this one, and retained it **because all three sit
above the layer where claim identity lives** — they are graph and annotation models, and §3 is a
byte discipline a graph model does not supply. The concrete requirements they do not meet
natively, which is also the test to re-apply if any of them changes:

| Requirement | Why the standards do not serve it natively |
|---|---|
| **Statement-level content-addressed identity that *excludes* its own annotations** (§3.1) | RDF-star can *express* the identity-vs-metadata split; it does not *canonicalize* it. W3C RDF Dataset Canonicalization hashes a *dataset*, and a graph carrying a claim's annotations hashes `confidence` and `prov` **into** the id — destroying the §3.3 cross-producer merge. A per-statement byte profile is required either way. |
| **Byte-reproducibility across independent producers** (§3.2) | RDF distinguishes lexical form from value and mandates no Unicode normalization for literals, so equal values need not be equal bytes. The literal, IRI, and symmetric-operand rules of §3.2 are needed under any syntax. |
| **Probabilistic reasoning over `confidence`** | SPARQL has no probabilistic semantics; confidence-as-probability is served by the ProbLog projection (§4), which the canonical feeds directly. |
| **Egress gating enforced at pack construction** (§7.2) | RDF has no notion of a statement that must not cross a boundary. Gating is a property of the *bundle-building step* — which a graph model does not have and the pack manifest (§2) does. |
| **Minting without a resolvable context** | JSON-LD term expansion depends on a context document; a content-addressed id must not depend on a document that can change. §3 depends only on the immutable relation registry (§3.2, §9 decision 1). |
| **A canonical reviewable as a line diff** | Structural for TSV (§4); not a property any of the three standards offers. |

**The nearest prior art, and the inversion it makes explicit.** The closest ancestor of §3 is not
any of the three standards above but the **nanopublication**, which identifies an assertion together
with its provenance and publication info by a **Trusty URI** — a content hash folded into the
identifier, the same instinct as the content-addressed `claim` id. The difference is *what gets
hashed*, and it is decisive. **A Trusty URI hashes all four graphs — head, assertion, provenance,
and pubinfo** — so two producers asserting the **identical** triple mint **different** identifiers,
because their provenance and publication info differ: the identifier fingerprints a **publication
event**. KGP inverts that. §3 normalization is defined over the claim's subject, relation, object,
and world **only**; provenance travels *beside* the claim as a repeated `prov` record and never
enters claim identity (§3.1). Two independent producers therefore **converge on one claim id**, and
their provenance records merge onto it (§3.3) — the property cross-producer merge requires, and the
one a Trusty URI cannot provide by construction. This is a difference of **unit of interest**, not a
quality claim: where the unit of interest is the *publication*, nanopublications are the better
model and a producer whose problem is publication attestation should use them; KGP's unit of
interest is the **claim**, so its identity had to invert. The same reasoning is why a
*dataset*- or *publication*-granular canonicalization is the wrong thing to delegate identity to —
the first row of the table above, arrived at from the other direction — and it holds independently
of what the W3C canonicalization stack later covers.

**The packaging prior art does not reach this layer either.** The other body of work a reader may
expect to see retire §3 is **Frictionless / Data Package**, which standardizes how *files* are
packaged and typed — resources, dialects, and table schemas — and is a good answer to the question
"what is in this bundle." It is cited and **dismissed**, for a reason narrower than fit: it
discharges **no clause** of §3 (claim identity), §3.3 (cross-producer convergence), or §7
(confidence, license class, and egress class as filters). A Data Package can describe the TSV of
§4 as a tabular resource, and a producer is free to ship one alongside a pack; doing so **renames a
container without removing a single normative obligation** — the pack manifest (§2) would still
have to carry the id, the policy, and the egress gate, and §3 would still have to mint the claim
id. Packaging and identity are different layers, and only the first is occupied.

Two consequences follow, and both are normative elsewhere in this spec rather than here:

- The conformance floor stays where §5 puts it — minting a conformant claim id requires a hash
  function and the relation registry, **not** a JSON-LD processor or context resolution. A
  tabular or logic-cored producer is conformant at `grounding-only` with neither.
- The interop those standards offer is not forgone: it is paid as a **specified, lossless,
  round-trip-tested projection** (§4.1), on the same terms as every other projection.

---

## 4. Serializations

One logical pack, several byte encodings. **TSV is canonical** (the tabular source-of-truth
discipline); the others are derived and MUST round-trip losslessly back to it.

| Encoding | Role | Notes |
|---|---|---|
| **TSV** | Canonical, git-diffable, DVC-pinnable | `entities.tsv`, `assertions.tsv`, `links.tsv`, `provenance.tsv` + `manifest.json`; columns, order, escaping and row order in §4.2. The wire default between participants. |
| **JSON** | Ergonomic API transfer (§2 shape, §2.2 records) | Lossless twin of TSV (§4.2). |
| **Prolog facts** | For a consumer with a native Prolog / SWI core | `id/3` terms, `@world(W)` context arg (KINP §5). Tier-gated (§5). |
| **Datalog (Soufflé `.dl`)** | Bulk deductive queries | grounding-only tier. |
| **ProbLog** | Probabilistic reasoning | A record's confidence → that fact's probability; **one fact per admitted `prov` record** — see the ProbLog rule below. |
| **Neo4j property graph** | Visualization / graph queries | entities→nodes, assertions→edges, provenance→edge props; round-trips losslessly. |
| **RDF-star / W3C PROV / JSON-LD** | Consumers on the RDF stack (triplestores, SPARQL endpoints, JSON-LD readers) | Worlds→named graphs, claims→quoted triples, claim metadata→statement annotations, `prov`→PROV terms. Mapping fixed in §4.1; round-trips losslessly over the binary core, with anything it declines to project reported rather than dropped. |

Projection is **one-directional from the canonical pack**; consumers never treat a Neo4j,
ProbLog, or RDF projection as authoritative. The relation registry (§3.2) is the shared
vocabulary all projections agree on.

**ProbLog — one fact per admitted prov record (NORMATIVE).** A claim's provenance is not
single-valued: a merge preserves **all** `prov` records for a shared `claim` id (§7), each
carrying its own `confidence`, while a ProbLog fact carries exactly one probability. The
projection therefore MUST emit **one fact per admitted `prov` record**, where *admitted* means the
records that survive the §7 slice — provenance agent, `confidence` threshold, licence class
(§7.1), egress class (§7.2) — applied at pack construction, before any encoding is emitted. A
claim admitted with two records projects to two facts; a claim all of whose records the slice
rejects projects to none.

- A producer MUST NOT fold several records into a single probability. Choosing an aggregation —
  noisy-or, max, a trust-weighted mixture, or refusing to combine at all — is the **consumer's**
  reasoning policy, made against its own trust model; KGP does not make it, because fixing one
  aggregation here would bake a single probabilistic semantics into an interchange contract that
  has to serve every reasoner.
- Per-record emission is what keeps this projection **lossless per record**, on the same terms as
  the Neo4j / Datalog / RDF-star projections: nothing is averaged away, and the round-trip back to
  the canonical recovers the original multi-record claim. So that the recombination is
  mechanical, each emitted fact's `claim` id and originating `prov` record MUST be recoverable
  from the record channel that already carries confidence, licence, and egress class alongside the
  term — never as extra arguments of the term itself, whose arity is the relation's (§3.2).
- Which records are admitted, and hence how many facts a claim projects to, is a **§7 filtering**
  question, not an identity one: `confidence` and `prov` are excluded from the claim hash (§3.1),
  so no admission outcome changes a `claim` id and the §3.3 convergence result is byte-unchanged
  under every slice.

### 4.1 RDF-star / PROV / JSON-LD projection

Per [ADR-0006](../decisions/ADR-0006-kgp-rdf-prov-jsonld-relationship.md), the mapping onto the
RDF stack is **specified here rather than left to implementers**, so that alignment is testable
instead of asserted. RDF-star supplies statement-level annotation, W3C PROV supplies the
provenance vocabulary this spec's `prov` shape (§2) was already shaped after, and JSON-LD is a
wire form; none of the three is canonical, and none is authoritative on ingest.

**Which RDF-star (NORMATIVE).** The Community Group report of 2021-12-17, pinned in
[`../docs/reference/upstream-standards.md`](../docs/reference/upstream-standards.md). There a *quoted triple* is
the triple itself, used as a subject, and `<< s p o >>` writes it. RDF 1.2 is a different model whose Turtle
gives the same brackets another meaning, so an emitter MUST NOT hand this projection to a reader as RDF 1.2.
**JSON-LD 1.1 has no quoted triple.** In that form each claim's quoted triple is written as one `rdf:Statement`
node with `rdf:subject`, `rdf:predicate` and `rdf:object`, in the same named graph as the triple it describes,
and that node carries what this section puts on the quoted triple. Nothing else changes, and a reader treats
the node and the quoted triple as the same thing.

| KGP construct | Projection |
|---|---|
| a claim's `world` (§3.1) | the **named graph**, identified by the world's KINP canonical IRI (KINP §3) |
| a **binary** relation and its two arguments (§3.2) | the **triple** — the predicate as the relation's IRI (below); identifier arguments as KINP canonical IRIs (KINP §3.5); literal arguments as typed RDF literals per §3.2's types |
| the `claim` id (§3) | an **annotation on the quoted triple** (`kgp:claimId`, below), so an RDF consumer can round-trip back to the canonical and verify the hash |
| each assertion or link **record** of the claim (§2.2) | **one node per record**, linked from the quoted triple by `kgp:record`. A claim two producers assert is one triple with two record nodes. The node is blank: a record's `id` names a claim and an asserter, and one participant may assert a claim twice |
| a record's `id`, `confidence`, `valid_time`, `embedding_model`, `prov`, `license` (§7.1), egress class (§7.2), and the pack's dialect tier (§5) | properties of **that record's node**, under the terms named below. `prov` takes PROV-O terms, the vocabulary its shape came from |
| `embedding`, the acquisition `provenance`, any member this section does not name, and entity records | **not projected**, and the emitter's report says which of them the pack held |
| a relation of arity > 2 (registry extension, §3.2) | **not projected as a bare triple.** The projection is defined only for the binary core; a higher-arity relation is emitted through whatever reification the consuming ecosystem uses, or omitted **with a report** — never silently dropped. |

**A relation's IRI (NORMATIVE).** A registry relation (§3.2) is
`https://w3id.org/koine/relation/<name>`, and a domain relation is
`https://w3id.org/koine/relation/<domain>/<name>`: `located_in` is
`https://w3id.org/koine/relation/located_in` and `cine:commands` is
`https://w3id.org/koine/relation/cine/commands`. The mapping is reversible, because a registry name holds
no `/`. A prefix such as `cine:` in a Turtle document is the document's own shorthand; the IRI is what two
producers must agree on.

**Annotation vocabulary (NORMATIVE).** The table above fixes which KGP construct becomes an
annotation; it is not interop until the annotations are *named*. Two producers that both follow the
structure but mint their own predicates emit structurally identical, mutually unreadable graphs.
The terms below are therefore **normative**: a producer that emits this projection MUST use them,
and a consumer MUST read them.

```
kgp:      https://w3id.org/koine/ns/kgp#       koine-minted, defined by this section
prov:     http://www.w3.org/ns/prov#           W3C PROV-O
time:     http://www.w3.org/2006/time#         W3C OWL-Time
rdf:      http://www.w3.org/1999/02/22-rdf-syntax-ns#     JSON-LD form only: Statement, subject, predicate, object
dcterms:  http://purl.org/dc/terms/            DCMI Metadata Terms
xsd:      http://www.w3.org/2001/XMLSchema#
```

**The `kgp:` root moved at 0.8.1, and until KGP 0.9.0 a consumer reads both.** It was
`https://koine.ecosystem/ns/kgp#`, on a top-level domain that does not exist, so no document could ever be
served there and nobody could be given authority over the name. It now sits under the permanent identifier
KCB already uses (KCB §2.3), and the rule is the same: a producer MUST emit the `w3id.org` form, and until
**KGP 0.9.0** a consumer MUST read either root and MUST treat a term as the same term under both. These are
string keys, so no request to either host is needed. The `/koine/` entry at w3id.org was merged on 2026-08-14
([ADR-0007](../decisions/ADR-0007-self-describing-participant.md), amendment log). It sends an IRI in this namespace to the
specifications' repository, and not to the definition of the single term. A graph under the old root was also written before
record nodes existed: its record properties sit directly on the quoted triple, and a consumer reads them as
those of a single record. If such a triple carries two values for a property that a record holds once, the
pairing is lost, and the consumer MUST report the claim instead of guessing.

The three reused vocabularies above are **pinned by version** in
[`../docs/reference/upstream-standards.md`](../docs/reference/upstream-standards.md) — the terms this table names are
normative, so the documents that define them are too. Their versions live there rather than here.

| Annotation | Term | Value | Reused or minted |
|---|---|---|---|
| `claim` id (§3) | `kgp:claimId` | `xsd:string` — the algorithm-prefixed hash exactly as §3 emits it | **Minted.** No external term carries the obligation that makes this one work — that the id is *re-derivable* from the recovered canonical and MUST be checked against it (rule 2 below). `dcterms:identifier` names any identifier and would not distinguish a content address from an accession number. |
| a record (§2.2) — **since 0.8.1** | `kgp:record`, from the quoted triple to the record's node, once per record | a blank node | **Minted.** RDF-star annotates a triple, and a claim with two asserters needs its confidences, licences and agents kept apart. |
| a record's `id` — **since 0.8.1** | `kgp:recordId` | `xsd:string` — the namespaced claim CURIE as the record carries it | **Minted.** It says whose assertion the record is, which `kgp:claimId` by design does not (§3.1). |
| `prov.method` — **since 0.8.1** | `kgp:method` | `xsd:string`, copied unchanged | **Minted.** PROV-O has no plain-string property for it. |
| `confidence` | `kgp:confidence` | `xsd:decimal`, §3.2's shortest round-tripping form | **Minted.** Neither PROV nor any W3C vocabulary defines a statement-level confidence; the candidates in the wild are ad-hoc, which is precisely the interop gap this row closes. |
| `valid_time` | `time:hasTime` → a `time:ProperInterval` bearing `time:hasBeginning` / `time:hasEnd`, each an instant with `time:inXSDDateTimeStamp` | `xsd:dateTimeStamp`, §3.2's fixed-precision UTC form | **Reused** — W3C OWL-Time. An open-ended interval omits the missing bound rather than encoding a sentinel. |
| `embedding_model` | `kgp:embeddingModel` | the KINP canonical IRI of the model entity (KINP §3.5, §7.1) | **Minted.** The value is an identity-plane reference, so no external metadata term fits; naming the model as an entity keeps it resolvable rather than a bare string. |
| `license` (§7.1) | `dcterms:license` for the SPDX identifier, **and**, until 0.7.0, `kgp:licenseClass` for its §7.1 class | `xsd:string` (SPDX id) / `xsd:string` (one of §7.1's six classes) | **Reused + minted.** The SPDX identifier goes under the established term; the *class* is koine's own admission enum and has no external equivalent. The identifier and the class both travel (the class now under the next row's term), because the class is what §7.1 filters on and the identifier is what a consumer re-classifies from. |
| `license` (§7.1), the classes held — **since 0.7.0** | `kgp:holdsLicenseClass`, emitted **once per class** the identifier holds (§7.1's multi-class rule) | `xsd:string` — a class name defined in [`../policy/license-classes.json`](../policy/license-classes.json); repeatable, unordered | **Minted, superseding `kgp:licenseClass` above.** That term was ratified at 0.5.2 as *one* value from a six-class set that named `permissive` and not `personal`; 0.7.0's class set and its two-class identifiers are a different value space, so by the rule below they are a new term, not an edit. A 0.7.0 producer MUST emit `kgp:holdsLicenseClass` and MUST NOT emit `kgp:licenseClass`, which would force it to pick one class. A consumer reading a graph written under ≤ 0.6.x MAY read `kgp:licenseClass` under its 0.5.2 value space, and SHOULD re-classify from `dcterms:license` either way. |
| egress class (§7.2) | `kgp:egressClass` | `xsd:string` — `exportable` \| `local-only` | **Minted.** No external vocabulary models a boundary-crossing prohibition of this kind; carried for re-checking only (§7.2 — the filter itself ran at pack construction). |
| dialect tier (§5) | `kgp:dialect` | `xsd:string` — `grounding-only` \| `horn-safe` \| `full-prolog` | **Minted.** A koine portability tier with no external counterpart. |
| `prov` (§2, §7) | PROV-O as it stands — `prov:wasGeneratedBy` (the activity), `prov:wasAttributedTo` (the agent), `prov:generatedAtTime` | per PROV-O | **Reused** — W3C PROV. §2's `prov` shape was shaped after this vocabulary, so the projection names it rather than restating it. |

- `kgp:confidence` is typed `xsd:decimal`, whose lexical form has no exponent, so a value that §3.2
  writes with one is written positionally here (`1e-7` → `0.0000001`). The value is the same.
- These terms are **immutable once ratified**, on the same discipline as a published relation
  (§3.2): a change of meaning or value space is a **new term**, never an edit in place, because a
  consumer reading an old graph has no way to tell which reading it was written under.
- The `kgp:` namespace is reserved to this spec and holds annotation terms only. It is not a
  domain vocabulary and never names relations — those live in the registry (§3.2) and reach the
  projection as predicate IRIs, not as annotations.
- An annotation a consumer does not recognise MUST be carried through the round-trip or reported,
  never silently dropped — the same *complete or reported* obligation the projection carries for
  everything else.

Illustrative (KINP §3.4 placeholder namespaces; one claim, two producers):

```trig
GRAPH <https://id.koine.example/world/worldsim/alderforest> {
  ex:npc-renaud cine:commands ex:army-of-ash .          # cine: <https://w3id.org/koine/relation/cine/>

  << ex:npc-renaud cine:commands ex:army-of-ash >>
      kgp:claimId "sha256-f9993df2…" ;
      kgp:record [
          kgp:recordId          "worldsim:claim:sha256-f9993df2…" ;
          kgp:confidence        "1"^^xsd:decimal ;
          prov:wasAttributedTo  <https://id.koine.example/agent/worldsim/simulator> ;
          prov:wasGeneratedBy   <https://id.koine.example/activity/worldsim/gen.4f0c> ;
          dcterms:license       "CC0-1.0" ;
          kgp:holdsLicenseClass "public-domain" ;
          kgp:egressClass       "exportable" ;
          kgp:dialect           "grounding-only"
      ] , [
          kgp:recordId          "analyzer:claim:sha256-f9993df2…" ;
          kgp:confidence        "0.62"^^xsd:decimal ;
          prov:wasAttributedTo  <https://id.koine.example/agent/analyzer/vision-critic> ;
          prov:wasGeneratedBy   <https://id.koine.example/activity/analyzer/1a2b> ;
          dcterms:license       "CC-BY-4.0" ;
          kgp:holdsLicenseClass "attribution" ;
          kgp:egressClass       "exportable" ;
          kgp:dialect           "grounding-only"
      ] .
}
```

Rules:

- The projection MUST **round-trip losslessly** back to the canonical pack for every claim it
  projects, on the same terms as the Neo4j / Datalog / ProbLog projections, and is exercised by
  the same pressure test. What it declines to project MUST appear in the report, so the result is
  *complete or reported* — never silently lossy.
- Because the `claim` id is carried as an annotation and is **not** recomputed from the graph, a
  consumer round-tripping the projection MUST re-derive the id per §3 from the recovered
  canonical and reject any claim whose annotation disagrees.
- The egress **filter** (§7.2) is applied at pack construction and is **never delegated to the
  projection**: `local-only` content is absent from the pack before any projection is emitted.
  The egress class travels as an annotation only so a consumer can re-check it.
- Emitting this projection is **optional** for a conformant producer; a producer that emits it
  MUST emit it per this mapping.

Exercised by [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md)
(*Re-validation — KGP 0.5.0*): under that version's mapping the round-trip holds, the §3.3 convergence result
is byte-unchanged, and the §7 filters survive every encoding. That pass raised two **minor
projection findings** against this section and §4, and **both are now closed**. **KGP-1** — which
`confidence` a claim carrying several `prov` records projects to ProbLog — is closed by §4's
ProbLog rule above: one fact per admitted `prov` record, aggregation left to the consumer.
**KGP-2** — the annotations were fixed in *structure* but named only where PROV supplied the
terms, so two conformant producers could emit structurally identical, mutually unreadable
projections — is closed by the annotation vocabulary above, which names a term for every
annotation this section carries.

With both closed, the last gate before KGP 0.5.x returned to **ratified** was a **machine-checked
round-trip fixture** for this projection: a fixture that takes a canonical pack, emits the RDF-star /
PROV / JSON-LD projection, reads it back, and shows the recovered canonical re-derives the same
`claim` ids (rule 2). The round-trip is desk-verified in prose in that scenario and made a standing
obligation by ADR-0006, but the fixture itself is a **downstream validator** artifact per
[ADR-0001](../decisions/ADR-0001-control-plane-topology.md) — conformance fixtures and validators
live with the implementing runtime, not in koine.

**Gate status (verified 2026-08-28): the fixture has landed and this gate is CLOSED.** The artifact
is `agora` at `af5b7dd3a1201eff70067f45e7824614a81769ac`; reading it against the sentence above,
obligation by obligation and by running and perturbing it rather than by trusting a tasklist's
`passes` flags, is recorded in
[`../docs/reference/kgp-projection-gate-verification.md`](../docs/reference/kgp-projection-gate-verification.md).
All four things this section required are met:

1. a **reader** — `readProjection()` inverts the emitter for each of the three encodings;
2. **rule 2** enforced on the result — every recovered claim's id is re-derived per §3 from the
   **recovered graph**, under the registry's relation signature rather than from a carried hash
   input, and a disagreement is **rejected**, not reported;
3. a corpus wider than one binary claim — four packs × three encodings, twelve round trips, all
   byte-identical, with §3.3's two-producer convergence (two producers, one id, both `prov` records
   retained) and §7's confidence, license and `local-only` filters asserted **per encoding**;
   `local-only` does not occur as a substring in any of the three;
4. a **mutation** test per encoding — and the reading did not take that on the fixture's word.
   Eight perturbations inside §3.1's hashed set (RDF-star ×6, PROV ×1, JSON-LD ×1) were made by
   hand against the delivered code and **every one was refused**, with untouched controls reading
   clean. A rule-2 checker that has only ever seen conformant input is an untripped wire, which is
   why this obligation is stated separately from rule 2 itself.

The check is reproducible from §5 of that record: `make check-knowledge` downstream (152 assertions,
0 failures) and `node knowledge/src/evidence.ts --check` (exit 0, artifact current at
`sha256-27fd7839…b4edb`). Two limits on what the close licenses. It closes **this** gate and nothing
else; and a `ratified` status does not freeze the evidence behind it — the artifact is current only
while that check stays green downstream, and a failure there is a finding against this section,
re-opening it the ordinary way. **Since 0.7.0** that evidence covers `kgp:licenseClass`, the term
0.7.0 supersedes, and not `kgp:holdsLicenseClass`, the term it mints: extending the fixture to a
two-class record is a re-ratification leg (see the 0.7.0 changelog entry). **Since 0.8.1** the same extension
owes the record node, `kgp:recordId`, `kgp:method`, the relation IRIs and the `w3id.org` root.

The tracking marker `64-kgp-projection-roundtrip-fixture` was retired on 2026-08-22 on the
understanding that the gate had closed, and that retirement was **premature**: the work it rested on
delivered the emitter only. The remainder was taken by `87-kgp-projection-reader-and-roundtrip`,
which closed it by reading the artifact rather than the flag. **On that day this section owned no
open remainder.** It has owned the extension above since 0.7.0, downstream and unowned.

**And it was not the only count.** KGP's promotion answers to a second gate as well —
[`README.md`](README.md#the-ratification-gate) requires a machine-replayable KCS encoding of the
scenario that gates the spec — and that one has been **met** since 2026-08-19:
`kcs:worlds-to-fabric`, the encoding of
[`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md) whose *Re-validation*
section carries KGP's pass, exists downstream and returned `live-pass` on a fully live three-role
cast ([`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md)).
**That run is now recorded and citable** (2026-08-26,
[`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md) *Downstream results*),
and it is positive evidence for two things this spec asserts:

- **§3.3 claim-id convergence held under machine replay.** The `claims_converge` assertion fired on
  the reconciliation leg: the knowledge producer's extraction reduces onto the claim the world
  producer already published rather than minting a second hash. Run against KGP 0.5.1, so this is
  the byte-unchanged convergence the *Re-validation — KGP 0.5.0* pass desk-checked, now observed.
- **§7's egress filters refused, rather than passing silently.** Both legs ran as `expect: reject`
  steps carrying `refused` — a `local-only` claim refused **before** transfer, and a share-alike
  record rejected per record with a report. A filter that has never refused anything is a field in
  a schema.

**And two riders, neither of which is what promoted this spec.** First, a `green` run is *the
encoded assertions held*, not a verdict on this spec. Second and specific to KGP: the encoding
covers R1 and R2 of that pass but **not R3**, the §4.1 projection round-trip, because KCS §5 has no
round-trip predicate and the encoding mints no extension for one (**DR-3**). The two counts are
separate evidence for separate things, and they stay separate now that both are met — an owner
citing `live-pass` as evidence that the projection round-trips would still be citing a run that
never attempted it. What discharged the round-trip is the fixture above, read at a named sha.

### 4.2 The canonical TSV (NORMATIVE)

A pack in the canonical encoding is five files. The four `.tsv` files are always present; one with no
rows is its header line alone.

**Bytes.** UTF-8 with no byte-order mark. Cells are separated by one tab, and every line, the header
and the last row included, ends with one `LF`. There is no quoting and no comment syntax. Inside a
cell a backslash is written `\\`, a tab `\t`, a line feed `\n` and a carriage return `\r`; no other
escape exists, and a reader MUST reject one. An **empty cell means the member is absent**. A member
whose value is an empty string is not representable outside a JSON cell or a string `object`, and a
producer omits it.

**Header.** The first line holds the column names below, in this order, all of them, always.

`assertions.tsv` and `links.tsv`:

| # | Column | JSON member (§2.2) | Cell |
|---|---|---|---|
| 1 | `id` | `id` | CURIE |
| 2 | `world` | `world` | CURIE, as in `HASH_INPUT` |
| 3 | `relation` | `relation` | registry name |
| 4 | `subject` | `subject` | argument 1, in its §3.2 canonical form; a symmetric relation's operands are already in sorted order (§2.2) |
| 5 | `object` | `object` | argument 2, in its §3.2 canonical form; a string argument keeps rule 5's quotes and escapes |
| 6 | `confidence` | `confidence` | decimal (§3.2 rule 5) |
| 7 | `valid_start` | `valid_time.start` | date/time |
| 8 | `valid_end` | `valid_time.end` | date/time. Where exactly one of 7 and 8 is empty, that cell stays empty and the JSON value is `null`, an open side; where both are, the record has no `valid_time` |
| 9 | `embedding_model` | `embedding_model` | CURIE |
| 10 | `embedding` | `embedding` | JSON array |
| 11 | `prov_agent` | `prov.agent` | CURIE |
| 12 | `prov_activity` | `prov.activity` | CURIE |
| 13 | `prov_asserted` | `prov.asserted` | date/time |
| 14 | `prov_method` | `prov.method` | text |
| 15 | `source` | `provenance.source` | text; empty means the record has no `provenance` |
| 16 | `source_url` | `provenance.source_url` | text |
| 17 | `retrieved_at` | `provenance.retrieved_at` | date/time, or a bare `YYYY-MM-DD` date kept as given |
| 18 | `reproduction` | `provenance.reproduction` | JSON object, whole, members this spec does not name included |
| 19 | `license` | `license` | text |
| 20 | `egress` | `egress` | always written, the default included |
| 21 | `extra` | *any other member* | JSON object, below |

`provenance.confidence` has no column here, because §2.2 makes it equal to column 6.

`entities.tsv`: `csid`, `entityType`, `fields` (JSON object, always written), `source`, `source_url`,
`retrieved_at`, `confidence` (`provenance.confidence`), `reproduction`, `license`, `egress`, `extra`.
Cells are as in the table above, and `csid` is a CURIE.

`provenance.tsv`: `id` (a CURIE), `kind`, `extra`.

**`extra`** makes the encoding lossless for a member this section gives no column. It is a JSON object
holding each such member under its own name and nested as it was (`{"prov":{"run":"…"}}`); empty when
there is none. A producer MUST NOT put a member that has a column into `extra`. An absent member is
**omitted**, never written as `null`. Among the members §2 and §2.2 name, `null` stands only in `basis`
and in an open side of `valid_time`, and a reader rejects it anywhere else among them. In `extra`, and
inside `fields`, `reproduction` or an array, a `null` is data and is kept. A JSON cell MUST NOT hold a number whose
value is an integer beyond 2^53 − 1 in magnitude, `1e20` included: a producer writes it as a string, and a reader that meets the number refuses the
record, since it cannot know which digits were lost.

**Row order.** Rows are sorted ascending by the bytes of the whole line, which orders them by their
first column first. Identical lines are written once.

**JSON cells**, `HEAD` (§2.1) and `manifest.json` are serialized per RFC 8785: no insignificant
whitespace, members sorted, numbers as §3.2 rule 5 writes a decimal. Note that JCS sorts member names
by UTF-16 code unit, which differs from the code-point order used for rows and operands only for
names mixing characters above U+FFFF with ones in U+E000–U+FFFF.

**Text is carried as given.** A cell described above as a CURIE, and the claim's own cells, take §3.2's
form. Every other string is copied unchanged: no NFC, and no re-spelling of a date inside a JSON cell.
A string holding an unpaired surrogate has no UTF-8 form, and a producer MUST refuse it.

**Date/time cells** use §3.2 rule 5's form.

**`manifest.json`** is one JSON object followed by one `LF`: the §2 envelope without its four record
lists, so `kgp_version`, `pack_id`, `producer`, `worlds` (in the order of `HEAD`), `kind`, `basis`,
`dialect`, `manifest` and any member this version does not name.

**The JSON twin** is that same object with `entities`, `assertions`, `links` and `provenance` added as
arrays. `entities` and `assertions` are always present, empty or not; an absent `links` or `provenance`
reads as empty, and so does an optional text member holding an empty string. Whitespace, member order and the order of those four arrays
carry nothing; a producer SHOULD write them in row order.
TSV → JSON → TSV MUST reproduce the five files byte for byte. JSON → TSV → JSON reproduces the values,
with defaults written out and date/times and claim arguments in canonical form.

**Non-canonical TSV is rejected, not repaired.** A pack in this encoding declaring `kgp_version` 0.8.0 or later is
malformed, and a reader MUST reject it with a report, where TSV rows are out of order or repeated,
where a symmetric pair is not in sorted order (§2.2), where a relation sits in the wrong one of
`assertions` and `links` (§2), where a row has a provenance cell and no `source`, or where any header, cell, escape or `manifest.json` byte is not the one
this section fixes: a confidence of `1.0`, an empty `egress`, a decomposed string argument, a JSON cell
that is not RFC 8785 output.

**A JSON pack is converted, not rejected,** where it differs from the canonical form only in how a value
is spelled: a date/time (`2026-07-17T12:00:00Z`), a string argument not in NFC, a number (`1.0`), an
omitted default, a `valid_time` with a side missing or with both `null` (no `valid_time`), or the order or repetition of records. It is malformed, and a reader MUST reject it with
a report, where a symmetric pair is not in sorted order, where a relation sits in the wrong list, where
a `provenance.confidence` is not the record's `confidence` (§2.2), or where a value has no canonical form at all. The `pack_id` of a TSV pack is therefore recomputed over the bytes as
received; that of a JSON pack over its conversion, whose rows the converter sorts.

**Verification.** A reader of either encoding MUST re-derive each record's `claim` id from `world`,
`relation`, `subject` and `object` per §3 and reject the record, with a report, where the hash part of
`id` disagrees. In a pack declaring 0.8.0 or later it does the same to an equivalence link with a world-scoped or a claim
argument whose `world` is not the one §3.1 derives, where it can derive one (it may not hold the claim). Where no argument is scoped, the reader cannot know which
authority the asserter uses, so any world is accepted there, and the rule binds the producer alone.

**Golden pack.** [`../schemas/fixtures/grounding-pack/`](../schemas/fixtures/grounding-pack/) holds the
five files of one small pack and
[`../schemas/fixtures/grounding-pack.json`](../schemas/fixtures/grounding-pack.json) its JSON twin. It
carries one claim asserted by two producers, a string argument with a quote and a line break, a link
and an open `valid_time`, and its `pack_id` is recomputable from §2.1.

---

## 5. Dialect & portability tiers

Not every consumer can safely reason over every producer's logic. KGP declares three tiers, per
pack (`"dialect"`, §2) and per relation in the registry:

| Tier | Contains | Safe for |
|---|---|---|
| **`grounding-only`** | ground facts + confidence; **no rules** | every consumer (extraction pipelines, media producers, viz). The lowest common denominator and the **default** for cross-participant transfer. |
| **`horn-safe`** | ground facts + **Horn/Datalog-safe rules** (no negation-as-failure, stratified, terminating) | Datalog/Soufflé, ProbLog, most reasoners. |
| **`full-prolog`** | arbitrary Prolog (cut, NAF, non-termination risk) | a consumer with a full Prolog / SWI core only. Never shipped to a consumer that cannot sandbox it. |

Rule: **a producer must ship the lowest tier that carries the needed content; a consumer must
reject a pack whose tier exceeds what it can safely evaluate.**

**This version carries no rules, so every pack is `grounding-only` (NORMATIVE — INT-10).** §2 names no member
for a rule and §4.2 no file. A producer MUST NOT ship one in a member of its own, because that member would be
outside the `pack_id`, and two packs with the same facts and different rules would share an id. A pack
declaring `kgp_version` 0.8.0 or later therefore declares `grounding-only`, whichever relations its facts use.
The two tiers above it are used by the registry, by a consumer stating what it can evaluate, and by a later
version that gives rules a hashed place of their own. A participant that must hand over rules today publishes
them as an asset (KMI §2) and says so outside the pack.

The registry's `tier` column answers a different question: which tier a consumer needs in order to apply the
**rules a relation implies**, such as the transitive closure of `located_in`, which is `horn-safe`. So a
`located_in` fact in a `grounding-only` pack is conformant. A consumer at that floor reads the fact and derives
nothing from it, which costs it completeness and nothing else, and it MUST NOT refuse a fact for its relation's
tier. Reading a pack's tier as the highest of its relations' would lift nearly every pack off the floor, since
`part_of` and `instance_of` are `horn-safe` too. A producer that computed it that way over-declared; its pack is
not conformant, and a consumer that can evaluate the declared tier MAY still load it.

Authority → knowledge-producer
transfer is `grounding-only`; what moves inside one participant is that participant's own affair, `full-prolog`
included.

The floor is deliberately cheap: producing a conformant `grounding-only` pack needs a SHA-256
implementation, the relation registry (§3.2), and a TSV writer — no graph store, no JSON-LD
processor, and no context resolution (§3.4). The RDF projection (§4.1) is optional and sits
strictly above this floor.

**`local-only` is NOT a dialect tier.** A producer's predicate-mapping registry may group a
fourth class, `local-only`, under a `portabilityClasses` key — but its meaning is *"never
leaves the personal tier; hard-gated out
of open-data releases, packaged corpora, and any non-personal export or training set."* That is
an **egress/privacy** constraint, not a statement about what logic a consumer can evaluate.
Keeping it in the dialect enum would conflate two orthogonal axes. KGP models it separately as
an **egress class** — see §7.2. A relation carries a dialect tier; a **record** carries an egress
class.

**Dialect tiers ≠ trust tiers.** These portability tiers were adopted from a pre-existing
dialect-portability registry (which is why the names predate this spec). They are **orthogonal**
to the *provenance trust tiers* that knowledge stores commonly ship —
`curated`/`auto-admitted`/`quarantine`, `synthetic`/`personal` (see `policy/trust-tiers.json`).
A **trust tier** says *how much to believe a source*; a **dialect tier** says *what logic a
consumer may safely evaluate*. Keep them separate: `dialect` (§2) is the portability axis;
provenance trust is carried per §7 and drives the merge-review queue (KINP §11 decision 2).
(Both words are in common use — do not conflate them.)

---

## 6. Directionality

- **Snapshot** (`kind: "snapshot"`) — a complete pack for the declared worlds at a point in
  (transaction) time.
- **Delta** (`kind: "delta"`, `basis: <pack_id>`) — only assertions/links added or retracted
  since `basis`. Retraction uses the `retracts`/`supersedes` lifecycle relations (KINP §4.2),
  never deletion — deltas stay append-only and content-addressed.
- **Subscription** — a consumer registers for a world; the producer streams deltas. Transport
  is the capability bus (MCP/A2A, `capability-bus.md`); KGP defines the payload, not the pipe.

### 6.1 What a withdrawal does (NORMATIVE)

A `retracts` record, and a `supersedes` record whose arguments are claims, is a **withdrawal** of the claim its second argument names. That
argument is a namespaced id, so it names one participant's assertion.

- **Only the asserter withdraws.** A withdrawal counts only where the namespace of its own `id` is the namespace of the claim it names.
  From anyone else it is an opinion about someone else's assertion: a consumer keeps the claim, and MAY send both to review (KINP §11
  decision 2).
- **The latest word decides, record by record.** A record is **in force** where its `prov.asserted` is later than that of the latest
  withdrawal of its claim, or where there is no withdrawal. At the same instant it is withdrawn. Instants are compared in §3.2's form, to the millisecond, and a record from before
  0.8.0 that has none counts as earlier than any withdrawal, and a withdrawal that has none as earlier than any record that has one. To restore a claim, or to correct its confidence or license, its
  asserter withdraws it and asserts it again **at a later instant**: the new record is in force and the earlier ones stay history.
- **A withdrawal cannot itself be withdrawn.** A withdrawal that names another withdrawal has no effect. The first argument of `supersedes` is the replacement, and may be
  anyone's claim. The `supersedes` record does not assert that replacement, and if the replacement is withdrawn later, the old claim stays withdrawn.
- **Order of arrival does not matter.** A consumer that meets a withdrawal first keeps it, and applies it when the claim comes.
- **Withdrawn is not false.** The asserter no longer says it. Another participant's assertion of the same claim stands (§3.1), and no
  claim is asserted to the contrary. A withdrawn record stays readable, with its history. A query or a view of what is held **now** leaves it out, and a
  withdrawn link leaves the closure of KINP §4.1 unless someone else asserts the same link. The projection of a pack (§4.1) is not such a view, and keeps both records.
- **A withdrawal goes where the claim went.** Its `egress` MUST NOT be narrower than that of any record it withdraws. A consumer applies withdrawals
  **before** the filters of §7, so no threshold or allowlist can drop one and keep the claim.
- **Whoever ships a claim ships its withdrawals.** A producer that has shipped a claim to someone, its own or a relayed one, MUST ship them every withdrawal of it that it
  **holds**: in the same pack where it holds it by then, otherwise in the next delta they get for that world, and in every snapshot of it they get. A consumer
  MUST NOT take a claim's absence from a later pack as a withdrawal.

`supersedes` between two entities, as between two models (KFT §5.2), withdraws nothing, whoever asserts it. It says which one is newer, and is a link like any other, which its asserter can withdraw.

### 6.2 Pull and push

Pull (consumer requests a snapshot/range) and push (producer emits deltas) are both valid;
the resolver's eventual consistency (KINP §6) means order-of-arrival must not affect the final
merged state — guaranteed because claim ids are content-addressed and links are commutative.

---

## 7. Confidence, provenance & license as first-class filters

Because provenance and confidence ride on every assertion (KINP §7.1) and are *excluded from
claim identity* (§3.1), a consumer can slice a pack without changing what any claim *is*:

```
accept records where prov.agent ∈ trusted ∧ confidence ≥ 0.9 ∧ world = consensus-reality
            ∧ classes(license) ⊆ {public-domain, attribution}
```

`classes(license)` is the set of license classes the record's `license` identifier is listed under
in the policy file (§7.1) — a property **derived** from the identifier, never a field the record
carries.

Merges preserve **all** provenance for a shared `claim` id (multiple `prov` records per
claim), so "who told us this, and how sure were they" is always answerable — the basis for the
hybrid review queue (KINP §11, decision 2) and for the authority's convergence-QA gate.

These axes survive every serialization: in TSV and JSON they are record columns/fields, and in
the RDF projection they are statement or record annotations (§4.1) — never part of the claim
itself, in any encoding.

### 7.1 License-class policy (adopted from the existing bridges)

Every entity/assertion record carries a `license` — an identifier from the SPDX license
list release pinned in [`../docs/reference/upstream-standards.md`](../docs/reference/upstream-standards.md), or one of
the pseudo-ids the policy file defines — and that pin table is also where the class → identifier
mapping in [`../policy/license-classes.json`](../policy/license-classes.json)
is re-resolved on the drift-check cadence. The pack manifest carries a
`license_policy` stating which identifiers the pack holds and how many records carry each (§2.1). The
allowlist a consumer admits by is its own, and is by **class**.

**The class set, the identifier → class mapping and the default allowlist are defined once, in the
policy file**, and restated here only for readability; on disagreement the policy file wins and this
paragraph is the defect. As of `policyVersion` 0.2.1 licenses classify into `public-domain` /
`attribution` / `share-alike` / `non-commercial` / `proprietary` / `personal`. There is **no
separate `permissive` class**: permissive licences that require attribution (`MIT`, `Apache-2.0`)
class under `attribution`. The **default allowlist is `public-domain` + `attribution`**; a
`share-alike`, `non-commercial`, `proprietary` or `personal` record is admitted only by a consumer
whose allowlist names that class, and a consumer that admits one takes on its obligations.

Admission (NORMATIVE):

- A record whose `license` is blank, unknown, or listed under **no** class is **invalid** at every
  boundary; a producer MUST resolve it and MUST NOT default it silently.
- An identifier listed under **more than one** class **holds every class it is listed under** —
  a share-alike non-commercial licence (e.g. `CC-BY-NC-SA-4.0`) holds both `share-alike` and
  `non-commercial`. A consumer MUST admit such a record only if **every** class it holds is on its
  allowlist, and an admitted record carries the obligations of **every** class it holds. A
  consumer MUST NOT pick one of the classes, and MUST NOT rank them to choose the less restrictive.
  The §4.1 projection carries each class held as its own `kgp:holdsLicenseClass` value.
- A consumer admits **per record** and **rejects with a report** anything outside its allowlist.
- `license_policy` counts by **identifier** (§2.1), so each record is counted once. A reader wanting
  counts by class derives them from the policy file; a record holding more than one class then counts
  under each, so those counts may sum to more than the record count.

This is a first-class filter alongside
confidence and provenance, not an afterthought — it was already built and proven in existing
producer-side license classifiers, and is lifted into the contract per ADR-0002 (reverse flow —
a deployment-history ADR, held in that deployment's own integration repo). License is
carried on records (not in the claim hash), so it never affects claim identity.

#### 7.1.1 Terms for a reproduction (NORMATIVE)

A record whose subject is a **reproduction** of a pre-existing work — a scan, photograph or other
copy made by a holding institution or another third party — rests on three statuses that are
independent of one another, and a single `license` cannot say which of them decided it:

1. **the underlying work's status** — the work reproduced, not the copy;
2. **any right in the reproduction itself** — a right that may exist in the copy separately from
   the work, which differs by jurisdiction;
3. **the holder's terms** — the terms of use the holding institution states for the copy.

A producer MAY carry them as `provenance.reproduction` (`$defs/reproduction` in
[`../schemas/provenance.schema.json`](../schemas/provenance.schema.json)), an optional object with
exactly these three members, each required when the object is present:

| Member | Shape | Values |
|---|---|---|
| `underlyingWork` | token | `public-domain-by-age` · `in-copyright` · `unknown` |
| `reproductionRight` | `{ jurisdiction, status }` | `jurisdiction`: the jurisdiction whose law the status is stated under, as the producer names it; `status`: `none` · `exists` · `unknown` |
| `holderTerms` | `{ class, url, retrieved_at, text? }` | `class`: `open` · `attribution` · `non-commercial` · `none-stated`; `url`: where the terms were read; `retrieved_at`: when (ISO-8601); `text`: the holder's stated terms, verbatim |

Rules:

- **`license` stays the single admission field.** The object *explains* a record's `license`; it
  is never an admission input. A consumer MUST admit or reject the record on its `license` class
  per §7.1, and MUST NOT admit a record on the strength of `reproduction` alone, nor read its
  presence as changing the record's class.
- **A consumer MAY re-check.** A consumer MAY derive its own reading from the three statuses and,
  where that reading disagrees with the record's `license`, reject the record **with a report** on
  §7.1's per-record rule. KGP does **not** define the mapping from the three statuses to a class:
  it depends on jurisdiction and on legal judgement, and is each participant's policy.
- **`unknown` is a value, not an omission.** A producer that carries the object states all three
  members; a status it has not established is `unknown` (or, for the holder's terms, `none-stated`
  where the holder states none), never a missing member.
- Like every other `provenance` field, the object is **excluded from the claim hash** (§3.1), so it
  never affects claim identity. §4.1's annotation vocabulary is unchanged: no `kgp:` term is minted
  for it, so a projection carries it under §4.1's rule for an annotation outside the vocabulary —
  carried through the round-trip or reported, never silently dropped.

*Illustrative (informative):* a library's scan of a 1770 printed map, held in the US, might carry
`underlyingWork: public-domain-by-age`, `reproductionRight: {jurisdiction: "US", status: "none"}`
(in US case law a slavish photograph of a public-domain work is not original — *Bridgeman Art
Library v. Corel Corp.*, S.D.N.Y. 1999) and `holderTerms: {class: "open", …}`. The same map held
in the EU might state `status: "none"` under Directive (EU) 2019/790 Art. 14, which removes rights
in reproductions of public-domain works of visual art unless the reproduction is itself original;
whether a given work falls under that article is the producer's legal reading, which is exactly
what this object records instead of discarding.

---

### 7.2 Egress control — `local-only` (NORMATIVE)

Some knowledge must **never cross a project boundary at all**, independent of licence,
confidence, or dialect. KGP models this as an **egress class** carried on **records** (§2.2), and
nowhere else in a pack:

| Egress class | Meaning |
|---|---|
| `exportable` (default) | May cross a project boundary, subject to the licence policy (§7.1) and dialect tier (§5). |
| **`local-only`** | **Never leaves its originating tier.** Hard-gated out of cross-project packs, open-data releases, packaged corpora, and any export or **training set**. |

Rules:

- A **producer MUST NOT** emit a `local-only` record into any pack that crosses a
  project boundary — the filter is applied at pack construction, not left to the consumer.
- **The shared relation registry publishes no egress class**, and a consumer MUST NOT look for one
  there. A relation name says nothing about whose data a record holds. A producer whose own policy
  is per relation (*every record of this relation is private*) MUST resolve it to an explicit
  `egress` on each record **before** the filter above runs. A record with no `egress` reads
  `exportable`, so a policy left unresolved is a leak at the producer and is not detectable
  downstream.
- A **consumer MUST reject** a pack that contains `local-only` content (it indicates a producer
  bug or a tampered pack), and report it rather than silently dropping. The one exception is a pack
  the consumer knows was built inside its own project boundary, which the producer rule above never
  filtered; a consumer that cannot tell rejects.
- Egress class is **orthogonal** to the dialect tier (§5), the licence class (§7.1), and the
  provenance trust tier — a record carries all of them independently. `local-only` typically
  co-occurs with the `personal` trust tier, but the trust tier is descriptive while the egress
  class is *enforcing*.
- Because it is enforced at pack construction, egress class does **not** enter the claim hash
  (§3.1); it never affects claim identity.
- Enforcement is **never delegated to a serialization or projection**. `local-only` content is
  filtered out before any encoding is emitted, so a Neo4j, ProbLog, or RDF projection (§4, §4.1)
  of a boundary-crossing pack cannot contain it; the egress class travels in a projection only
  so a consumer can re-check it.

Adopted from an existing producer-side `predicate-mapping.json`, which introduced this as the
privacy invariant of a personal-media bridge (ADR-0002 reverse flow). That registry groups it
under `portabilityClasses` alongside the dialect tiers; KGP deliberately separates the two axes
(§5) — see [`../registry/README.md`](../registry/README.md) for the reconciliation of the two axes
and for why the shared vocabulary carries no `egress` column.

## 8. Producer / consumer mapping (by role)

| Role | KGP participation | Emits / accepts |
|---|---|---|
| **Knowledge authority** | **Producer + authority** | Emits `grounding-only` snapshots + deltas of consensus reality; hosts the canonical store; runs resolver `resolve`/`reconcile` (KINP §8). |
| **Media producer** | Producer + consumer | Consumes grounding packs to ground ingestion; emits `grounding-only` deltas of knowledge extracted from ingested media (with `source_world` from the asset, KINP §7.2). |
| **World producer** | Producer + consumer | Consumes packs to ground world generation; emits world facts back to the authority (may be `full-prolog` internally, downshifted to `grounding-only` for export). |
| **Domain consumer** | Consumer | Consumes domain knowledge to ground its own generation or design work; ingests only what its declared portability tier admits (§5). |
| **Control-plane host** | Consumer + host | Agents query packs; provisions the authority/producer as an org. |

---

## 9. Resolved decisions

Ratified 2026-07-17.

1. **Relation-registry governance → shared core + namespaced domain extensions.**
   `registry/relations.tsv` holds the unqualified **core** vocabulary every project loads;
   `registry/relations/<domain>.tsv` holds **domain-qualified** extensions (`cine:shows`,
   `ling:cognate_of`, `dsp:modulates`). A relation's signature — arity, argument order, symmetry,
   and since 0.6.0 the **type of each argument position** (§3.2 rule 1) — is **immutable once
   published**, because changing any of them would silently change every dependent `claim` id
   (§3), so a change means a new name. See [`../registry/`](../registry/).
2. **Embedding portability → record the model; re-embed on mismatch.** The assertion envelope
   carries `embedding_model` (KINP §7.1, added in 0.2.1). A consumer whose model differs MUST
   re-embed rather than compare vectors across models. Both `embedding` and `embedding_model`
   are excluded from the `claim` hash (§3.1), so this never affects claim identity.
3. **Signing/trust → shared signing shape; inter-project packs SHOULD be signed.**
   `manifest.signing = {key_id, alg}` is shared with the capability-bus manifest
   ([`capability-bus.md`](capability-bus.md) §5), making `prov.agent` cryptographically
   attributable. Token issuance/rotation lives in the control-plane host's infra, not here.

## Changelog

- **0.8.2** (2026-12-25, patch) — **The world of a link between two claims.** §3.1 fixed it for `supersedes` alone, so `derived_from` over two claims of two worlds had two
  ids. It is the world of argument 2, for every relation. A link so written that took the other world gets a new id; none is known. §4.2 names three malformed or convertible cases that
  its lists left out: a `valid_time` with a side missing, a provenance cell without a `source`, and a `provenance.confidence` that differs from the record's.

- **0.8.1** (2026-12-24) — **The projection keeps two assertions of one claim apart, relations get IRIs,
  and a pack's dialect has one derivation.**

  **§4.1.** Since 0.8.0 a claim can have several records, and the projection put all their confidences,
  licences and agents on one quoted triple with nothing pairing them. Each record is now a node
  (`kgp:record`), with `kgp:recordId` and `kgp:method` minted beside it. A relation has an IRI under
  `https://w3id.org/koine/relation/`. The `kgp:` root moves from `koine.ecosystem`, which is on no
  delegated top-level domain, to `https://w3id.org/koine/ns/kgp#`, with both read until **KGP 0.9.0**
  (IMP-13, the discipline of KCB §2.3). The `$id` of every schema under [`../schemas/`](../schemas/) moves
  with it, to `https://w3id.org/koine/schemas/`. What the projection does not carry is listed.

  *Added in review the same day, no clause moved:* where the w3id entry stood (corrected 2026-12-25: it had been merged since 2026-08-14), and a
  conditional in `grounding-pack.schema.json` for the rule that `embedding` needs `embedding_model`.

  *And in two further reviews, also before publication, clauses that were open.* **§4.1**: which RDF-star, and
  how JSON-LD 1.1 writes a quoted triple. **§2.1**: `worlds` is the set of the records' worlds. **§3.1**: the `world` of an
  equivalence link follows from its arguments. **§3.2**: text is refused where it holds a code point
  KINP §3.5's pinned Unicode version does not assign, and a leap second has no form. **§4.2**: which arrays may be
  absent. **§5**: this version carries no rules. The first moves the claim id of a link whose producer picked
  another world; no link in this tree is one.

  **§5** says a pack's `dialect` does not come from its relations' registry tier (INT-10), and that a pack
  of this version, having no place for a rule, is `grounding-only`. **§3.2 rule 3** defers to KINP 0.6.0 §3.5 for the spelling of an identifier (IMP-6, INT-4).

  **What moves.** No canonical byte of a pack moves by §4.1 or §5: the projection is optional and is not
  hashed, and a producer that already declared `grounding-only` for facts changes nothing. One that
  declared `horn-safe` for a pack of facts now declares less, and that pack's id changes, `dialect` being
  in `HEAD`. Claim ids move only where KINP 0.6.0 says. **Patch:** 0.9.0 is spoken for by the removals
  0.8.0 declared. **Status stays candidate.** No count is added: the round-trip fixture that already owes
  `kgp:holdsLicenseClass` owes the record node, the relation IRI and the new root in the same extension.
  Walk: [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md#identifier-grammar-kinp-060-walked-2026-12-24).

  *Added 2026-12-25, still before publication:* **§6.1** says what a `retracts` or a `supersedes` does, which no clause had: who may
  withdraw, which of two records is the latest word, and that a snapshot carries withdrawals. No claim id moves.

- **0.8.0** (2026-12-24) — **The claim-identity fold: a claim id and a pack id are reproducible from
  this text.** Folds IMP-1 to IMP-5, IMP-8, IMP-9 and IMP-15 of the
  [implementability audit](../docs/reference/implementability-audit.md) and INT-1, INT-2, INT-5, INT-6,
  INT-7 and INT-9 of the [interop trial](../docs/reference/interop-trial.md), and adopts RFC 8785 for
  decimals and JSON cells.

  **Claim identity (§3).** §3.1 fixes `HASH_INPUT` to the byte and says which claim id is the identity:
  the bare hash. The namespaced form attributes it. §3.2 rule 1 requires the registry's spelling,
  prefix included; rule 2 names the collation, Unicode code point order; rule 5's *decimal* follows RFC
  8785 §3.2.2.3 in place of *no exponent unless |exp| ≥ 16*, and its *date/time* says what to do with an
  odd year or a missing offset. A new paragraph lists the three places KGP and JCS differ. §3.3 gains
  four test vectors, and its worked example uses `cine:commands`, which the registry holds, in place of
  `commands`, which it never did.

  **Records (§2.2, new).** The assertion record is the KINP §7.1 envelope plus what a pack adds; the
  entity record is defined for the first time, under the key names the schema already published. `prov`
  (who asserted it) and `provenance` (where the material came from) are two objects. One record is one
  assertion by one participant, so a merge is a grouping by hash and rewrites nothing. §2 closes the list
  of relations that go in `links`.

  **The canonical TSV (§4.2, new)** and **pack identity (§2.1, rewritten).** Columns, order, escapes, row
  order, JSON cells and the JSON twin are fixed. The `pack_id` is over a head and those four files;
  the manifest, the producer and the version are outside it, so it no longer depends on when the pack
  was built. [`../schemas/fixtures/`](../schemas/fixtures/) holds a golden pack in both encodings.

  **Policy (§7).** The egress class is carried on records and nowhere else (§7.2), and a consumer may
  accept a `local-only` record only in a pack it knows never crossed a project boundary. §7.1's
  per-class wording for `license_policy` gives way to the shape the schema has always had, a count
  per identifier.

  **What moves, checked.** **No published `claim` id moves.** Every published relation types its
  positions `id` or `string`; the *decimal* and *date/time* branches changed and no published relation
  uses them; and the bytes for `id` and `string` are what a spec-faithful reading already produced.
  A producer that hashed `commands`, or padded the separators, was not conformant to the registry and
  was not contradicted by the text either; it now is. A symmetric claim sorted by a
  locale or numeric collation also gets a new id: neither order was named before. **Pack ids do move:** none was reproducible, so
  §2.1 keeps an old one as an opaque reference.

  **Minor, with a window.** The record shape is surface a reader implements against. The schema keeps
  accepting the pre-0.8.0 assertion shape in a pack that declares an earlier `kgp_version`, and the
  legacy `cs:` entity id. Both are deprecated here and **removed at KGP 0.9.0** (KCB §7.3).

  **Status stays candidate, and nothing here closes a count.** The fold was put to an outside
  implementer working from the text alone, twice; the walk and what it left open are in
  [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md#re-ratification-what-kgp-080-gates-here-2026-12-24).
  Known open beside it, each older than this fold: how an external authority's id is spelled as an
  argument, the percent-encoding of a local id (IMP-6, INT-4), how a pack's `dialect` is derived
  (INT-10), and which IRI a relation takes in the §4.1 projection. All four were folded the same day, in 0.8.1
  and KINP 0.6.0. **Opened by this fold, and closed with them:** §4.1 annotates
  one quoted triple per claim, so two records of one claim put two confidences, licences and agents on it
  with nothing pairing them.

- **0.7.0 — the licence-class fold: §7.1 and the policy file state one class set, and a share-alike
  non-commercial licence holds both classes** (2026-10-31). Folds
  [INT-8](../docs/reference/interop-trial.md#int-8-new-blocking-the-licence-classes-in-the-spec-and-in-the-policy-file-are-different-sets)
  (blocking): §7.1 named `permissive` and `non-commercial`, which
  [`../policy/license-classes.json`](../policy/license-classes.json) did not define; the file defined
  `personal`, which §7.1 did not name; and the two stated different default allowlists, so
  `Apache-2.0` — koine's own licence — was admitted by one artefact and not by the other. A
  non-commercial source therefore had **no class** and was invalid at every boundary, even inside a
  producer that only meant to hold it locally. Five edits. **(1)** The policy file (`policyVersion`
  0.1.1 → **0.2.0**) gains a **`non-commercial`** class — `CC-BY-NC-3.0`, `CC-BY-NC-4.0`,
  `CC-BY-NC-SA-3.0`, `CC-BY-NC-SA-4.0`, `CC-BY-NC-ND-4.0`, all on the pinned SPDX release — whose
  obligation is *no commercial use*, and which sits **outside** the default allowlist; the two NC-SA
  ids are also listed under `share-alike`. **(2)** §7.1 states that the class set, the mapping and
  the default allowlist are defined **once**, in the policy file, which wins on disagreement; it
  restates the six classes (`permissive` removed — `MIT` and `Apache-2.0` were always filed under
  `attribution` — and `personal` named) and the default as `public-domain` + `attribution`, the
  policy file's. **(3)** A NORMATIVE **multi-class rule**: an identifier listed under more than one
  class holds every one of them; a consumer admits the record only if **every** class it holds is
  allowlisted, it carries **every** class's obligations, and no consumer picks or ranks among them.
  A manifest counts such a record under each class it holds. **(4)** §7's filter sketch reads
  `classes(license) ⊆ allowlist`, a property derived from the identifier, replacing
  `license.class ∈ {…}`, which read as a field the record carries (INT-8's last remark). **(5)** §4.1
  mints **`kgp:holdsLicenseClass`** — one value per class held — and supersedes `kgp:licenseClass`.
  That term was ratified at 0.5.2 as a single value from the old six-class set, and §4.1's own
  immutability rule makes a changed value space a new term rather than an edit; a 0.7.0 producer
  emits the new term only, and the old one stays defined for graphs written under ≤ 0.6.x.

  **Why minor, and why no status moves.** Minor: §7.1's class list and default allowlist are surface
  a consumer implements against, and the multi-class rule is a new MUST. Status stays **candidate**
  — it already is. What does **not** move, checked: §3 and §3.1's hashed set, §3.3's convergence,
  §4's mapping, §5, §6, §7.2 and §8 are byte-unchanged, and §4.1 changes only by the one added term
  and the illustration that shows it — no ratified term is edited; licence was never in the claim
  hash, so **no `claim` id moves**; no pack field is added and no schema changes.
  The default admission of every record any scenario here carries is unchanged — `CC-BY-4.0` is
  admitted and `CC-BY-SA-4.0` rejected under either default, which is why
  [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md)'s licence leg still
  holds as written. **Re-ratification:** the existing count is unchanged, and this fold adds one leg
  of the same DR-7 shape — that encoding carries no record whose identifier holds two classes, so it
  would return `green` asserting nothing about the multi-class rule. The extension is one such
  record, refused under an allowlist missing either class. Unowned, beside the 0.6.0 leg. And the
  §4.1 round-trip fixture's evidence (§4.1's gate status above) was taken against
  `kgp:licenseClass`, so it does not cover the term (5) mints: it needs the same two-class record
  emitted and read back with both `kgp:holdsLicenseClass` values — a downstream leg under
  ADR-0001, also unowned. The fixture's other evidence (rule 2, convergence, the mutation tests)
  is untouched.
- **0.6.1 — terms for a reproduction** (2026-10-31) — **Candidate** (normative change to a
  candidate spec; status unchanged). New **§7.1.1** and an optional `reproduction` object on
  `$defs/provenance` in [`../schemas/provenance.schema.json`](../schemas/provenance.schema.json)
  (`$defs/reproduction`). A scan or photograph of a pre-existing work rests on three independent
  statuses — the underlying work's, any right in the reproduction (which differs by jurisdiction),
  and the holder's terms — and the record had nowhere to state them apart from its single
  `license`, so the reason a reproduction was classified, or refused, was lost. The object carries
  the three; **`license` stays the single admission field** and the object is never an admission
  input; a consumer MAY re-check and reject with a report, and KGP deliberately does **not** define
  the statuses → class mapping (jurisdiction- and judgement-dependent, each participant's policy).
  **Patch, not minor**, on the 0.5.1 precedent: additive — the object is optional, nothing that
  conformed at 0.6.0 stops conforming, no consumer obligation fires on a record that does not carry
  it, and no `Depends on:` pin elsewhere moves (KFT's pins are `MAJOR.MINOR.x`, the patch position a
  wildcard). **What
  does not move:** §3.1's hashed set and every §3 rule are byte-unchanged, so **no `claim` id
  moves**; §4.1's annotation vocabulary mints no term; the six §7.1 classes, the default allowlist,
  §7.2 and `policy/license-classes.json` are unchanged. **The re-ratification count does not grow:**
  §7.1.1's MUST NOT is exercised by a third leg of the **same** `kcs:worlds-to-fabric` extension
  0.6.0 already requires (a record carrying an all-open `reproduction` under a `license` outside the
  consumer's allowlist, `expect: reject`) —
  [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md) § *Re-ratification*.
  No new scenario file (which would be a downstream set-equality obligation) and no ADR: an
  optional, additive record field decides no fabric-level fork, the kind KMI 0.3.5 added (MA-5's
  optional `license`/`egress` pair) in a patch with no ADR of its own.

- **Editorial** (2026-09-12) — **the registry widened; §3.2's count follows it, and nothing else
  moves.** The registry gained a fourth domain file, `eval:`, carrying two `grounding-only`
  relations ([`../registry/relations/eval.tsv`](../registry/relations/eval.tsv); the record and the
  verdict are [`../docs/reference/eval-relation-domain.md`](../docs/reference/eval-relation-domain.md)).
  §3.2's *a position the registry does not type* paragraph states the registry's width as evidence
  that the rule does not bite on a current copy, so that sentence now reads **31 of 31 across the
  core file and the four domain files**, dated rather than pinned to a version — 0.6.0 published at
  29, and the count is a registry fact that moves without this spec.
  **Value only.** No clause of §3.2 moves, §3.1's hashed set is byte-unchanged, the byte discipline
  of every rule is byte-unchanged, and **no `claim` id moves**: no published signature was edited,
  and a new relation name mints no id that previously existed. Both new rows are typed `id|id` at
  mint, so §3.2 rule 1 reads them exactly as it reads the other 29 and neither reaches the untyped
  branch. Adding vocabulary the registry's own governance already admits by PR is the mechanism
  working, not a mechanism changing — hence no version, and hence no gate: KGP's re-ratification
  count is restated unmoved (extend `kcs:worlds-to-fabric` for the 0.6.0 fold, **DR-7**'s shape,
  unowned).

- **0.6.0 — the argument-type fold: which canonicalization rule an argument is emitted under is
  read from the registry, not chosen by the producer** (2026-09-12). Folds
  [INT-3](../docs/reference/interop-trial.md#c3-is-an-argument-a-curie-or-a-literal-int-3-new-blocking)
  (blocking), whose defect was in this section's **perimeter** rather than its model: §3.2 rule 3
  canonicalizes an identifier argument and rule 5 a literal one into different bytes, rule 1 rested
  the whole scheme on the registry — *"arity and the semantic order of arguments are fixed by the
  registry"* — and **nothing fixed the type**, so one observation had three defensible renderings
  and three `claim` ids. The registry now carries `arg_types`, positional and parallel to
  `arg_roles` and typed at every position of all 29 published relations
  ([`../registry/README.md`](../registry/README.md)); this fold is §3.2 **reading it**. Four edits,
  all in §3: **rule 1** gains argument *type* beside arity and order, with the token→rule mapping
  stated (`id` → rule 3; `string` / `integer` / `decimal` / `boolean` / `datetime` → that branch of
  rule 5) and an explicit MUST NOT on inferring a type from the value's syntax or from a grammar's
  whitespace rule; **rules 3 and 5** say which positions they are the rule *for*, and rule 5's
  `^^`-form bullet is **closed off for a claim argument** — its trigger, *"when a bare literal is
  ambiguous"*, is a judgement that cannot arise once the registry names the branch, which is the
  second split INT-3 recorded between two producers who *both* read a position as a literal; a new
  NORMATIVE paragraph states the rule for **a position the registry does not type** — not
  canonicalizable, refuse rather than guess, **no default and no fallback**, and a consumer never
  re-derives or merges such an id — reachable today only from a stale registry copy or an untyped
  private extension; and **§3.3** gains the settled worked case with all three renderings and their
  hashes, of which exactly one is now conformant. §9 decision 1 restates the signature to include
  types.

  **Why minor, and why the status moves.** Minor, not patch: this is normative surface a reader
  implements against — a conformant producer must now consult a registry column it previously did
  not — and it **narrows conformance**, which no patch in this repo has done. Status: `ratified` →
  **candidate**. §3 is the identity mechanism, and a producer conforming to 0.5.2's text could mint
  a `claim` id that 0.6.0 forbids, so this is a change to the **model's shape** and the demotion is
  the ordinary rule ([`README.md`](README.md#the-ratification-gate), [`../ECOSYSTEM.md`](../ECOSYSTEM.md)
  §2), applied to the one spec that had come back from it. The count of ratified specs returns to
  **0 of 6** on 2026-09-12. What does **not** move, checked rather than assumed: §3.1's hashed set
  is byte-unchanged; the byte discipline of every rule is byte-unchanged; **no `claim` id over an
  `id|id` relation moves**, which is 27 of the 29 published relations and every claim in every
  worked example and scenario in this repo; §4 and §4.1's projection mapping, the annotation
  vocabulary, §5, §6, §7 and §8 are byte-unchanged, so the §4.1 round-trip fixture's evidence is
  untouched and no pack field is added. The two relations whose ids are at stake — `cine:says` and
  `cine:reads` — are exactly the two positions INT-3 found, where no canonical existed to move.

  **The re-ratification gate, and why it is not the replay the 2026-08-28 entry named.** That entry
  said a later model-shape change would be re-ratified by *"a replay of `kcs:worlds-to-fabric` and
  of this fixture"*. The fixture half stands. The replay half does **not**, and this is the
  **DR-7 / DR-8** shape on a third spec: every claim in
  [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md) stands on `id|id`
  positions — `commands`, `same_as`, `cine:shows`, `destroyed` — so its encoding asserts **no**
  literal-typed position and would return `green` over this fold without touching it. The gate is
  therefore an **extension, not a re-run**: the scenario and `kcs:worlds-to-fabric` must carry at
  least one claim over a literal-typed position (two producers, one observation, one id) and one
  **refusal** over a position the registry does not type. The encoding is downstream under
  [ADR-0001](../decisions/ADR-0001-control-plane-topology.md) and the scenario section is koine's;
  both are **unowned** as of this version. **KGP is not promotable today**, and it is the only spec
  whose sole outstanding count was created by its own fold rather than inherited.

- **Status: Candidate → ratified** (2026-08-28) — **the §4.1 round-trip gate is closed and both
  ratification counts are discharged.** No clause moves: this entry records a **status change**, not
  a fold. The gate — a machine-checked fixture that emits the RDF-star / PROV / JSON-LD projection,
  **reads it back**, and shows the recovered canonical re-derives the same `claim` ids (rule 2) —
  is met by the downstream artifact at `agora`
  **`af5b7dd3a1201eff70067f45e7824614a81769ac`** (a validator, downstream per
  [ADR-0001](../decisions/ADR-0001-control-plane-topology.md)), and the promotion rests on that sha.
  All four obligations §4.1 stated on 2026-08-26 are met — a **reader** for each encoding; **rule 2**
  re-derived from the recovered graph under the registry signature and **rejected** on disagreement;
  a corpus of four packs × three encodings, twelve byte-identical round trips carrying §3.3's
  two-producer convergence and §7's confidence / license / `local-only` filters per encoding; and a
  **mutation** test per encoding, checked by perturbing eight projections inside §3.1's hashed set by
  hand and observing every one refused. The verdict was derived by **running and perturbing** the
  artifact, never from the downstream tasklist's `passes` flags — which is the whole point, because
  the 2026-08-22 retirement of `64-kgp-projection-roundtrip-fixture` was exactly that error and the
  work it rested on had delivered the emitter only. The obligation-by-obligation record is
  [`../docs/reference/kgp-projection-gate-verification.md`](../docs/reference/kgp-projection-gate-verification.md)
  (§6 keeps the superseded 2026-08-26 reading, because a verdict is worth what its method is).
  KGP's **other** count — [`README.md`](README.md#the-ratification-gate)'s KCS-encoding requirement —
  has been met since 2026-08-19 (`kcs:worlds-to-fabric`, `live-pass`); the two remain **separate
  evidence for separate things**, since **DR-3** records that the encoding never attempts the
  round-trip. §4.1's gate paragraph is rewritten to record the close and **names no owner for an
  open remainder**, because there is none; `87-kgp-projection-reader-and-roundtrip` closed it.
  **Everything else is byte-unchanged** — §2, §3 and its canonical, §3.1's hashed set, §3.2, §3.3's
  convergence, §3.4, §4 and §4.1's mapping and annotation-vocabulary tables, §5, §6, §7.1's six
  classes, §7.2, §8 and §9 — so **no claim id moves** and no implementation changes. Two limits on
  what this licenses: ratification does not freeze the evidence (the artifact is current only while
  `check-kgp-roundtrip-evidence` stays green downstream, and a failure there is a finding that
  re-opens §4.1's gate the ordinary way), and per [`README.md`](README.md#the-ratification-gate) a
  later change to KGP's **model shape** returns it to `candidate`, where the re-ratification is a
  replay of `kcs:worlds-to-fabric` and of this fixture rather than a fresh hand-walk.

- **Editorial** (2026-08-26) — **KGP's reading under federation, stated at no version cost.**
  [`../scenarios/e2e-multi-authority.md`](../scenarios/e2e-multi-authority.md) names KGP a
  **consequence surface, not a gated spec** — no step contradicts a KGP clause on its own terms —
  while landing three of its deltas partly here and requiring that whoever folds them answer for
  this column. They are answered in **KINP and KMI**, which is not avoidance but the repo's own
  define-once rule: identifiers, envelopes, and resolution semantics are defined in KINP and
  referenced, never redefined, by other specs.
  - **MA-3 (claim-id convergence, §3.3).** §3.3's convergence property is **correct and intact** —
    that pass's Step 4 records normalization never wavering and producing byte-identical canonical
    forms across TSV and every §4 projection. What it lacked was a cross-domain *target*, which is
    an identity question: [`identity.md`](identity.md) §6 answers it at 0.4.0 by scoping claim-id
    convergence to an **authority domain** and naming the §4 equivalence layer as the cross-domain
    instrument. No §3 rule, no §3.1 hashed set, and no §3.3 claim id moves.
  - **MA-4 (§7's `world = consensus-reality` filter).** The filter's referent is a **world id**,
    which KINP §5 defines. KINP 0.4.0 extends the §4.2 equivalence layer over worlds
    (`world_aligns_with`), so the filter reads over that closure and has a federated reading without
    §7 restating anything. §7's text is unchanged.
  - **MA-5 (§7.1/§7.2's classes as the missing operand).** [`media-interchange.md`](media-interchange.md)
    §2 **reuses** the licence and egress classes on the asset envelope at 0.3.5 and cites this spec
    for their meaning. **No KGP clause changes and no enforcement point moves**: §7.2 still filters
    `local-only` **records** at pack construction, and KMI states separately that the envelope pair
    governs **bytes** and is evaluated by the serving participant at `fetch` time (KMI §7.1(e)).
  **No clause changes, no version moves, and no gate is added.** KGP stays **0.5.2 Candidate** on the
  one item it already had — the downstream round-trip fixture
  ([`../docs/reference/promotability.md`](../docs/reference/promotability.md)) — which is precisely why the
  three readings were placed in KINP and KMI rather than restated here. The dispositions are reasoned
  in
  [`../docs/reference/federation-fold-dispositions.md`](../docs/reference/federation-fold-dispositions.md).

- **Editorial** (2026-08-26) — Recorded the **downstream result** of `kcs:worlds-to-fabric` against
  the §4.1 round-trip-fixture gate above (*Gate status*). The 2026-08-24 run is now recorded in
  [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md) and therefore
  citable under [`README.md`](README.md#the-ratification-gate); it is **positive evidence** for two
  clauses — §3.3 claim-id convergence held under machine replay (`claims_converge` on the
  reconciliation leg, against KGP 0.5.1, so the convergence the *Re-validation — KGP 0.5.0* pass
  desk-checked is now observed) and §7's license / `local-only` egress filters **refused** on both
  legs as `expect: reject` steps. It is evidence for nothing else: finding **DR-3** records that the
  encoding covers R1 and R2 but **not R3**, the §4.1 projection round-trip, because KCS §5 has no
  round-trip predicate — so the fully-live pass leaves this spec's one outstanding gate exactly
  where it was. **No clause changes and the status does not move**: KGP stays **Candidate**, the
  fixture remains undelivered, and promotion is owned by `87-kgp-projection-reader-and-roundtrip`,
  not by this entry.

- **Editorial** (2026-08-26) — §4.1's gate paragraph corrected after the downstream artifact was
  read against it. The tracking marker `64-kgp-projection-roundtrip-fixture` was retired on
  2026-08-22 as shipped, and this section pointed at it; the work that closed it delivered the
  **emitter only**. There is no reader for any of the three encodings, so rule 2 — re-derive the
  `claim` id from the recovered canonical and reject on disagreement — has never run, and §3.3
  convergence and the §7 filters are unexercised across the projection. §4.1 now records that
  verdict, states the four things that remain (reader · rule 2 · a corpus wider than one binary
  claim · a mutation test per encoding), and names the marker that owns them,
  `87-kgp-projection-reader-and-roundtrip`. The evidence — files, shas and obligation-by-obligation
  verdict — is [`../docs/reference/kgp-projection-gate-verification.md`](../docs/reference/kgp-projection-gate-verification.md).
  **Gate-tracking prose and one new informative pointer only — no normative change:** §3 and its
  canonical, §3.1's hashed set, §3.3's convergence, §4/§4.1's mapping and annotation-vocabulary
  tables — every term, value and reused-or-minted verdict — §5, §6, §7.1's six classes and §7.2 are
  byte-unchanged, and **no claim id moves**. Stays **0.5.2 Candidate**; the gate is narrowed, not
  moved, and emphatically not closed. Same date, §4.1 also records that KGP's **other** gate — the
  KCS encoding [`README.md`](README.md#the-ratification-gate) requires — has been met since
  2026-08-19 (`kcs:worlds-to-fabric`, `live-pass`), which makes the round-trip fixture literally the
  last item. Informative pointer; no normative change and no status change.

- **Editorial** (2026-08-18) — Two corrections found by the third-party implementability audit
  ([`../docs/reference/implementability-audit.md`](../docs/reference/implementability-audit.md),
  findings IMP-14 and IMP-19), both to text a reader hits before any clause. §7.2's closing pointer
  named `20-shared-relation-registry` US-SRR2 — a tasklist id that exists nowhere in this repo, so a
  reader following it found nothing; it now names [`../registry/README.md`](../registry/README.md),
  where the dialect/egress reconciliation and the absence of an `egress` column are actually
  recorded. §2's worked envelope declared `"kgp_version": "0.1.0"` against a 0.5.2 spec. **Pointer
  and one illustrative value only — no normative change:** §3 and its canonical, §3.1's hashed set,
  §3.3's convergence, §4/§4.1's projection and annotation vocabulary, §5, §7.1's six classes and
  §7.2's rules are byte-unchanged, and **no claim id moves**. The audit's other sixteen findings —
  including the two open against this spec's normative surface, IMP-5 (whether a `claim` id is bare
  or namespaced) and IMP-15 (§7.2's egress class carried on a registry column that does not exist) —
  are recorded there and deliberately **not** decided here: each is a spec-owner decision that moves
  a version. Stays **0.5.2 Candidate** on the unchanged gate — the downstream round-trip fixture per
  [ADR-0001](../decisions/ADR-0001-control-plane-topology.md).
- **Editorial** (2026-08-13) — Pointed KGP's external references at the fabric-wide pin table,
  [`../docs/reference/upstream-standards.md`](../docs/reference/upstream-standards.md), in the three places KGP names a
  standard it does not control: §1 (a scope-level *Upstream pins* paragraph naming all of them),
  §4.1 (the annotation vocabulary's reused namespaces — W3C PROV-O, OWL-Time, DCMI Terms — plus
  JSON-LD as the wire form), and §7.1 (the SPDX licence identifiers, and the class map in
  [`../policy/license-classes.json`](../policy/license-classes.json) that resolves against them).
  **Rationale and pointers only — no normative change:** §3 and its canonical, §3.1's hashed set,
  §3.3's convergence, §4.1's *mapping* and *annotation vocabulary* tables — every term, value and
  reused-or-minted verdict — §5, §6, §7.1's six classes and §7.2 are all byte-unchanged, and **no
  claim id moves**. The versions themselves are deliberately **not** restated here: the pin table is
  the record, so there is exactly one place a pin can be wrong ([`README.md`](README.md) §
  *External standards — the pin rule*). Stays **0.5.2 Candidate** on the unchanged gate — the
  downstream round-trip fixture per
  [ADR-0001](../decisions/ADR-0001-control-plane-topology.md).
- **0.5.2** (2026-08-13) — **Candidate** (rationale and prior art only; status unchanged).
  Lands the KGP side of the
  [ADR-0006](../decisions/ADR-0006-kgp-rdf-prov-jsonld-relationship.md) **amendment of
  2026-08-13**, which re-founds the retention decision on the structural argument — **RDFC-1.0 is
  defined over RDF 1.1 only, has no defined behaviour for RDF 1.2 triple terms, and revising it is
  explicitly out of the RDF/SPARQL Working Group's charter, which runs to 2027** — rather than on
  fit; the decision itself (TSV canonical, §3 the identity mechanism, RDF-star / PROV / JSON-LD a
  specified round-trip-tested projection) is unchanged. §3.4 gains the two prior-art engagements
  that record had been missing: **nanopublications / Trusty URIs**, the nearest ancestor of §3 — a
  Trusty URI hashes all four graphs (head, assertion, provenance, pubinfo) and so fingerprints a
  *publication event*, where §3 hashes the **claim alone** so independent producers converge on one
  claim id and their provenance merges onto it (§3.3), a difference of *unit of interest* rather
  than of quality — and **Frictionless / Data Package**, cited and dismissed because it standardizes
  file packaging, resources, and table schemas and discharges no clause of §3, §3.3, or §7.
  §3.4 is INFORMATIVE and this edit is confined to it: **§3, §3.1 and §3.3 are byte-unchanged**, so
  **no existing `claim` id moves**, and no `schemas/` document shape is touched. KGP stays
  **candidate** on the same outstanding gate as 0.5.1 — the downstream round-trip fixture
  ([ADR-0001](../decisions/ADR-0001-control-plane-topology.md)) — which this edit does not affect.
  The informative companion narrative is
  [`../docs/reference/positioning.md`](../docs/reference/positioning.md) *Prior art considered*; where the two differ,
  this spec and ADR-0006 are the record.
- **0.5.1** (2026-08-13) — **Candidate** (normative change to a candidate spec; status unchanged).
  Closes the two minor projection findings the *Re-validation — KGP 0.5.0* pass of
  [`../scenarios/e2e-worlds-to-fabric.md`](../scenarios/e2e-worlds-to-fabric.md) left open.
  **KGP-1**: §4 gains the normative **ProbLog rule** — the projection emits **one fact per
  admitted `prov` record**, *admitted* being the records that survive the §7 slice applied at pack
  construction; a producer MUST NOT fold several records into one probability, and choosing an
  aggregation (noisy-or, max, trust-weighted) is the **consumer's** policy, not KGP's. **KGP-2**:
  §4.1 gains the normative **annotation vocabulary** — a named term for every annotation the
  projection carries, reusing an established vocabulary where one exists (W3C PROV for `prov`,
  OWL-Time for `valid_time`, DCMI Terms for the SPDX licence id) and minting a `kgp:` term only
  where none does (`claimId`, `confidence`, `embeddingModel`, `licenseClass`, `egressClass`,
  `dialect`), with those terms **immutable once ratified** on the same discipline as a published
  relation (§3.2). §4.1's exercised-by note now names the remaining re-ratification gate: the
  downstream round-trip fixture (ADR-0001). Projection-surface only — §3 normalization, §3.1's
  hashed set, and the §3.3 convergence result are untouched, so **no existing `claim` id changes**
  and no `schemas/` document shape moves (a projection's conformance is the round-trip, not a
  document shape).
- **0.5.0** (2026-08-02) — **Candidate** (re-enters validation per `draft → candidate →
  ratified`). Decided KGP's relationship to RDF 1.2 / RDF-star, W3C PROV, and JSON-LD per
  [ADR-0006](../decisions/ADR-0006-kgp-rdf-prov-jsonld-relationship.md): the **bespoke canonical
  is retained** — TSV stays canonical and §3 stays the identity mechanism, unchanged in what is
  hashed and in the §3.3 convergence result — and the interop debt is paid by promoting the
  mapping onto those standards from unstated to a **specified, lossless, round-trip-tested
  projection**. New §3.4 records the requirements the three standards do not meet natively
  (statement-level content-addressed identity excluding its own annotations, byte-reproducibility,
  probabilistic reasoning, pack-construction egress gating, minting without a resolvable context,
  a line-diffable canonical) plus the re-open test. New §4.1 fixes the projection mapping
  (world→named graph, binary relation→triple, `confidence`/`valid_time`/`embedding_model`→RDF-star
  annotations, `prov`→PROV terms, `claim` id→annotation for verifiable round-trip, arity > 2→not
  projected as a bare triple, reported). §2, §5, and §7/§7.2 gained the matching cross-references:
  the bundle stays RDF-free, the `grounding-only` floor needs no JSON-LD processor, and egress
  enforcement is never delegated to a projection. Additive — no existing claim id changes.
- **Editorial** (2026-07-31) — Agnostic reframe, part 2: worked examples and CURIEs now use the
  illustrative placeholder namespaces registered in KINP §3.4 (`refkb` / `worldsim` / `analyzer`
  / `mediastore` / `orchestrator`); the serialization, dialect-tier, and provenance notes name
  **roles** and capabilities instead of products. No normative change — §3 normalization, §7.2
  egress rules, and every MUST/SHOULD clause are unchanged in meaning.
- **Editorial** (2026-07-31) — Agnostic reframe: the `Applies to:` header and the participation/adoption table are now expressed as abstract **roles** (producer / consumer /
  authority / host / provider) instead of named products. No normative change — identifiers,
  envelopes, verbs, and every MUST/SHOULD clause are byte-identical in meaning.

- **0.4.0** (2026-07-18) — Added the **egress class** `local-only` (§7.2, normative): knowledge
  that must never cross a project boundary — producers filter at pack construction, consumers
  reject. Adopted from an existing producer-side predicate-mapping registry (ADR-0002 reverse flow), but
  modelled as an axis **separate from** the dialect tiers (§5) rather than a fourth tier, since
  it constrains *egress*, not *evaluable logic*. Non-breaking, additive.
- **0.3.0** (2026-07-18) — Added the SPDX **license-class policy** as a first-class filter
  (§2 records + manifest `license_policy`, §7.1), lifted from the existing producer-side
  bridges per ADR-0002 (reverse flow). Clarified that dialect (portability) tiers are distinct
  from provenance **trust tiers** (§5). Non-breaking, additive.
- **0.2.0** (2026-07-17) — **Ratified.** Closed §9 (relation-registry governance → shared
  core + namespaced extensions; embedding portability → `embedding_model`; signing shape) and
  seeded `registry/relations.tsv`.
- **0.1.0** (2026-07-17) — Initial candidate draft. Satisfies KINP delta B (normative §3).
