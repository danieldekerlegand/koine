# Koine registries

Shared, versioned vocabularies that the protocol specs reference by name. A registry is
**data, not prose** — machine-readable TSV that producers and consumers load at runtime so
they agree on the exact same terms.

## Relation registry

The vocabulary of relations that may appear in a claim (KINP §4 / KGP §3). Governs argument
order, arity, **argument type**, symmetry, and dialect tier — the facts that make claim
normalization (KGP §3.2) deterministic across producers.

**Governance (ratified 2026-07-17 — closes KGP §9 Q1):** a **shared core** plus
**namespaced domain extensions**.

- `relations.tsv` — the **core** vocabulary. Unqualified relation names. Every project loads it.
- `relations/<domain>.tsv` — **domain extensions**. Relation names are qualified with a domain
  prefix (`cine:shows`, `ling:cognate_of`, `dsp:modulates`). A project loads only the domains
  it speaks: [`relations/cinematography.tsv`](relations/cinematography.tsv) (`cine:`),
  [`relations/media.tsv`](relations/media.tsv) (`media:`),
  [`relations/social.tsv`](relations/social.tsv) (`soc:` — person-level kinship, employment and
  residence, added for a world producer's social vocabulary),
  [`relations/eval.tsv`](relations/eval.tsv) (`eval:` — the fact that an artifact was evaluated and
  what a verdict is about, added for an evaluation producer's reading; **no score relation**, and
  the reason is recorded in
  [`../docs/reference/eval-relation-domain.md`](../docs/reference/eval-relation-domain.md)).

New relations are added by PR. A relation's signature is **immutable once published** —
changing arity, argument order, **argument type** (`arg_types`, since KGP 0.6.0) or symmetry would
silently change every dependent `claim` id (KGP §3, §9 decision 1), so a change means a **new**
relation name, never an edit in place.

### The ordering rule for a signature-bearing column

**A column that participates in the signature lands before the registry has wide production use, or
it re-mints every claim that disagrees with it.** This is a standing rule, not a note about one
column. It follows from immutability directly: every published row acquires a value for the new
column at the moment it lands, so the column is an **addition to existing rows' meaning**, and any
row whose producers had guessed differently has been silently re-minting `claim` ids all along. The
later the column, the more of that traffic exists. The cost is therefore about **adoption, not
effort** — the edit stays one column wide however long it waits, and only the debt grows.

Two obligations fall out of it, and a reader adding to this registry meets both:

- **A new relation is typed when it is minted, never after.** A row that lands untyped — or typed
  wrongly — cannot be corrected in place: it needs a new relation name, and it strands every claim
  already minted against it. The guard refuses an untyped row, which is what makes this
  enforceable rather than advisory.
- **A new signature-bearing column is proposed with its vocabulary at full width.** Refining a
  published token later (`literal` → `string`) is an edit in place under another name and costs the
  same re-mint. `arg_types` was widened past the two-token form INT-3 proposed for exactly this
  reason; see below.

[INT-3](../docs/reference/interop-trial.md#c3-is-an-argument-a-curie-or-a-literal-int-3-new-blocking)
is the worked instance — found inside this tree, reproduced from outside it by a producer role, and
closed on 2026-09-12 while the count of relations was still 29. It is the case the rule is drawn
from, not the only case it governs.

### Columns (`*.tsv`)

| Column | Meaning |
|---|---|
| `relation` | canonical name (`snake_case`; domain-qualified in extension files) |
| `arity` | number of arguments |
| `arg_roles` | ordered, `\|`-separated role names — **fixes canonical argument order** (KGP §3.2 rule 1) |
| `arg_types` | **positional and parallel to `arg_roles`** — one token per argument position, in the same order. **Fixes canonical argument *type***: `id` selects KGP §3.2 rule 3 (canonical CURIE), every other token selects one branch of rule 5 (typed literal). Vocabulary: `id` \| `string` \| `integer` \| `decimal` \| `boolean` \| `datetime` |
| `symmetric` | `true` ⇒ operands sorted before hashing (KGP §3.2 rule 2) |
| `tier` | the **dialect** tier: `grounding-only` \| `horn-safe` \| `full-prolog` (KGP §5) |
| `domain` | `core` or the extension domain |
| `inverse` | inverse relation name, if any (else empty) |
| `description` | one line |

The tiers **nest** (`grounding-only` ⊂ `horn-safe` ⊂ `full-prolog`). A relation's `tier` is the lowest
tier at which a consumer can apply the **rules the relation implies**, such as a transitive closure. It
does not decide a pack's `dialect`: a pack of ground facts is `grounding-only` whichever relations it uses
(KGP §5).

#### Why `arg_types` names the literal type, and not just `literal`

A *role* is not a *type*. `arg_roles` fixes the order of the arguments and says nothing about how
each one is written down, while KGP §3.2 canonicalizes an identifier (rule 3) and a literal (rule 5)
into **different bytes** — so before this column, one observation could mint more than one `claim`
id depending on which rule a producer picked. That is [INT-3](../docs/reference/interop-trial.md#c3-is-an-argument-a-curie-or-a-literal-int-3-new-blocking),
found here and reproduced independently by a producer role whose adapter typed `cine:reads`'s second
argument as an identifier where a peer typed it as a string.

INT-3's own remedy proposed a two-token `id|literal` vocabulary. This column is **wider on purpose**,
and the reason is in the same finding: rule 5's trigger for the typed-literal form — used "when a bare
literal is ambiguous" — is a judgement, not a rule, so two producers that *both* read a position as
`literal` can still split (`"EXIT"` vs `"EXIT"^^xsd:string`). Naming the branch outright closes that
second split at the same time as the first. It also costs nothing later only if it is done now:
`arg_types` is part of a relation's signature, so refining `literal` to `string` in a published row
would re-mint every dependent claim id — exactly the edit-in-place the immutability rule above
forbids.

**KGP reads this column, as of KGP 0.6.0** (2026-09-12). §3.2 rule 1 now fixes an argument's
canonical *type* by the registry beside its arity and order, so `id` selects rule 3 and a literal
token selects that branch of rule 5, and a producer MUST NOT infer a type from the value's syntax.
Two consequences land here rather than there: rule 5's `^^` typed-literal form is **closed off for a
claim argument** (the token already names the branch), and a position this registry does **not** type
is **not canonicalizable** — a producer refuses rather than guessing, with no default and no
fallback. The column and the clause are one mechanism; changing either without the other re-opens
INT-3.

**Every position of every relation is typed, with no position left blank** — the guard enforces the
count against `arity` and the tokens against the vocabulary, and it rejects a symmetric relation that
mixes types, since KGP §3.2 rule 2 sorts its operands against each other.

**A new relation is typed when it is minted, never after** — the first obligation of *The ordering
rule for a signature-bearing column* above, and the reason this column had a deadline while the
registry was still small.

There is no `egress` column: a core or domain relation is `exportable` (the KGP §7.2 default) —
egress is a property of *what a participant's own predicate carries*, so it is declared per entry
on that deployment's own bridge mapping (see below), not on the shared vocabulary. A pack carries it
on **records** only, so a deployment holding such a mapping resolves it to an explicit `egress` on each
record before its export filter runs (KGP §7.2).

### Nearest outside terms (`equivalents.tsv`, informative)

[`equivalents.tsv`](equivalents.tsv) says, for a relation that has one, which property of an established vocabulary (SKOS, PROV-O, DCMI Terms,
OWL, RDF) is nearest to it, and how near. It helps a reader who comes from those vocabularies, or who queries a projected graph (KGP §4.1).

| Column | Meaning |
|---|---|
| `relation` | a relation in this registry |
| `property` | the full IRI of the outside property |
| `match` | a SKOS mapping property, without its prefix, read from the koine relation to the outside one: `closeMatch`, `broadMatch` (the outside term is wider), `narrowMatch`, `relatedMatch` |
| `note` | what the difference is |

**No clause reads it.** A producer emits the koine relation and not the outside one, a claim id does not depend on it, and a KGP projection writes the predicate
KGP §4.1 names. The guard refuses `exactMatch`, because no relation here is one. A relation that is not listed has no neighbour worth naming, or nobody has looked.
It is a file of its own, and not a column of the relation files, because every column there is part of what other repositories copy and check. Rows can
be corrected in place, which a relation's signature never can.

### Grounding and lineage use the relations that are already here

A producer's adapter (see [ADR-0008](../decisions/ADR-0008-fabric-producer-adapter.md)) needs two
things from this file when it publishes records that point at canonical entities, and
[`relations.tsv`](relations.tsv) already carries both:

| Need | Relation | Semantics it must have — and does |
|---|---|---|
| **Grounding** — "this local record refers to that canonical entity" | `same_as` (`based_on` across a world boundary) | symmetric, `grounding-only`, **licenses fact transfer**; the merged entity is a view over the `same_as` closure computed at query time, never written back (KINP §4.1–§4.3). `based_on` is the non-transferring half of the same firewall, chosen by the KINP §4.5 rule. |
| **Lineage** — "this record/artifact was derived from that one" | `derived_from` | asymmetric (`derived\|source`), `grounding-only`, **licenses no fact transfer** — general derivation, distinct from `based_on`'s modeled-on sense and from the `media:` asset-lineage relations. |

**There is no `mentions` relation, and adding one is out of scope** (ADR-0008 decision 5). A mention
*is* a source-local id (KINP §4.1), so a mention→canonical assertion is exactly a `same_as` between
two ids, hedged by `confidence` (KINP §4.2) and filterable per KGP §7 — a third grounding predicate
would sit outside the §4.3 firewall, express nothing `confidence` does not, and permanently fix a
signature for one pipeline's internal step. Untyped "seen together, no identity claim" is already
`co_occurs`.

## Entity-type, modality-enum & media-type registries (KFT)

The fine-tuning profile ([`../specs/fine-tuning.md`](../specs/fine-tuning.md), KFT) contributes three
small vocabularies so path-matching and validators recognize a finetuned-model entity, its modality,
and its weight/export bytes (closes delta **FT-H**). Like the relation registry these are **data, not
prose**, and each token is **immutable once published** (a change is a **new** token, never an
in-place edit — the same discipline as an immutable relation signature; KGP §9 decision 1).

- [`entity-types.tsv`](entity-types.tsv) — KINP **entity types** and their refinements. Currently the
  KFT `model` type (KFT §5.1): plane `entity`, refined by `modality`, minted (not content-addressed,
  FT-C), external bases carrying a Hub external anchor (FT-G). A `model` is a **fabric entity**, so
  it is registered here — not in a deployment's own node/edge ontology, which describes the entities
  that deployment's knowledge authority stores (see *Deployment instance data* below).
- [`enums/modality.tsv`](enums/modality.tsv) — the closed KFT `modality` enum
  (`text-generation`, `image-text-to-text`, `video-text-to-text`, `text-to-image`, `text-to-video`,
  `text-to-audio`, `audio-to-audio`, `audio-text-to-text`), shared by the model-entity `type`
  refinement (KFT §5), the
  `finetune` capability's port types (KFT §2), and the job manifest (KFT §3.1). Additive: a new
  modality adds a row, never a new plane. The two audio rows were added at **KFT 0.7.0** over the
  existing `media(audio)` plane; the decision that `audio-to-audio` belongs in a vocabulary whose
  other generation rows are caption→asset is recorded in
  [`../docs/reference/generative-audio-modalities.md`](../docs/reference/generative-audio-modalities.md).
  **`audio-text-to-text` was added at KFT 0.8.0** (2026-09-12) over that same plane — the fourth
  member of the `…-text-to-text` family, audio *understanding* rather than generation — answering a
  row that page had **declined with a published trigger**, on the reading recorded in its §7. New
  tokens are **appended, never inserted**: the four statements are equal *including order*, and a
  mirror may index positionally.
  **This prose list is a fourth statement of the vocabulary and no guard checks it** — the file
  above, KFT §3.1's table, and `schemas/finetune-job.schema.json`'s `properties.modality.enum` are
  the other three; on disagreement this bullet is the bug.
- [`media-types.tsv`](media-types.tsv) — the weight/export `media_type`s (KFT §5.3):
  `application/vnd.koine.model+safetensors` (weights) and the `+gguf` / `+onnx` / `+coreml` / `+tflite`
  exports, plus `application/vnd.koine.dataset+jsonl` — a **training-record JSONL** (a
  `dataset-jsonl-header` first line, then one training row per line), which is how a producer's
  training exhaust is referenced from a finetune job's `dataset.records[]` (KFT §4.1, FT-M): the file
  is an ordinary KMI asset, so it needs a registered media type rather than a new plane. Each row
  names the KMI lineage relation ([`relations/media.tsv`](relations/media.tsv)) its artifacts link
  with — weights `media:derived_from` their base, quantized/converted exports `media:variant_of` the
  merged fp16 weights, a record file `media:derived_from` what the emitting run produced.

**Model-lineage relation usage.** Model *entities* link with core lifecycle/lineage relations
([`relations.tsv`](relations.tsv)): a finetuned model `based_on` / `derived_from` its base
(KFT §5.1), and a re-train `retrains` / `supersedes` its predecessor (KFT §5.2) — `retrains` added
to the core file here alongside `supersedes` / `retracts`. Model *weights/exports* are KMI **assets**
and link with the `media:` relations above. No relation is coined only in prose or only in the media
registry: the lineage predicates live in the relation TSVs, the media-type tokens in
[`media-types.tsv`](media-types.tsv). An artifact of several files is one tar, marked by the parameter `archive=tar` on its registered type (KFT §5.3).

## Deployment instance data lives elsewhere

Two things that a bridged deployment needs are **not** here, because they are instance data
rather than shared vocabulary:

| Artifact | What it is | Where it lives |
|---|---|---|
| a **canonical node/edge schema** | the entity ontology a particular knowledge authority stores — its `:LABEL`/`:TYPE` tokens, endpoint constraints and id scheme | that deployment's own integration repo |
| a **predicate mapping** | how one producer's local predicates cross into that ontology, with per-entry dialect / egress / id-space rules | that deployment's own integration repo |

The rule: **if it would read the same for any other ecosystem, it belongs here; if it names a
particular participant in a key or a value, it is deployment instance data.** The *shape* of such
an export is still a public contract — see [`../schemas/canonical-graph-export.schema.json`](../schemas/canonical-graph-export.schema.json).

What a mapping may and may not do is fixed by the specs, not by the mapping file:

- **One vocabulary.** A mapping coins **no** relation name. An entry that crosses as a KGP claim
  names the registry relation(s) it normalizes to; closing a gap means **adding a row to
  [`relations.tsv`](relations.tsv) / [`relations/<domain>.tsv`](relations/)**, never naming a
  relation only in a mapping. That is what keeps a mapping from becoming a second source of truth.
- **Three axes, not one.** *Dialect* (what logic a consumer may evaluate — KGP §5), *egress*
  (whether knowledge may leave at all — KGP §7.2), and *trust* (how much to believe a source —
  KGP §7, KINP §11) travel together and none implies another. `local-only` is an **egress** class,
  not a fourth dialect tier.
- **Immutability.** The relation-signature rule above holds across the boundary: a mapping entry's
  `id` is stable, and retargeting means adding an entry and superseding it, never rewriting a
  published one.

**Ontology vs. relations — two layers.** A node/edge ontology names *what entities are*; the
relation registry here names *how claims about those entities normalize* (arity, `arg_roles`,
`arg_types`, `symmetric`, dialect `tier` — KGP §3.2). A claim-bearing edge type therefore has a counterpart
relation in these TSVs; a node type does not, because it is an entity, not a claim.
