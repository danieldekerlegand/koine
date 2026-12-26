# koine/scenarios — the pressure tests that gate ratification

A **conformance scenario** is a hand-written, end-to-end story that pushes concrete data through
several participants at once and, at every step, marks what *held* and what *broke*. A scenario's
method is adversarial on purpose: **prefer finding breaks over asserting correctness**. Each break
becomes a numbered **delta** that must be folded into a spec before that spec is promoted
`draft → candidate → ratified`. These thirteen documents are the executable-in-prose form of that
gate; the [`conformance-scenario.md`](../specs/conformance-scenario.md) (KCS) format is how a
scenario is later encoded so the downstream console can replay it over real MCP/A2A connections.

**Prose is no longer enough for the second promotion.** Under [the ratification gate](../specs/README.md#the-ratification-gate)
a hand-walked pass is what earns `draft → candidate`, but `candidate → ratified` now requires the
**machine-replayable KCS encoding** of that pass — a document a conformant participant can actually
run. Every document below is therefore two things at once: the pressure test it already was, and the
source text for an encoding. **All thirteen now have one**, built and run downstream. The **KCS
encoding** column says, per scenario, exactly where that stands and what its last recorded run did.

## The scenarios

| Scenario | Pressure-tests | What it hunts | Deltas | KCS encoding |
|---|---|---|---|---|
| [`e2e-worlds-to-fabric.md`](e2e-worlds-to-fabric.md) | KINP ([`../specs/identity.md`](../specs/identity.md)), then KGP ([`../specs/grounding-pack.md`](../specs/grounding-pack.md)) | The **identity firewall** — a fiction NPC `based_on` real Napoleon flowing world-producer → knowledge-producer → identity-authority, so fictional facts never contaminate consensus reality. Its *Re-validation* pass then re-runs the claim-minting legs against KGP 0.5.1's retained canonical + RDF projection. | A–E, KGP-1/2 ✅ | ✅ **exists** — `kcs:worlds-to-fabric` · agora `console/src/kcs/scenarios/worlds-to-fabric.ts`. **Ran 2026-08-24, the one fully-live scenario (3/3)** → [results](e2e-worlds-to-fabric.md#downstream-results). ⚠️ **Predates KGP 0.6.0–0.8.2** — every claim it encodes is `id\|id`, so it asserts nothing about `arg_types` or any later fold and must be **extended**: five legs, and the lifecycle leg of 2026-12-25, downstream and unowned |
| [`e2e-media-transform.md`](e2e-media-transform.md) | KCB + KMI ([`../specs/capability-bus.md`](../specs/capability-bus.md), [`../specs/media-interchange.md`](../specs/media-interchange.md)) | **Any-to-any across four participants** — discovery + cross-plane path planning (mood→score), cross-participant CAS byte-fetch, spend ceilings, and the media→knowledge bridge. | F–L, MT-1…MT-3 | ✅ **exists** — `kcs:media-transform` · agora `console/src/kcs/scenarios/media-transform.ts`. Ran 2026-08-24, green, composer stood in → [results](e2e-media-transform.md#downstream-results). ⚠️ **Predates KCB 0.5.10** (§3.2, §4.4c) and must be **extended** |
| [`kmi-otio-roundtrip.md`](kmi-otio-roundtrip.md) | KMI §4.2a / §9.5 | **Additive metadata survival** — a third-party OTIO round-trip drops the KINP asset-id carrier and leaves only stale or local paths, forcing an answer on safe id re-attachment. | M-1 | ⚠️ **exists, but** (*focused pressure leg* — follow-up to `e2e-media-transform`) — `kcs:kmi-otio-roundtrip` · agora `console/src/kcs/scenarios/kmi-otio-roundtrip.ts`, which is `kcs:media-transform` re-titled over the same fixture, so **M-1 is unexercised** ([DR-4](kmi-otio-roundtrip.md#findings-from-the-downstream-run)) → [results](kmi-otio-roundtrip.md#downstream-results) |
| [`e2e-finetune.md`](e2e-finetune.md) | KFT ([`../specs/fine-tuning.md`](../specs/fine-tuning.md)) | The seams KFT **adds** on top of the four planes — the KGP egress gate, model-as-entity identity, and weight/export artifact conventions — on two text finetune jobs. | FT-A…H | ✅ **exists** — `kcs:finetune` · agora `console/src/kcs/scenarios/finetune.ts`. Ran 2026-08-24, green; pinned **KFT 0.5.0** on that run and 0.8.0 since; nothing asserted over §3.3 or §8.1 ([DR-5](e2e-finetune.md#findings-from-the-downstream-run)) → [results](e2e-finetune.md#downstream-results) |
| [`e2e-finetune-multimodal.md`](e2e-finetune-multimodal.md) | KFT, second pass | **Fully-multimodal** finetunes (image-text-to-text, text-to-video) over KMI assets, plus the **multi-provider** topology (a general provider + a specialist provider, routed by the registry). | FT-I…L | ✅ **exists** — `kcs:finetune-multimodal` · agora `console/src/kcs/scenarios/finetune-multimodal.ts`. Ran 2026-08-24, green; both trainer slots stood in ([DR-6](e2e-finetune.md#findings-from-the-downstream-run)) → [results](e2e-finetune-multimodal.md#downstream-results) |
| [`e2e-producer-exhaust-finetune.md`](e2e-producer-exhaust-finetune.md) | KFT, third pass | A producing **application's own training exhaust** (accepted edits, generations, preference pairs, QA labels) offered as a training set through the thin adapter of [`../decisions/ADR-0008-fabric-producer-adapter.md`](../decisions/ADR-0008-fabric-producer-adapter.md) — a corpus that is neither KGP claims nor image/video/audio bytes, arriving from a producer rather than an authority. | FT-M…Q, FT-W | ✅ **exists** — `kcs:producer-exhaust-finetune` · agora `console/src/kcs/scenarios/producer-exhaust-finetune.ts`. Ran 2026-08-24, green → [results](e2e-producer-exhaust-finetune.md#downstream-results). ⚠️ **Predates KFT 0.9.0** and must be **extended** |
| [`kft-resume-checkpoint.md`](kft-resume-checkpoint.md) | KFT §11.3 ([`../specs/fine-tuning.md`](../specs/fine-tuning.md)) | **Resuming an interrupted run** — §6 calls a checkpoint *resumable* and §3 has no slot that can name one, so the FT-C reproducibility anchor stops determining the run and the only slot that accepts the ref is the one no gate reads. Confirms the warm-start half of §11.3 first, then breaks the resume half. | FT-R…V, FT-X…Y | ✅ **exists** (*focused pressure leg* — follow-up to `e2e-producer-exhaust-finetune`; **folded into KFT 0.6.0**, and a re-run against the folded text is one of KFT's three counts) — `kcs:resume-checkpoint` · agora `console/src/kcs/scenarios/resume-checkpoint.ts`, which walks the seven steps against the **folded** text and names three properties it leaves unasserted for want of a §5 predicate. Ran 2026-08-26, **green**, `partial-live` (2/4). **[DR-11](kft-resume-checkpoint.md#findings-from-the-absence-of-a-downstream-run) is CLOSED** — recorded here as absent until 2026-09-02, a week stale. KFT keeps the conformance gate on this count; the 0.9.0 [re-run](kft-resume-checkpoint.md#re-run-kft-090-2026-12-25-ft-x-and-ft-y-are-gone-and-count-ii-closes) closes, and the encoding predates it → [results](kft-resume-checkpoint.md#downstream-results) |
| [`kft-audio-modalities.md`](kft-audio-modalities.md) | KFT §3.1 ([`../specs/fine-tuning.md`](../specs/fine-tuning.md)) | **The two audio rows, exercised for the first time** — `text-to-audio` (caption→audio) and `audio-to-audio` (paired asset↔asset with **no caption side**, the property §3.1 argues at length). Hunts §3.1's own additivity claim — *"neither row moves a clause of §4"* — against §4's text, and whether the pairing the second row is minted on has any carrier at all. This is **AUD-6**, the one koine-owned finding of [`../docs/reference/generative-audio-modalities-downstream.md`](../docs/reference/generative-audio-modalities-downstream.md). | AU-1…AU-6 | ✅ **exists** (*focused pressure leg* — follow-up to `kft-resume-checkpoint`) — `kcs:audio-modalities` · agora `console/src/kcs/scenarios/audio-modalities.ts`, landed at `agora` `e0f7a9a` on 2026-09-12, the day this file did. **Green**, `partial-live` (1/4). **[DR-14](kft-audio-modalities.md#findings-from-the-absence-of-a-downstream-run) is CLOSED.** It asserts what the leg found *holding* and leaves AU-1…AU-6 unasserted, so it **must be extended**: they folded at KFT 0.9.0 and the leg [closes](kft-audio-modalities.md#re-run-kft-090-2026-12-25-count-iii-closes) → [results](kft-audio-modalities.md#downstream-results) |
| [`e2e-live-schema-mutation.md`](e2e-live-schema-mutation.md) | KCB §7 ([`../specs/capability-bus.md`](../specs/capability-bus.md)) | **Evolution without a break** — a provider widens, re-prices, mutates-without-bumping, then ships a capability **v2 beside v1** and retires v1, all while a **live subscriber** keeps running. Hunts the one invariant of [ADR-0009](../decisions/ADR-0009-capability-versioning-deprecation.md): *a subscriber never learns of a break by failing.* | V-1…V-16 | ✅ **exists, and extended** — `kcs:live-schema-mutation` · agora `console/src/kcs/scenarios/live-schema-mutation.ts`. Its 2026-08-24 run was **green over four blocking deltas** ([DR-7](e2e-live-schema-mutation.md#findings-from-the-downstream-run)); those were folded at KCB 0.5.0, and on 2026-09-12 `agora:910` extended it to the full [**F1–F13**](e2e-live-schema-mutation.md#conformance-case-the-assertions-the-folded-text-requires-kcb-050) set, 16 → **44** assertions. **DR-7 is CLOSED**; green, `partial-live` (2/4). V-12…V-16 were folded on 2026-12-25 (KCB 0.5.10) and are not asserted, so it must be extended again → [results](e2e-live-schema-mutation.md#downstream-results) |
| [`e2e-multi-authority.md`](e2e-multi-authority.md) | KINP §11.1 + KCB §3.1 + KMI §7.1 ([`../specs/identity.md`](../specs/identity.md), [`../specs/capability-bus.md`](../specs/capability-bus.md), [`../specs/media-interchange.md`](../specs/media-interchange.md)) | **Federation without a privileged holder** — two independently built authority domains compose into one fabric: cross-authority `same_as` reconciliation, peering registries, and per-project CAS replication on reference. Hunts the three hazards [ADR-0012](../decisions/ADR-0012-federated-authority-roles.md) names — a firewall bypassed, a peered record that cannot be attributed, a replicated copy that loses identity, provenance or availability. | MA-1…MA-20 | ✅ **exists, and extended** — `kcs:multi-authority` · agora `console/src/kcs/scenarios/multi-authority.ts`. Its 2026-08-24 run was **green over six blocking deltas** ([DR-8](e2e-multi-authority.md#findings-from-the-downstream-run)); on 2026-09-12 `agora:910` extended it to the folded text of KINP 0.4.0 and KMI 0.3.5, 13 → **27** assertions. **DR-8 is CLOSED**; green, `partial-live` (3/6), and every live slot is still in domain A ([DR-9](e2e-multi-authority.md#findings-from-the-downstream-run)). MA-14…MA-20 were folded on 2026-12-25 (KCB 0.5.10, KMI 0.3.9) and are not asserted, so it must be extended again → [results](e2e-multi-authority.md#downstream-results) |
| [`kcb-subscription-firehose.md`](kcb-subscription-firehose.md) | KCB §8.1 ([`../specs/capability-bus.md`](../specs/capability-bus.md)) | **A firehose world drowns its subscriber** — KCB's last open question at the time. Hunts whether `cost` + spend ceilings (§2.1/§5) reach a *stream* at all, what a saturated subscriber may do other than disconnect, and whether the host §8.1 parks flow control on is even on the path that ADR-0001 routes peer-to-peer. | BP-1…BP-10 | ✅ **exists** (*focused pressure leg* — follow-up to `e2e-live-schema-mutation`; **folded into KCB 0.4.7**, and a re-run against the folded text is the fourth of KCB's gates) — `kcs:subscription-firehose` · agora `console/src/kcs/scenarios/subscription-firehose.ts`, with the predicates §5 cannot state declared as console extensions (BP-6). Ran 2026-08-26, **green**, `partial-live` (3/4). **[DR-12](kcb-subscription-firehose.md#findings-from-the-absence-of-a-downstream-run) is CLOSED**; §4.2's count closed by hand walk on 2026-12-25, and the encoding predates that text and must be extended → [results](kcb-subscription-firehose.md#downstream-results) |
| [`kcb-cross-owner-posture.md`](kcb-cross-owner-posture.md) | KCB §4.3 ([`../specs/capability-bus.md`](../specs/capability-bus.md)) + [ADR-0013](../decisions/ADR-0013-autonomy-posture-boundary-clause.md) | **A caller's autonomy posture crosses an ownership boundary** — the two cross-owner edges of [`../ECOSYSTEM.md`](../ECOSYSTEM.md) §3, walked with a caller whose rule is *nothing a person cannot undo tomorrow runs unattended*. Hunts whether the fabric can state that rule at all, which posture wins when caller and callee disagree, and whether a posture survives a delegated leg to a third owner the caller never sees. | AP-1…AP-10 | ✅ **exists** (*focused pressure leg* — follow-up to `kcb-subscription-firehose`; **folded into KCB 0.4.8**, and a re-run against the folded text is the fifth of KCB's gates) — `kcs:cross-owner-posture` · agora `console/src/kcs/scenarios/cross-owner-posture.ts`, with AP-1/AP-7's predicates declared as console extensions. Ran 2026-08-26, **green**, `partial-live` (2/4). **[DR-13](kcb-cross-owner-posture.md#findings-from-the-absence-of-a-downstream-run) is CLOSED**; §4.3's count closed as text on 2026-12-25 and still waits on ADR-0013's **W3**. The file also holds the walks of §4.6, §4.8 and §5's card signature (Steps 9 to 12), which no encoding asserts → [results](kcb-cross-owner-posture.md#downstream-results) |
| [`kcs-format-stress.md`](kcs-format-stress.md) | KCS ([`../specs/conformance-scenario.md`](../specs/conformance-scenario.md)) | The **scenario format itself** — by trying to encode the other hand-written scenarios above as KCS documents and finding where the format can't express what they need. | M…Q, **R** | ✅ **exists** — `kcs:format-stress` · agora `console/src/kcs/scenarios/format-stress.ts`. Ran 2026-08-24, green — but KCS's artefact is the *attempt* at the nine above, not this run (see below), and that attempt drifted from §5 ([DR-10](kcs-format-stress.md#findings-from-the-downstream-run)). **Re-validated by hand on 2026-09-03 and not clean**: M/N/O/P flip (three corroborated by the run), but the 0.3.0 fold under test only half-flips → new blocking delta **R** ([`structure_matches`'s comparison basis is fixed nowhere](kcs-format-stress.md#findings-from-the-re-validation)), so KCS stays candidate. **Folded at 0.5.0 and re-validated clean on 2026-12-25** ([walks](kcs-format-stress.md#re-validation-kcs-050-walked-2026-12-25)); the encoding predates it → [results](kcs-format-stress.md#downstream-results) · [re-validation](kcs-format-stress.md#re-validation-kcs-030-walked-2026-09-03) |

## How a scenario reads

Each is a **story** (a plain-language request), a **setup** (the participants and the manifests
they publish, in the KINP §3.4 placeholder namespaces — `worldsim` / `analyzer` / `refkb` /
`mediastore`), then **numbered steps** each tagged ✅ *held* or 🔴/🟡 *broke*, and a **Findings**
table collecting the deltas with a severity and which spec clause they land in. A scenario that has
served its purpose keeps a **Resolution** note recording which spec version folded its deltas, and
stands thereafter as the historical record of what the pressure test found.

Concrete deltas already folded: KINP A–E (→ 0.2.0), KCB/KMI F–L (→ KCB 0.2.0 / KMI 0.2.0), KFT
FT-A…L (→ KFT 0.3.0) and **FT-M…Q** (→ KFT 0.4.0, from the third pass; additive intake fields, so KFT
returned Ratified → **candidate**; all three of its counts closed on 2026-12-25 — see that scenario's *Re-validation —
KFT 0.4.0* section). **KGP 0.5.0**'s standards decision
([`../decisions/ADR-0006-kgp-rdf-prov-jsonld-relationship.md`](../decisions/ADR-0006-kgp-rdf-prov-jsonld-relationship.md))
has been re-validated against [`e2e-worlds-to-fabric.md`](e2e-worlds-to-fabric.md) (see its
*Re-validation* section — claim-id convergence, the §7 filters, and every projection's round-trip all
hold). Its two minor projection findings, **KGP-1/KGP-2**, are **closed** in **KGP 0.5.1** (§4's
ProbLog rule and §4.1's annotation vocabulary). KGP then sat at **candidate** on one remaining gate —
the downstream RDF-star / PROV / JSON-LD **round-trip fixture**, a validator artifact per
[ADR-0001](../decisions/ADR-0001-control-plane-topology.md) — which was **delivered and read at a
named sha on 2026-08-28**, closing it; **KGP 0.5.2 was promoted to `ratified`**
([`../docs/reference/kgp-projection-gate-verification.md`](../docs/reference/kgp-projection-gate-verification.md)).
**KGP is `candidate` again at 0.6.0** (2026-09-12) on the `arg_types` fold — INT-3, which makes
which canonicalization rule a claim argument is emitted under a registry fact — and its count lands
**on this page**: the fixture is untouched, but every claim in
[`e2e-worlds-to-fabric.md`](e2e-worlds-to-fabric.md) stands on an `id|id` relation, so the scenario
and `kcs:worlds-to-fabric` assert nothing about the fold and must be **extended, not re-run**
(**DR-7**'s shape on a third spec). KGP is now **0.8.2** and the count has grown with it: the encoding
owes **five** legs, the fifth being the golden pack and its `pack_id`. koine's half, the scenario section,
was written and walked on 2026-12-24
([record](e2e-worlds-to-fabric.md#re-ratification-what-kgp-080-gates-here-2026-12-24)); the encoding is
downstream and **unowned**. So is an extension of the round-trip fixture to the terms 0.7.0 and 0.8.1 mint.
**KMI**'s OTIO adoption has been re-validated against
[`e2e-media-transform.md`](e2e-media-transform.md) (see its *Re-validation* section — the additive
layer holds, no delta reopened). Both **KCB 0.4.0** and **KMI 0.3.1** nonetheless remained
**candidate** (that count closed on 2026-12-25) pending a re-run of the same scenario against KCB's AgentCard-extension manifest
shape, which its discovery steps exercise; KCB carries a **second** gate on top of it — the §7.5
break-test of its versioning section, which has now **landed and been run**
([`e2e-live-schema-mutation.md`](e2e-live-schema-mutation.md)) and did **not** pass clean: deltas
**V-1…V-8**, blocking **V-2/V-4/V-5/V-7**, all additively foldable into a KCB **0.5.0** minor.
**V-1…V-7 were folded on 2026-08-26** (`chief/86`) at exactly that version — **KCB 0.5.0**, which
also discharges §2.2's long-declared standalone-manifest removal — with V-8 closed unfolded as
evidence for KCS §7 open question 1, two remainders deferred with triggers and the shape-registry
alternative rejected on the record. **KCB nevertheless stays candidate**: a fold does not close its
own gate, so that count became a re-run against the folded text. It was walked on 2026-09-03 and
again on 2026-09-12, did not close either time, and closed on 2026-12-25 against KCB 0.5.10, which folds **V-12…V-16**. That scenario's *Fold status* section re-reads each finding against
the folded spec; its *Re-ratification — what this pass gates* section states what a clean re-run
would license; and its *Conformance case* section is the assertion set (**F1–F13**) the KCS
encoding needed before a re-run could assert the fold at all — grown downstream on 2026-09-12
(**DR-7**, closed).

**KCB's autonomy-posture clause** — the boundary half of **G5**, authorized by
[ADR-0013](../decisions/ADR-0013-autonomy-posture-boundary-clause.md) and specified as **§4.3** in KCB
0.4.8 — is gated by [`kcb-cross-owner-posture.md`](kcb-cross-owner-posture.md), which did **not** pass
clean either: deltas **AP-1…AP-8**, blocking **AP-5** (a truthfully-declared read-only capability
re-dispatches to a third owner and makes the caller's data permanent, because the effective posture is
computed pairwise and evaporates at the second hop while spend propagates by grant). Every one is
additive. That was a **fifth** count against the same KCB candidate, gating §4.3 alone.

**KCB's §8.1 backpressure question** — its last open one at the time — has been pressure-tested by
[`kcb-subscription-firehose.md`](kcb-subscription-firehose.md), which also did **not** pass clean:
deltas **BP-1…BP-6**, blocking **BP-3/BP-5**, every one additive. Its sharpest finding is not that
the host's cost advisor is inadequate but that §3's route-by-lookup-not-proxy rule keeps it **off the
stream path**, so the parking assignment cannot be discharged downstream by anyone. That is a
**fourth** count against the same KCB candidate; its *Re-ratification — what this pass gates* section
carries the per-spec table and the dated **Resolution**.

**All four of those KCB counts were re-run on 2026-09-03, by hand against the prose, and none of them
closes.** Each carries its own verdict in its own document — *Re-run — the KCB legs walked by hand
against KCB 0.5.0* in [`e2e-media-transform.md`](e2e-media-transform.md), *Re-run — Steps 3, 5, 6, 7,
8, 9 and 10* in [`e2e-live-schema-mutation.md`](e2e-live-schema-mutation.md), *Re-run — Steps 1–8
walked by hand against §4.2* in [`kcb-subscription-firehose.md`](kcb-subscription-firehose.md), and
*Re-run — Steps 1–8 walked by hand against §4.3* in
[`kcb-cross-owner-posture.md`](kcb-cross-owner-posture.md). **Every folded delta holds under
re-attack** — F/G/J/K/L against the card extension, V-1/V-2/V-4/V-5/V-7, BP-1…BP-5 (including blocking
BP-5) and AP-1…AP-8 (eight of eight, including blocking AP-5) — so no fold is reopened and no model is
in question. What each count grew instead is a **carrier** or **perimeter** break: **MT-1** (a §3 path
plan names no version per leg, and §4.4c(2) silently resolves one), **V-9** (`payload_schema_id` is not
consumer-verifiable), **V-11** (the canonicalization rule id is `MAY` on the branch that needs a MUST),
**V-10** (§7.2's `binding` row routes a MUST to a frame §7.3g does not name), **BP-7** (§4.2b's
honour-or-refuse rule stops at registration and says nothing about a live adjustment), and **BP-8** /
**AP-9** (§4.2a's and §4.3a's declared **minor** bumps have no row in §7.2's normative table). Four of
those six are the *same* defect on the *same* axis — an operand kept **outside** the `schema_id` digest
with a declared consequence and nothing carrying it — which is the axis
[ADR-0014](../decisions/ADR-0014-federated-merge-merges-attributions.md) named in advance; and the
walks establish that ADR-0014's own missing carrier for §7.3's *deprecated marking* reproduces with a
**single registry**, so it is a base gap rather than a federation one and blocked count (ii) as well as
count (iii). **That carrier was published at KCB 0.5.1 on 2026-09-12**, which discharges it as a
precondition of count (ii) — and count (iii)'s re-run against it returned **MA-14/MA-15/MA-16** in its
place. **V-9 and V-11 were folded the same day at KCB 0.5.3, and count (ii) re-run against them
(`chief/940`): neither reproduces, Step 9's ADR-0014 blocker is discharged here too, and the count
still does not close** — **V-10** stands unfolded and four new perimeter deltas join it, **V-12**
(§7.1(d)'s retrievable branch is a *content address*, an integrity instrument, while failure mode 2 is
a staleness failure), **V-14** (the new MUST binds the provider and no clause gives the consumer the
reading), **V-15** (§7.3a(a) collides with §2's `removal_version` SHOULD) and **V-13**. **V-10, BP-8
and AP-9 were then folded the same day at KCB 0.5.4 / 0.5.5 — §7.2's table gains the `volume` and
`effect` rows those sections were declaring a minor bump against, and §7.3g gains a fourth frame,
`entry_changed`, as the carrier three routed MUSTs were missing — and counts (ii), (iv) and (v) were
each re-run separately (`chief/950`), one verdict per count: none of the three deltas reproduces, and
none of the three counts closes.** (ii) → **V-16** and (v) → **AP-10**, one defect on two axes — the
frame names *which* operand moved and carries **no new value**, so §7.3g's *puts the new address in its
hands* rests on a re-`describe` no clause requires, and a live subscriber told *`effect` moved* has no
class to feed §4.3c's intersection while §4.3f evaluates a `subscribe` posture **once at registration**.
(iv) → **nothing**: the same omission was put to `volume` and does not bite, so count (iv) is held open
by **BP-7** alone. **MT-1 was then folded the same day at KCB 0.5.6 / 0.5.7 — §3's path result names
the `(name, version)` each leg was matched over, and §4.4c refuses **plan mismatch** where the resolved
major differs from a presented `planned_leg` — and count (i) was re-run against it (`chief/960`):
MT-1 does not reproduce, F/G/J/K/L hold for a second consecutive walk, and the count still does not
close.** It breaks on the fold's own perimeter → **MT-2** (High, carrier: no clause of §3, §4 or §7
types a path **request** or a path **result**, and §4.4c types `planned_leg` *"as §3 returned it"*
against that absence, so an unparseable plan is an absent plan — the seventh finding on ADR-0014's
axis) and **MT-3** (Med-High, scope: the cross-check binds the party that cannot know a selection
happened, and no response names the resolved major). **BP-7 was then folded the same day at KCB 0.5.8
— §4.2b owes a live adjustment on §4.2d's channel one of `applied` / `cannot-honour` / `unsupported`,
and *silence is not one of them* — and count (iv) was re-run against it (`chief/970`): BP-7 does not
reproduce, blocking BP-5 holds for a third consecutive walk, and the count still does not close.** It
breaks on the fold's own perimeter, and on the sharpest instance of the axis yet → **BP-9** (High,
carrier: the three answers, the request they answer and the subscriber-minted **id** that correlates
them have **no frame name, field, key or envelope**, on a channel whose §7.3g rule — *an unnamed frame
is one every conformant participant MUST ignore* — this very fold widened to run in **both**
directions; the eighth finding on ADR-0014's axis) and **BP-10** (Med-High, collision: the answer is
owed per **frame** while two of the three ways are written per **operand**, and `applied` does not fix
which set it enumerates). **All six KCB counts stood on that date**; they closed on 2026-12-25. None of these verdicts is a `green` line: three of the four
encodings return green over open blocking deltas, which is what **DR-7** and **DR-8** are the record of.

The **three federation §-edits** — [ADR-0012](../decisions/ADR-0012-federated-authority-roles.md)
applied to KINP §11 decision 1, KCB §3.1 and KMI §7.1 — are gated the same way, by
[`e2e-multi-authority.md`](e2e-multi-authority.md), which has now landed and been run and also did
**not** pass clean: deltas **MA-1…MA-11**, blocking **MA-1…MA-6**, every one additive. **MA-1…MA-10
were folded on 2026-08-26** (`chief/85`) — **KINP 0.4.0**, **KMI 0.3.5**, **KCB 0.4.9**, with KGP
taking an Editorial entry and no version move, and MA-11 closed unfolded as evidence for KCS §7 open
question 1. **All three specs nevertheless stay candidate**: a fold does not close its own gate, so
each count reads as a **re-run of that pass against the folded text** — and **those re-runs have now
happened, by hand, on 2026-09-03, and only KINP's flips in full.** Steps 1–10 were walked first
(`chief/89`): KINP's four gating steps flip and its prose leg is discharged with one declared residual;
**KCB count (iii) does not close** (Step 5, [ADR-0014](../decisions/ADR-0014-federated-merge-merges-attributions.md)'s
decided-but-unwritten clause); **KMI count (i) does not close** (Step 10, new delta **MA-12**, whose
carrier belongs on KCB §4's `fetch`). Steps 8–10 were then **re-attacked** the same day, after the four
KCB walks above, because four of their seven findings sit on the axis KMI's `license`/`egress` pair also
sits on — an operand kept outside a content digest with a declared consequence and nothing carrying it.
Step 8 holds and Step 10 re-confirms MA-12, but **Step 9 reverses**: two conformant envelopes for one
`asset` id may carry different policies, §7.1(e)'s MUST is written over *the asset* while every operand
a holder can obtain is a property of *an envelope*, and nothing ranks them → new delta **MA-13** (High,
structural, KMI-only and additive). That pass is still the whole of KINP's gate, two of KCB's eight counts ((iii) and (vi)), and one of KMI's two; **KINP is not promoted** (its encoding predated the fold; it was
extended on 2026-09-12, **DR-8** closed, which covers 0.4.0's clauses; 0.5.0's `activity` kind and 0.6.0's identifier
grammar need assertions, or an owner's ruling that they are not owed, before the promotion decision) and **neither KCB nor
KMI is promotable**. **KCB's steps were
then walked a third time on 2026-09-12**, against the version that writes ADR-0014's clause (**KCB
0.5.1**): the 2026-09-03 blocker **does not reproduce**, Step 6 flips and Step 7 half-flips, but
**Step 5 still does not flip** → **MA-14**, **MA-15** and **MA-16**, three carrier-or-scope breaks in
the new clause (two of them present in the ADR's Decision verbatim), all additive, all KCB-only and
**one edit** between them. **Count (iii) still does not close.** **KMI's steps were walked twice more on the
same day**: first against **KCB 0.5.2 / KMI 0.3.7**, the versions that fold **MA-12** — which **does
not reproduce**, while §4.5's *perimeter* breaks on **MA-17** (High, carrier: the four `fetch`
outcomes are named and no field is fixed to read them from, on the one verb KCB types by no protocol
— so the implementation-private status string KMI §7.1(f) forbids returns as the **slot**) and
**MA-18** (Med, mis-route), both **KCB's** — and then against **KMI 0.3.8**, which folds **MA-13**.
**MA-13 does not reproduce either**, and **Step 9 half-flips** on the perimeter of that fold's own
sentence: **MA-20** (High, carrier — §7.1(d) permits the `license`/`egress` pair to travel and fixes
**no shape, field, envelope or attribution** for it, so what arrives is a §2 field outside a §2
envelope) and **MA-19** (Med-High, collision — (e)'s per-axis reading composes a pair no participant
asserted and (d) carries it, against (d)'s own MUST NOT synthesize). **KMI count (i) did not close**
on either walk (it and KCB's counts (iii) and (vi) closed on 2026-12-25, at KMI 0.3.9 and KCB 0.5.10; KMI's was reopened the same day by later walks), and the pattern the two share is the one worth carrying: **a fold does not close its
own gate, and the re-run is where the fold's perimeter is found.** All five walks are recorded in the
scenario, one section each. Its *Fold status* section re-reads each finding against the folded specs, and
*Re-ratification — what this pass gates* carries the per-spec table, what a clean re-run would
license, and the dated **Resolution**.

## The KCS encodings — all thirteen exist, and none of the six specs is promoted by that

> **Corrected 2026-12-24.** This section read *"twelve of thirteen"* and held **DR-7**, **DR-8** and
> **DR-14** open. All three were discharged downstream on **2026-09-12** — the audio encoding at
> `agora` `e0f7a9a`, the two extensions by `agora:910` (merged `67c43bd`) — and koine did not learn
> for three months. Verified by **running** the downstream gates at `agora` `f94a3d0`
> ([`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md)
> §6.5). The two corrections below are kept as the record of the same lag happening twice before.

> **Corrected 2026-08-26 by `84-record-the-downstream-results`.** From 2026-08-19 to this date this
> section and the column above said `planned` nine times while all nine encodings existed. They were
> built downstream at `agora/console/src/kcs/scenarios/` (`agora chief/75`, merged `f853240`) and the
> suite was run over live MCP/A2A links (`agora chief/76`, merged `f32508e`); the column was
> deliberately left stale until the run could be recorded alongside it, because a column reading
> `exists` above ten empty `## Downstream results` sections would have traded one wrong reading for
> another. Both halves land together here: the sections are populated and the column is flipped.
> Verified against the artifacts rather than a `passes` flag —
> [`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md).

> **Corrected again 2026-09-03.** This section read *"nine of twelve exist, and the other three are
> the ratification tail"* until today. The three were encoded downstream at `agora` **`378fd3c`** on
> **2026-08-26 12:30:18** — forty-nine minutes after the koine document that recorded them as missing
> was last written — and the same commit **regenerated the evidence artifact** to twelve scenarios.
> koine did not learn for a week. Verified on 2026-09-03 by **running** the two downstream gates at
> `agora` `main` = `c971fc2`, not by reading a status line
> ([`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md)
> §6.4). The direction of that error is the mirror of the KGP one: koine believed a deliverable had
> **not** landed when it had.

Read the **KCS encoding** column honestly: it says `exists` **thirteen** times — some of them
marked ⚠️, one (`kcs:kmi-otio-roundtrip`) because a finding records it does not exercise the row it sits
in and the others because they predate the text of today, and several more carrying a finding of the kind that qualifies what the run proved. A cell with
no finding on it is the only cell that reads clean.

**The cross-repo obligation still has no red light in this repo, in either direction.** Nothing in
`.chief/verify.sh` goes red when a scenario arrives without an encoding, and nothing goes green when
one lands. The first cost a week in August (**DR-11**/**DR-12**/**DR-13**); the second cost three
months here. The remedy is unchanged: whoever adds a file says so by hand, and whoever reads this
column re-verifies it by running the downstream gates.

*(The reading of 2026-09-12. Every count named here has since closed by hand walk, on 2026-12-25.)* **What that did to the ladder: nothing, and saying so is the point.** Under
[the ratification gate](../specs/README.md#the-ratification-gate) an encoding is a **precondition**,
never a promotion, and every spec that was blocked on one is still blocked on the count the encoding
was a precondition *of* — KFT on two re-runs that were both walked on 2026-09-03 and neither of which
closed, KCB §4.2 and §4.3 on their own re-runs, **also walked that day (`chief/92`) and neither of
which closed either** (§4.2 → **BP-7**/**BP-8**, though blocking BP-5 does not reproduce; §4.3 →
**AP-9**, with eight of eight AP deltas flipping and ADR-0013's **W3** unmoved) — and both were
**re-run again on 2026-09-12 (`chief/950`)** against the fold that answered BP-8 and AP-9, with the
same result: §4.2's count is now held open by **BP-7** alone and returned no new delta, §4.3's by
**AP-10** and by W3, and neither encoding was consulted for either verdict, both being green and both
predating the fold. §4.2's count was **re-run a third time on 2026-09-12 (`chief/970`)**, against the
fold that answered BP-7, and did not close then either — **BP-9** and **BP-10**, both on the fold's
perimeter, with that encoding now predating **three** publications of the section it gates. Two qualifications
stood until 2026-09-12 — **DR-7** (count (ii)'s encoding **predated** its fold, so it had to be
*extended*, not re-run) and **DR-8** (the same for `kcs:multi-authority`) — and both are closed. What
a promotion argument has to answer now is the same objection where it still holds: the KGP
`kcs:worlds-to-fabric` encoding predates 0.6.0, 0.7.0 and 0.8.x, the §4.2 and §4.3 encodings predate
KCB's later folds of those sections, KCB §4.4c's `planned_leg` cross-check and its named resolved major, and all of §4.5, §4.6 and §4.8, are asserted by none, nor are KFT
§3.3, §8.1 (**DR-5**) and its third audio row, nor KCS §3.1, §5.1 and §9, and neither is KMI
0.3.8's rule for which policy pair governs. **This is the cleanest demonstration the register has of what the gate is
worth**: the two encodings arrived, the artefact objection lifted, and the two counts they
preconditioned are exactly as open as they were — because an encoding is a precondition and never a
verdict.

The column's three states mean:

- **exists** — a machine-replayable KCS document is checked in, and a conformant participant can run
  it over its real MCP/A2A connections. Only this state satisfies the gate. A ⚠️ on it means the
  document exists and ran, but either a named finding records that it does not exercise what its row
  claims, or it predates the spec's text and must be extended.
- **planned** — the encoding is owned by a named tasklist and not yet built. **No row reads this
  today**; the state is kept because the next scenario added to this directory may start here.
- **absent** — no encoding and no owner. A spec whose scenario reads `absent` cannot be ratified and
  has nothing scheduled that would change that; the honest move is to schedule it, not to promote
  the spec. **No row reads this today either**, and the state is kept for the same reason `planned`
  is: the next scenario added here starts at one of the two.

**What the three formerly-`absent` rows cost, and what closed them.**
[`kft-resume-checkpoint.md`](kft-resume-checkpoint.md) landed with `chief/69`,
[`kcb-subscription-firehose.md`](kcb-subscription-firehose.md) with `chief/70` and
[`kcb-cross-owner-posture.md`](kcb-cross-owner-posture.md) with `chief/71`, all on 2026-08-26,
after the nine encodings were built. The red light was downstream and deliberate: `agora`'s
`console/src/kcs/scenarios/coverage.test.ts` asserts set-equality between its `KOINE_SCENARIOS` list
and this directory's `*.md`, so it went **red** naming **all three**. It went **green** the same
afternoon at `378fd3c` — twelve entries, twelve distinct sources, `0 skipped` — and stays green
(3 tests passed, re-run at `agora` `c971fc2`, 2026-09-03).

**The obligation has no red light in koine, in *either* direction, and that is the durable finding.**
`.chief/verify.sh` checks links, status mirrors, schemas and the registry. It cannot notice a
scenario added here without an encoding, and it cannot notice the encoding arriving either — the
second is how this column stayed wrong for a week. Adding a file to `scenarios/` is a cross-repo
obligation with no local red light; **so is being told one was discharged**, and the only remedy is
the one this section now models: re-verify against the downstream artifacts on a schedule, by running
them.

**These two registers must agree, and this one is the register of record.** The **KCS encoding**
column above is restated in [`../ROADMAP.md`](../ROADMAP.md) **Phase F4**; when the two disagree,
this column is the one to read and the ROADMAP restatement is the bug — the same rule the spec
version/status tables follow. Neither, however, is the *source*: both are derived from artifacts that
live downstream — the encodings at `agora/console/src/kcs/scenarios/` and the run record at
`agora/console/evidence/kcs-live-run.json` — so a disagreement with those is closed by
**re-verifying against them** ([`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md)),
never by editing this prose to match a memory. koine holds no link to that repo in any spec, schema,
registry, or policy file, and this pointer stays README-level for that reason.

**A second gap survived the console.** An attempt to encode a producer-conformance
exercise as a KCS document — [`../docs/reference/interop-trial.md`](../docs/reference/interop-trial.md),
finding **INT-11** — found that KCS §3's step vocabulary and §5's assertions range over *interactions
between live participants*, and that no step means *"here is an artefact; is it conformant?"*. That
is the first verdict a third-party implementer needs and the one they cannot currently obtain, since
they have nobody to run against. **KCS 0.5.0 §3.1 closed it as a format on 2026-12-24**: a `validate` step
checks a supplied artefact with no participants. The gap an implementer feels is still there until a runner
downstream implements the step, and none does.

**Who built them.** Encoding and running are downstream runtime work, not contract work
([ADR-0001](../decisions/ADR-0001-control-plane-topology.md)): koine specifies the format (KCS) and
holds the prose; the console that replays a KCS document lives in a runtime commons. Both halves are
tracked in [`../ROADMAP.md`](../ROADMAP.md) **Phase F4**, and both are **delivered** —
`agora chief/75-encode-scenarios-as-kcs` (merged `f853240`) encoded nine of the documents above and
`agora chief/76-run-kcs-over-live-links` (merged `f32508e`) ran the suite over real connections,
using **delta-N `standin`** fixtures for the thirteen participant slots nobody has adopted yet
(**DR-1**). Those two tasklists were the only path by which a spec could earn the artefact its
ratification now requires, which is why Phase F4 sat on the critical path rather than beside it.
**That path is now finished**: the remaining three encodings landed at `agora` `378fd3c` on
2026-08-26 with a regenerated artifact (twelve scenarios, `sha256-eb8fdc9c…36dd5`, 26 of 44 slots
live), and the thirteenth at `e0f7a9a` on 2026-09-12 (`sha256-fe3dba96…b69e3`, 27 of 48). The re-runs they were a precondition of closed on 2026-12-25, and what is left is to extend the encodings to the folded text.

**`kcs-format-stress.md` is the exception, and deliberately so.** Its subject is the format itself,
so the artefact that exercises KCS's clauses is not a run *of* it — it is the attempt to encode the
other scenarios *in* it, and every place the format could not say what a scenario needed. That is
what produced its deltas, and it is why KCS is the one spec whose conformance artefact is earned by
**use** rather than by a run (the full argument, and why it is not circular, is in
[`../specs/README.md`](../specs/README.md#the-ratification-gate)). Practically: `agora chief/75`
discharged KCS's debt as a by-product of discharging everyone else's — and, being an attempt rather
than a run, it is also where the attempt's own drift from §5 shows up, recorded as **DR-10**.

## Downstream results — where a real run's result lands

A KCS document that has been run produces a result, and that result has to land somewhere a
ratification gate can read. It lands **here**, in the scenario it ran: each scenario gains a
**`## Downstream results`** section, appended once a run has actually happened, recording per run —

- the **run date**;
- the **participants by role** (producer / consumer / authority / host / provider) — roles, never
  product names or endpoints, per this repo's standing rule;
- **pass / fail per assertion**, each assertion carrying the spec clause it cites; and
- for a failure, the finding it opens or the existing delta it reopens.

The section stays **instance-free and role-scoped**: a real deployment's hosts, endpoints, and
topology are instance data and stay in the operator's private integration repo. What koine records is
that *some* conformant participant in a given role passed or failed a clause-cited assertion — which
is all a gate needs and all a contracts repo may hold.

**Which gate consumes it.** The spec-owner ratification gate does, on both promotions it governs: a
re-ratification (ROADMAP Phase 1) **MAY** cite a recorded downstream pass as evidence alongside the
hand-walked re-validation, and **MUST** reopen a finding that a recorded downstream failure
contradicts. A recorded result never promotes a spec on its own — promotion stays the owner's
deliberate act — but an owner may no longer promote *past* a recorded failure without answering it.

### The run of record — 2026-09-13

The suite-level facts of the current downstream artifact, so no scenario has to restate them. Each
scenario's own section records the run it was written against, and the three documents whose encodings
changed on 2026-09-12 carry a second, dated record.

| | |
|---|---|
| Evidence | **`sha256-fe3dba969c5c277963694e2239a8759dfd4d81af6e3d18ebecc7675e851b69e3`**, generated **2026-09-13T00:33:10.262Z**, held downstream at `console/evidence/kcs-live-run.json` and regenerable by one committed command. It **supersedes** `sha256-eb8fdc9c…36dd5` (2026-08-26, twelve scenarios, 26 of 44 slots live), which had superseded `sha256-2d9e6c43…c17bb3` (2026-08-24, nine scenarios, 19 of 32) |
| Verified by | [`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md) — §6.5: the downstream gates run at `agora` `f94a3d0` on 2026-12-24, not a status line |
| KCS version | 0.4.0 (as declared by every document — but see **DR-10**) |
| Scope | **thirteen** scenarios, **48** participant slots, **27 live** / 21 delta-N stand-in (**56%**) |
| Suite verdict | `green: true` · `live_pass: false` · **`partial-live`** · `transport_failures: []` |
| Fully live | **one** — `kcs:worlds-to-fabric` (3/3). Every other scenario stood in for at least one participant. |

**What `green` means and does not mean.** Per the runner, a scenario is `green` when every step and
every assertion it encodes passed with no transport failure. It does **not** mean the pressure test
came out clean: the encodings deliberately do not assert an unfolded delta, so
[`e2e-live-schema-mutation.md`](e2e-live-schema-mutation.md) was green with V-12…V-16 open,
[`e2e-multi-authority.md`](e2e-multi-authority.md) with MA-14…MA-20 open, and
[`kft-audio-modalities.md`](kft-audio-modalities.md) with AU-1…AU-6 open. All of them have been folded since, and the encodings do not assert the folds. Reading `green` as "the
spec holds" is a larger version of the mistake this repo already made once with `passes: true`.

### Findings from the run — DR-1…DR-14

Each is defined **once**, in the document it bites, in that document's `## Downstream results`
section. This table is the index, not a second copy.

**Six of the fourteen are closed.** **DR-11**, **DR-12** and **DR-13** on 2026-08-26 (`agora`
`378fd3c`, verified by running at `c971fc2` on 2026-09-03) and **DR-14** on 2026-09-12 (`e0f7a9a`)
each said a scenario had no machine-replayable document. **DR-7** and **DR-8** said something
sharper — an encoding that *predates* the fold it would have to assert — and `agora:910` closed both
on 2026-09-12 by extending the two documents. The last three were verified by **running** the
downstream gates on 2026-12-24
([`../docs/reference/kcs-encoding-gate-verification.md`](../docs/reference/kcs-encoding-gate-verification.md)
§6.5). **No spec was promoted by any of the six**: an encoding is a precondition, and every count one
of them preconditioned closed by hand walk, KINP's on 2026-09-03 and the others on 2026-12-25.

| # | Severity | Where it is defined | In one line |
|---|---|---|---|
| DR-1 | Minor | *here* | 21 of 48 participant slots are stand-ins (13 of 32 in the first run); only one scenario runs fully live |
| DR-2 | Minor | *here* | The evidence artifact records a per-scenario aggregate, not pass/fail per assertion with its cited clause |
| DR-3 | High | [`e2e-worlds-to-fabric.md`](e2e-worlds-to-fabric.md#findings-from-the-downstream-run) | The KGP **R3** projection round-trip is not encoded, so the fully-live pass does not touch KGP's outstanding fixture gate |
| DR-4 | High | [`kmi-otio-roundtrip.md`](kmi-otio-roundtrip.md#findings-from-the-downstream-run) | Its encoding is `kcs:media-transform` re-titled; **M-1** and the KMI 0.3.3 fold are unexercised |
| DR-5 | High | [`e2e-finetune.md`](e2e-finetune.md#findings-from-the-downstream-run) | The suite asserts nothing (pinned at KFT 0.5.0 on the 2026-08-24 run, 0.8.0 since) over §3.3's conversion round-trip or §8.1's graded refusals |
| DR-6 | Minor | [`e2e-finetune.md`](e2e-finetune.md#findings-from-the-downstream-run) | The **training-provider** role is a stand-in in all three KFT passes; no live participant has held it |
| DR-7 | ~~High~~ **CLOSED 2026-09-12** | [`e2e-live-schema-mutation.md`](e2e-live-schema-mutation.md#findings-from-the-downstream-run) | `green` over a pass with four blocking deltas open. The deltas folded at KCB 0.5.0 and `agora:910` extended the encoding to F1–F13 (44 assertions; F3, F9 and F13 in part); KCB count (ii) closed on 2026-12-25; V-12…V-16 are folded and not asserted |
| DR-8 | ~~High~~ **CLOSED 2026-09-12** | [`e2e-multi-authority.md`](e2e-multi-authority.md#findings-from-the-downstream-run) | `green` over a pass with six blocking deltas open. They folded at KINP 0.4.0 / KMI 0.3.5 / KCB 0.4.9 and `agora:910` extended the encoding to assert KINP's and KMI's (27 assertions); **KINP's 0.4.0 clauses have their artefact**, 0.5.0's `activity` kind and 0.6.0's grammar do not. KMI's and KCB's counts closed on 2026-12-25, and KMI's was reopened the same day; MA-14…MA-20 are folded and not asserted |
| DR-9 | Minor | [`e2e-multi-authority.md`](e2e-multi-authority.md#findings-from-the-downstream-run) | Every live slot sits in domain **A** — the federation was tested against a recorded far side |
| DR-10 | High | [`kcs-format-stress.md`](kcs-format-stress.md#findings-from-the-downstream-run) | The downstream §5 vocabulary drifted from KCS §5 both ways: no `structure_matches`, plus a `media_map_complete` koine does not name |
| DR-11 | ~~Blocking~~ **CLOSED 2026-08-26** | [`kft-resume-checkpoint.md`](kft-resume-checkpoint.md#findings-from-the-absence-of-a-downstream-run) | The tenth scenario had no encoding and no run — `resume-checkpoint.ts` landed at `agora` `378fd3c` and ran `green`/`partial-live`; KFT's counts closed on 2026-12-25; the encoding predates 0.9.0 |
| DR-12 | ~~Blocking~~ **CLOSED 2026-08-26** | [`kcb-subscription-firehose.md`](kcb-subscription-firehose.md#findings-from-the-absence-of-a-downstream-run) | Same, for the eleventh — `subscription-firehose.ts` landed in the same commit; KCB's §4.2 count (iv) closed on 2026-12-25; the encoding predates that text |
| DR-13 | ~~Blocking~~ **CLOSED 2026-08-26** | [`kcb-cross-owner-posture.md`](kcb-cross-owner-posture.md#findings-from-the-absence-of-a-downstream-run) | Same, for the twelfth — `cross-owner-posture.ts` likewise; KCB's §4.3 count (v) closed as text on 2026-12-25 and waits on ADR-0013's **W3** |
| DR-14 | ~~Blocking~~ **CLOSED 2026-09-12** | [`kft-audio-modalities.md`](kft-audio-modalities.md#findings-from-the-absence-of-a-downstream-run) | The thirteenth scenario had no encoding and no run — `audio-modalities.ts` landed the same day at `agora` `e0f7a9a` and ran `green`/`partial-live` (1/4). It leaves AU-1…AU-6 unasserted; they are folded since KFT 0.9.0 and the count closed on 2026-12-25 |

#### DR-1 — 59% live, and the stand-ins are not randomly placed

*(The figures are the 2026-08-24 run's. The current artifact is 27 of 48, 56%: the new scenarios
brought more stand-ins than live slots, and the reading below is unchanged.)* Nineteen of thirty-two
participant slots were live over real MCP/A2A links; the other thirteen were delta-N `standin` recordings for roles nobody has adopted. Promotion of a slot from stand-in to live
is a **cast change, not a document change**, so this closes by adoption and never by an edit.

What matters more than the percentage is *which* slots. In every scenario but one, the stand-in is
the participant the scenario is about on the far side — the composer in the media passes, the
trainer in all three KFT passes (**DR-6**), the provider that mutates in the KCB §7 break-test, the
entire second domain in the federation break-test (**DR-9**). A recorded counterparty answers the
way the fixture author expected, which is the one thing an adversarial pressure test is trying not
to rely on.

#### DR-2 — the artifact records aggregates, not clause-cited assertions

The shape this section asks for is *pass/fail per assertion, each assertion carrying the spec clause
it cites*. What the committed artifact carries is per **scenario**: `green`, live/stand-in coverage,
the cast, and `transport_failures`. Per-assertion results exist in the run's own conformance report
but are not what koine can cite, and there is no `clause` field on an assertion — **KCS did not
define one** then; traceability was by step title and by the §5 predicate's own citation. *(2026-12-25: KCS §4 now defines one entry per assertion, with its
`clause`, from a table in KCS §5. The committed artifact predates that.)*

Consequence: a recorded result can tell an owner *this scenario's encoded assertions held*, and
cannot tell them *this clause was exercised and passed*. Every `## Downstream results` section in
this directory therefore names the clauses by hand, read off the encoding — which is honest but is
prose, and will drift. Closing it properly is a **KCS** question (a per-assertion `clause` field, or
a report shape that carries one), which makes it a re-open input for KCS's owner alongside the
V-8/MA-11 extension evidence — not a defect in the run.
