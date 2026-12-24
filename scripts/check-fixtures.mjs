#!/usr/bin/env node
/**
 * Fixture guard — koine's own golden fixtures, held to koine's own schemas.
 *
 * It checks this repository's examples and nothing else. A participant's payloads are validated by the
 * participant's runtime (ADR-0001), and nothing here is meant to be vendored for that.
 *
 *   1. Every `schemas/fixtures/<name>.json` validates against `schemas/<name>.schema.json`. A keyword
 *      this small evaluator does not implement is an error, never a silent pass.
 *   2. The golden pack is what KGP says it is: each claim id re-derives (§3), the four TSV files are in
 *      row order, the JSON twin holds the same records, and `pack_id` recomputes (§2.1).
 *
 * Usage: node scripts/check-fixtures.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const errors = [];
const read = (p) => readFileSync(p, 'utf8');
const sha = (b) => 'sha256-' + createHash('sha256').update(b).digest('hex');
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** RFC 8785 for the value space the fixtures use. */
const jcs = (v) =>
  Array.isArray(v) ? `[${v.map(jcs)}]`
  : isObject(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${jcs(v[k])}`)}}`
  : JSON.stringify(v);

// ---------------------------------------------------------------- 1. schema conformance

const docs = new Map(
  readdirSync('schemas').filter((f) => f.endsWith('.schema.json')).map((f) => [f, JSON.parse(read(`schemas/${f}`))]),
);
const ANNOTATIONS = new Set([
  '$schema', '$id', '$comment', '$defs', 'title', 'description', 'examples', 'default', 'deprecated', 'format',
]);
const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const hasType = (v, t) => (t === 'integer' ? Number.isInteger(v) : typeOf(v) === t);

function resolve(ref, file) {
  const [name, pointer = ''] = ref.split('#');
  const target = name ? name.split('/').pop() : file;
  let node = docs.get(target);
  for (const part of pointer.split('/').slice(1)) node = node?.[part.replace(/~1/g, '/').replace(/~0/g, '~')];
  if (node === undefined) throw new Error(`unresolvable $ref ${ref}`);
  return [node, target];
}

/** Violations of `schema` by `v`, as strings. */
function check(schema, v, file, at) {
  if (schema === true) return [];
  if (schema === false) return [`${at}: not allowed`];
  const out = [];
  const sub = (s, x, where = at) => check(s, x, file, where);
  for (const [k, a] of Object.entries(schema)) {
    if (ANNOTATIONS.has(k) || k === 'then' || k === 'else') continue;
    if (k === '$ref') out.push(...((r) => check(r[0], v, r[1], at))(resolve(a, file)));
    else if (k === 'type') { if (![a].flat().some((t) => hasType(v, t))) out.push(`${at}: is ${typeOf(v)}, wants ${a}`); }
    else if (k === 'enum') { if (!a.some((x) => jcs(x) === jcs(v))) out.push(`${at}: ${jcs(v)} not in enum`); }
    else if (k === 'const') { if (jcs(a) !== jcs(v)) out.push(`${at}: wants ${jcs(a)}`); }
    else if (k === 'allOf') a.forEach((s) => out.push(...sub(s, v)));
    else if (k === 'anyOf') { if (!a.some((s) => !sub(s, v).length)) out.push(`${at}: matches no anyOf branch`); }
    else if (k === 'oneOf') { if (a.filter((s) => !sub(s, v).length).length !== 1) out.push(`${at}: not exactly one oneOf branch`); }
    else if (k === 'not') { if (!sub(a, v).length) out.push(`${at}: matches a forbidden schema`); }
    else if (k === 'if') out.push(...sub((sub(a, v).length ? schema.else : schema.then) ?? true, v));
    else if (k === 'pattern') { if (typeof v === 'string' && !new RegExp(a, 'u').test(v)) out.push(`${at}: ${v} !~ ${a}`); }
    else if (k === 'minLength') { if (typeof v === 'string' && [...v].length < a) out.push(`${at}: too short`); }
    else if (k === 'minimum') { if (typeof v === 'number' && v < a) out.push(`${at}: below ${a}`); }
    else if (k === 'exclusiveMinimum') { if (typeof v === 'number' && v <= a) out.push(`${at}: not above ${a}`); }
    else if (k === 'maximum') { if (typeof v === 'number' && v > a) out.push(`${at}: above ${a}`); }
    else if (k === 'minItems') { if (Array.isArray(v) && v.length < a) out.push(`${at}: too few items`); }
    else if (k === 'uniqueItems') { if (a && Array.isArray(v) && new Set(v.map(jcs)).size < v.length) out.push(`${at}: repeats an item`); }
    else if (k === 'items') { if (Array.isArray(v)) v.forEach((x, i) => out.push(...sub(a, x, `${at}[${i}]`))); }
    else if (k === 'required') { if (isObject(v)) a.forEach((n) => { if (!(n in v)) out.push(`${at}: lacks ${n}`); }); }
    else if (k === 'minProperties') { if (isObject(v) && Object.keys(v).length < a) out.push(`${at}: too few members`); }
    else if (k === 'propertyNames') { if (isObject(v)) Object.keys(v).forEach((n) => out.push(...sub(a, n, `${at}.${n}`))); }
    else if (k === 'properties') { if (isObject(v)) for (const n in a) if (n in v) out.push(...sub(a[n], v[n], `${at}.${n}`)); }
    else if (k === 'patternProperties') {
      if (isObject(v)) for (const p in a) for (const n in v) if (new RegExp(p, 'u').test(n)) out.push(...sub(a[p], v[n], `${at}.${n}`));
    } else if (k === 'additionalProperties') {
      const named = (n) => n in (schema.properties ?? {}) || Object.keys(schema.patternProperties ?? {}).some((p) => new RegExp(p, 'u').test(n));
      if (isObject(v)) for (const n in v) if (!named(n)) out.push(...sub(a, v[n], `${at}.${n}`));
    } else throw new Error(`${file}: this guard does not implement "${k}"`);
  }
  return out;
}

const fixtures = readdirSync('schemas/fixtures').filter((f) => f.endsWith('.json'));
for (const f of fixtures) {
  const file = f.replace(/\.json$/, '.schema.json');
  try {
    errors.push(...check(docs.get(file), JSON.parse(read(`schemas/fixtures/${f}`)), file, f));
  } catch (e) {
    errors.push(`${f}: ${e.message}`);
  }
}

// ---------------------------------------------------------------- 2. the golden pack

const DIR = 'schemas/fixtures/grounding-pack';
const pack = JSON.parse(read(`${DIR}.json`));
const same = (what, got, want) => { if (got !== want) errors.push(`golden pack, ${what}: ${got} != ${want}`); };
const cell = (s) => s.replace(/\\(.)/g, (_, c) => ({ t: '\t', n: '\n', r: '\r', '\\': '\\' })[c]);
const rows = (text) => text.replace(/\n$/, '').split('\n');

const argTypes = new Map();
for (const f of ['relations.tsv', ...readdirSync('registry/relations').map((x) => `relations/${x}`)]) {
  const [head, ...body] = rows(read(`registry/${f}`)).filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t'));
  for (const r of body) argTypes.set(r[0], r[head.indexOf('arg_types')].split('|'));
}
const argument = (v, type) =>
  type === 'string' ? `"${v.normalize('NFC').replace(/[\\"]/g, '\\$&')}"` : String(v);

for (const list of ['assertions', 'links']) {
  for (const r of pack[list]) {
    const types = argTypes.get(r.relation);
    if (!types) { errors.push(`golden pack: ${r.relation} is in no registry file`); continue; }
    const [a, b] = [argument(r.subject, types[0]), argument(r.object, types[1])];
    same(`claim id of ${r.relation}`, r.id.split(':claim:')[1], sha(`${r.world}|${r.relation}(${a},${b})`));
  }
}

const files = ['entities', 'assertions', 'links', 'provenance'];
const bytes = [`kgp-pack/1\n${jcs({ basis: pack.basis, dialect: pack.dialect, kind: pack.kind, worlds: pack.worlds })}\n`];
for (const f of files) {
  const text = read(`${DIR}/${f}.tsv`);
  bytes.push(`${f}.tsv\n`, text);
  const [head, ...body] = rows(text);
  same(`${f}.tsv row order`, body.join('\n'), [...body].sort((x, y) => Buffer.compare(Buffer.from(x), Buffer.from(y))).join('\n'));
  const names = head.split('\t');
  const key = names[0];
  same(`${f} in both encodings`, body.map((l) => cell(l.split('\t')[0])).sort().join(), pack[f].map((r) => r[key]).sort().join());
}
same('pack_id', sha(bytes.join('')), pack.pack_id);
const { entities, assertions, links, provenance, ...envelope } = pack;
same('manifest.json', read(`${DIR}/manifest.json`), `${jcs(envelope)}\n`);

if (errors.length) {
  console.error(`fixtures: ${errors.length} problem(s)`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`fixtures: OK — ${fixtures.length} fixtures satisfy their schemas, and the golden pack re-derives (${pack.pack_id.slice(0, 15)}…)`);
