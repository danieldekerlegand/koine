# Rulings of 2026-12-25

> **Status:** Current · **Updated:** 2026-12-25 · **Owner:** koine

What the owner decided on seven open questions, and what each decision changed. Informative: the clause, record or table named in each row is
the authority.

| Question | Ruling | Where it went |
|---|---|---|
| Promote KINP now? | **Not yet.** The downstream encoding asserts KINP 0.4.0. It needs two more assertions first, for 0.5.0's `activity` kind and 0.6.0's identifier grammar. Then KINP is the first to be put forward | [`promotability.md`](promotability.md) |
| Accept the reference implementation's proposals? | One by one, below | |
| Adopt outside profiles? | **SKOS and PROV:** yes, as an informative file. **A2A card signatures:** yes. **Hurl or Karate for KCS:** no. Both test one HTTP endpoint at a time, and KCS checks properties across several live participants. A runner may still use either inside | [`../../registry/equivalents.tsv`](../../registry/equivalents.tsv), KCB §5 |
| Where does the §4.6 walk live? | In an existing scenario. A new file would break the downstream set-equality test | [`../../scenarios/kcb-cross-owner-posture.md`](../../scenarios/kcb-cross-owner-posture.md), Step 9 |
| May this repository hold a generated site of the specs? | **Yes**, on three conditions | [ADR-0001](../../decisions/ADR-0001-control-plane-topology.md), amendment log |
| Cite six bodies of prior art? | Already done, as the table below shows | the specs |
| Give voting and escalation a contract? | **No.** They stay non-goals. No trigger of the record has fired | [ADR-0011](../../decisions/ADR-0011-governance-deliberation-voting-dissent-non-goal.md) |

## The reference implementation's proposals

From `agora`'s `docs/reference/uncontracted-surfaces.md` §1 and `docs/reference/kft-findings-for-koine.md`, read at `f94a3d0`.

| Proposal | Ruling | Where |
|---|---|---|
| 1.1 emitted-exchange record | already folded, 2026-09-12 | KCS §9, §5.1 |
| 1.2 run-evidence document and its address | accepted in part. koine names a report's members, the bytes that are hashed, and two addresses. A report over a whole suite, with live and stand-in counts, stays the implementation's | KCS §4, 0.6.0 |
| 1.3 `media_map_complete` in, `structure_matches` out | `structure_matches` stays in the core and has a basis since KCS 0.5.0. `media_map_complete` is not adopted, and a runner may declare it as an extension | KCS §5.2, §4 |
| 1.4 how a ceiling travels, which calls share it, and what was spent | accepted, under koine's names | KCB §4.8b, §4.8c |
| 1.5 the minted-grant document | declined. Token format stays with the issuing host. What a grant has to state is in the spec: issuer, major, unit, its holder where a budget is used and, optionally, its end | KCB §5 |
| 1.6 a provenance record's identifier | already answered: every element of `provenance` has an `id` | KGP §2.2, §4.2 |
| 1.7 where a request may be computed | accepted as a boundary, and not as a list of backend tiers | KCB §4.8d |
| K-1 a `dpo` job without rows | already answered: refused at admission | KFT §4.1 |
| K-2 a run that finished and learned nothing | accepted, as two readings and no verdict | KFT §6, 0.9.1 |
| K-3 a `lora` block nobody read | already answered: the run's record names the adaptation, and a pinned one is run or refused | KFT §3.1 |
| K-4 evaluation as a reward | already answered: they are not coupled | KFT §11 question 4 |
| K-5 β has no home | accepted | KFT §3.1, 0.9.1 |
| K-6 no shape for a preference row | already answered | KFT §4.1 |

## Prior art that was asked for

| Work | Engaged in | As |
|---|---|---|
| Nanopublications, Trusty URIs | KGP §3.4 | the nearest ancestor, not adopted |
| Frictionless Data Package | KGP §3.4 | not adopted |
| C2PA | KMI §3.1, §3.2, [ADR-0010](../../decisions/ADR-0010-kmi-lineage-bridge-not-vocabulary.md) | bridged |
| Croissant | KFT §4.1.1 | adopted by reference |
| Pact | KCS §8 | not adopted |
| DIDs, Verifiable Credentials | KINP §9.1 | not adopted, and they compose |
