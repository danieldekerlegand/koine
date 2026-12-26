#!/usr/bin/env node
/**
 * Generates the static site from this repository's own Markdown, TSV and JSON.
 * It states no rule of its own: every page is a rendering of a file here, and
 * `src/figures.json` holds the labels of the figures, each of which names the clause it
 * comes from, and one-line descriptions of the scenarios and documents. The build fails when a label
 * names a clause, or a figure a member, that does not exist.
 *
 *   cd site && npm ci && npm run build && npm run check
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, posix, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import { highlight } from './highlight.mjs';

const SITE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SITE, '..');
const OUT = join(SITE, 'dist');
const REPO = 'https://github.com/danieldekerlegand/koine';
const AGORA = 'https://github.com/danieldekerlegand/agora';
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fail = (m) => { throw new Error(`site: ${m}`); };

const SPECS = [
  { code: 'KINP', file: 'specs/identity.md', short: 'Identity' },
  { code: 'KGP', file: 'specs/grounding-pack.md', short: 'Knowledge' },
  { code: 'KMI', file: 'specs/media-interchange.md', short: 'Media' },
  { code: 'KCB', file: 'specs/capability-bus.md', short: 'Capability' },
  { code: 'KCS', file: 'specs/conformance-scenario.md', short: 'Conformance' },
  { code: 'KFT', file: 'specs/fine-tuning.md', short: 'Fine-tuning' },
];
const byCode = Object.fromEntries(SPECS.map((s) => [s.code, s]));
const HISTORY = /^(Pressure test|Changelog)/;

/** The same slug the doc-integrity guard and GitHub use. */
const slugify = (h) => h.replace(/`|\*|_/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').toLowerCase()
  .replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');

// ------------------------------------------------------------------ pages

/** source path -> site url (directory-style, no leading slash) */
const urls = new Map();
for (const s of SPECS) { s.url = `${s.code.toLowerCase()}/`; urls.set(s.file, s.url); }
const mdIn = (dir) => readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.md') && f !== 'README.md').sort().map((f) => `${dir}/${f}`);
const scenarioFiles = mdIn('scenarios');
const adrFiles = mdIn('decisions');
const docFiles = ['docs/explanation', 'docs/guides', 'docs/reference'].flatMap(mdIn);
for (const f of scenarioFiles) urls.set(f, `scenarios/${basename(f, '.md')}/`);
for (const f of adrFiles) urls.set(f, `decisions/${basename(f, '.md').toLowerCase()}/`);
for (const f of docFiles) urls.set(f, `docs/${basename(f, '.md')}/`);
const schemaFiles = readdirSync(join(ROOT, 'schemas')).filter((f) => f.endsWith('.schema.json')).sort().map((f) => `schemas/${f}`);
for (const f of schemaFiles) urls.set(f, `schemas/${basename(f, '.schema.json')}/`);
for (const [src, url] of [
  ['ECOSYSTEM.md', 'docs/ecosystem/'], ['ROADMAP.md', 'docs/roadmap/'], ['specs/README.md', 'docs/about-the-specs/'],
  ['scenarios', 'scenarios/'], ['scenarios/README.md', 'docs/about-the-scenarios/'], ['decisions', 'decisions/'], ['decisions/README.md', 'decisions/'],
  ['docs', 'docs/'], ['docs/README.md', 'docs/'], ['schemas', 'schemas/'], ['schemas/README.md', 'docs/about-the-schemas/'],
  ['registry', 'registry/'], ['registry/README.md', 'docs/about-the-registry/'], ['policy', 'registry/'], ['policy/README.md', 'docs/about-the-policy/'],
  ['policy/license-classes.json', 'registry/'], ['policy/trust-tiers.json', 'registry/'], ['specs', ''], ['README.md', ''], ['', ''],
]) urls.set(src, url);
for (const f of ['relations.tsv', 'relations/cinematography.tsv', 'relations/media.tsv', 'relations/social.tsv', 'relations/eval.tsv',
  'entity-types.tsv', 'media-types.tsv', 'equivalents.tsv', 'enums/modality.tsv']) urls.set(`registry/${f}`, 'registry/');

const adrUrl = Object.fromEntries(adrFiles.map((f) => [basename(f).slice(0, 8), urls.get(f)]));

// ------------------------------------------------------------------ spec index: which sections and clauses exist

/** code -> Map(section number -> { id, title, text, line, history }) */
const sections = {};
for (const s of SPECS) {
  const src = read(s.file);
  s.src = src;
  const lines = src.split('\n');
  const map = new Map();
  let fence = false; let cur = null; let history = false;
  lines.forEach((l, i) => {
    if (/^\s*```/.test(l)) fence = !fence;
    const m = !fence && l.match(/^(#{2,4})\s+(.+?)\s*$/);
    if (m) {
      if (m[1].length === 2) history = HISTORY.test(m[2]);
      const n = m[2].match(/^(\d+(?:\.\d+)*)\.?\s+(.*)$/);
      cur = { id: slugify(m[2]), num: n?.[1], title: (n ? n[2] : m[2]), line: i + 1, body: [], history, level: m[1].length, clauses: new Set() };
      if (n && !history) map.set(n[1], cur);
    } else if (cur) {
      cur.body.push(l);
      // a clause opens a paragraph or a list item; a wrapped line that starts with "(b)" is a citation
      const c = !fence && (/^\s*[-*]\s/.test(l) || !cur.body.at(-2)?.trim()) && l.match(/^\s*(?:[-*]\s+)?(?:\*\*)?(?:\(([a-z])\)|([a-z])\. )/);
      if (c) cur.clauses.add(c[1] ?? c[2]);
    }
  });
  sections[s.code] = map;
  const head = (k) => src.match(new RegExp(`^\\*\\*${k}:\\*\\*\\s*(.+)$`, 'm'))?.[1] ?? '';
  s.version = head('Spec version'); s.status = head('Status').split(/[ .(]/)[0].toLowerCase(); s.updated = head('Last updated').slice(0, 10);
  s.title = src.match(/^# (.+)$/m)[1].replace(/\s*\([A-Z]+\)\s*$/, '').replace(/^Koine\s+/, '');
}
/** the row a spec has in the root README: what it answers, in plain terms */
for (const s of SPECS) {
  const row = read('README.md').split('\n').find((l) => l.startsWith('|') && l.includes(`(${s.file})`)) ?? fail(`${s.file} has no README row`);
  s.plain = row.split('|')[2].trim().replace(/\*\*/g, '').split(' — ')[0];
}

// ------------------------------------------------------------------ markdown

const md = new MarkdownIt({ html: false, linkify: false, typographer: true, quotes: '“”‘’' });
md.core.ruler.disable('replacements');
const curl = (s) => s.replace(/(\w)'(\w|(?=\s|$))/g, '$1’$2');
const Token = md.parse('x', {})[0].constructor;
const cited = new Map(); // `${code}#${num}` -> Map(url#id -> label)

const FILES = Object.fromEntries(SPECS.map((s) => [basename(s.file), s.code]));
/** The spec named directly before a §: `KGP`, `KGP's`, `KCB 0.5.0` or `identity.md`. */
const named = (before) => { const m = before.match(/\b(?:(KINP|KGP|KMI|KCB|KCS|KFT)(?:\s+\d+\.\d+\.\d+)?|([a-z-]+\.md))(?:['’]s)?\s*$/); return m && (m[1] ?? FILES[m[2]] ?? 'none'); };
const NOT_OURS = /(?:RFC \d+[^.;:§]{0,24}|\.md|Unicode|UAX ?#?\d+|PROV(?:-O)?|C2PA|OMC|OTIO|A2A|MCP|JCS|SKOS|Croissant|OpenLineage|OpenTelemetry|ECOSYSTEM\.md|README\.md|§[\d.]+ of|scenario)[\s,’'s*`)]*$/;

/** Turns `KGP §7.1`, `§4.2c` and `ADR-0014` in running text into links. */
function crossref(text, env, state = { prior: '', last: null }) {
  const re = /(?:(KINP|KGP|KMI|KCB|KCS|KFT)(\s*))?§(\d+(?:\.\d+)*)([a-z](?![a-z]))?|ADR-(\d{4})/g;
  const out = []; let at = 0; let m; const p0 = state.prior.length; const full = state.prior + text; let { last } = state;
  while ((m = re.exec(text))) {
    const before = full.slice(0, p0 + m.index);
    if (m[5]) {
      const url = adrUrl[`ADR-${m[5]}`];
      last = { code: null, end: p0 + re.lastIndex };
      if (url && url !== env.url) { out.push(text.slice(at, m.index), { href: url, text: m[0], cls: 'ref' }); at = re.lastIndex; }
      continue;
    }
    let code = m[1];
    if (!code) {
      const gap = last ? full.slice(last.end, p0 + m.index) : null; const by = named(before);
      if (by) code = by === 'none' ? null : by;
      else if (gap !== null && /^\s*(?:\/|–|-|→)\s*$/.test(gap)) code = last.code;
      else if (gap !== null && last.foreign && /^\s*(?:,|and|or|&|, and)\s*$/.test(gap)) code = null;
      else if (/ADR-\d{4}\*{0,2}\s*$/.test(before) || NOT_OURS.test(before)) code = null;
      else code = env.code ?? null;
    }
    last = { code, end: p0 + re.lastIndex, foreign: !!m[1] || code !== env.code };
    const sec = code && sections[code].get(m[3]);
    if (!sec) continue;
    // a bare § with a letter its section does not have means another spec, so it gets no link
    const letter = m[4] ?? text.slice(re.lastIndex).match(/^\(([a-z])\)/)?.[1]; if (letter && !m[1] && !sec.clauses.has(letter) && named(before) !== code) { last = { code: null, end: p0 + re.lastIndex, foreign: true }; continue; }
    const clause = letter && sec.clauses.has(letter) ? letter : null;
    const url = byCode[code].url;
    out.push(text.slice(at, m.index), {
      href: `${url}#${clause ? `${sec.id}-${clause}` : sec.id}`, text: m[0], cls: code === env.code ? 'ref' : `ref x-${code.toLowerCase()}`, ref: `${code} §${m[3]}`,
    });
    at = re.lastIndex;
    if (!env.quiet && env.here && !(code === env.code && env.here.num === m[3])) {
      const key = `${code} §${m[3]}`;
      if (!cited.has(key)) cited.set(key, new Map());
      cited.get(key).set(`${env.url}#${env.here.id}`, env.here.label);
    }
  }
  out.push(text.slice(at)); state.last = last;
  return out;
}

/** Marks names in plain text descriptions (registry, schemas) as code. */
const codeify = (s) => s.split(/(`[^`]*`)/).map((x) => (x[0] === '`' ? x : x.replace(/(?<![\w/.:-])(?:[a-z][a-z0-9-]*(?::[A-Za-z0-9.…_-]+)+|[a-z]\w*_\w+(?:\.\w+)*(?:\[\])?|(?!e\.g|i\.e)[a-z]\w+(?:\.[A-Za-z_]\w+)+(?:\[\])?)(?![\w:/])/g, '`$&`'))).join('');
const KW = /\b(MUST NOT|SHALL NOT|SHOULD NOT|MUST|SHALL|SHOULD|MAY|REQUIRED|OPTIONAL|RECOMMENDED)\b/g;
const keyword = (s) => esc(s).replace(KW, (k) => `<b class="kw${/MUST|SHALL|REQ/.test(k) ? ' kw-must' : ''}">${k}</b>`);

function rel(from, to) {
  const depth = from.split('/').filter(Boolean).length;
  return ('../'.repeat(depth) || './') + to;
}
/** A Markdown link target, from the file it is written in, as a site or GitHub address. */
function resolveHref(href, env) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
  const [p, hash] = href.split('#');
  const tail = hash ? `#${hash}` : '';
  if (!p) return historyAnchor(env, hash) ?? tail;
  const target = posix.normalize(posix.join(posix.dirname(env.file), p)).replace(/\/$/, '').replace(/^\.$/, '');
  const url = urls.get(target);
  if (url === undefined) return `${REPO}/blob/main/${target}${tail}`;
  const spec = SPECS.find((s) => s.file === target);
  if (spec && hash) { const h = specAnchor(spec, hash); return rel(env.url, h); }
  return rel(env.url, url) + (url && !['registry/', 'decisions/', 'docs/', 'schemas/', 'scenarios/'].includes(url) ? tail : '');
}
function specAnchor(spec, hash) {
  return `${spec.url}${spec.historyIds?.has(hash) ? 'history/' : ''}#${hash}`;
}
function historyAnchor(env, hash) {
  if (!env.spec) return null;
  return rel(env.url, specAnchor(env.spec, hash));
}

// Which ids live on a spec's history page is needed before any page is rendered.
for (const s of SPECS) {
  s.historyIds = new Set(); let fence = false; let hist = false;
  for (const l of s.src.split('\n')) {
    if (/^\s*```/.test(l)) fence = !fence;
    const m = !fence && l.match(/^(#{2,6})\s+(.+?)\s*$/);
    if (!m) continue;
    if (m[1].length === 2) hist = HISTORY.test(m[2]);
    if (hist) s.historyIds.add(slugify(m[2]));
  }
}

const codeInline = md.renderer.rules.code_inline;
md.renderer.rules.code_inline = (tk, i, o, e, s) => { const h = codeInline(tk, i, o, e, s); return tk[i].content.length === 1 ? h.replace('<code', '<code class="ch"') : h; };
md.renderer.rules.fence = (tokens, i) => {
  const lang = tokens[i].info.trim().split(/\s+/)[0];
  const code = highlight(tokens[i].content.replace(/\n$/, ''), lang); const few = !lang && code.split('\n').length < 7 && !/[│┌└─]/.test(code);
  return `<div class="code${few ? ' few' : ''}"><pre tabindex="0"><code>${few ? code.split('\n').map((l) => `<span>${l || ' '}</span>`).join('\n') : code}</code></pre></div>`;
};
md.renderer.rules.table_open = (tk, i, o, env) => `<div class="table" tabindex="0" role="region" aria-label="Table ${env.tableNo = (env.tableNo ?? 0) + 1}"><table class="stack" role="table">`;
// A link whose whole text is the path of a spec reads as the spec's name.
md.core.ruler.push('paths', (st) => st.tokens.forEach((k) => k.children?.forEach((c, i, all) => {
  if (c.type !== 'code_inline' || all[i - 1]?.type !== 'link_open' || all[i + 1]?.type !== 'link_close') return;
  const s = SPECS.find((x) => c.content.replace(/^(\.\.?\/)+/, '') === x.file); if (s) { c.type = 'text'; c.tag = ''; c.content = s.title; }
})));
md.core.ruler.push('labels', (st) => { let heads = [], i = 0, inHead = false;
  st.tokens.forEach((k, n) => { if (k.type === 'thead_open') { heads = []; inHead = true; } else if (k.type === 'thead_close') inHead = false; else if (k.type === 'tr_open') { i = 0; k.attrSet('role', 'row'); }
    else if (k.type === 'th_open') { heads.push(st.tokens[n + 1].children.map((c) => c.content).join('')); k.attrSet('role', 'columnheader'); if (!heads.at(-1)) st.tokens[n + 1].children = [raw('<span class="vh">Item</span>')]; }
    else if (k.type === 'td_open') { k.attrSet('role', 'cell'); if (heads[i]) k.attrSet('data-label', heads[i]); i++; } }); });
md.renderer.rules.table_close = () => '</table></div>';

/** Rewrites tokens (heading ids, links, cross-references, keywords) and renders them. */
function render(tokens, env) {
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'heading_open') {
      const text = tokens[i + 1].content;
      const id = env.ids ? unique(env.ids, slugify(text)) : slugify(text);
      t.attrSet('id', id);
      const n = text.match(/^(\d+(?:\.\d+)*)\.?\s+/);
      const label = plain(text);
      env.here = { id, num: n?.[1], label: untag(env.name ? `${env.name}: ${label}` : label).replace(/\s*\((?:rationale|NORMATIVE|INFORMATIVE|informative)[^)]*\)\s*$/, '') };
      if (env.toc && t.tag !== 'h1') { const step = label.match(/^(?:Step|Job|Leg) (\w+)\s*[—:-]\s*(.+)/); env.toc.push({ id, level: Number(t.tag[1]), num: n?.[1] ?? step?.[1], title: step ? step[2].replace(/^\w/, (c) => c.toUpperCase()) : label.replace(/^(\d+(?:\.\d+)*)\.?\s+/, '') }); }
      if (n) env.sec = `${id}`;
      tokens[i + 1].isHeading = n?.[0];
    }
    if (t.type === 'inline') {
      // a lettered clause gets an address of its own: §4.2c
      const clause = t.content.match(/^(?:\*\*)?(?:\(([a-z])\)|([a-z])\. )/);
      if (clause && env.sec && tokens[i - 1]?.type === 'paragraph_open') {
        const host = tokens[i - 2]?.type === 'list_item_open' && !tokens[i - 1].hidden ? tokens[i - 2] : tokens[i - 2]?.type === 'list_item_open' ? tokens[i - 2] : tokens[i - 1];
        const id = `${env.sec}-${clause[1] ?? clause[2]}`;
        if (!env.ids?.has(id)) { env.ids?.add(id); host.attrSet('id', id); }
      }
      t.children = inline(t.children, env, t.isHeading !== undefined || tokens[i - 1]?.type === 'heading_open');
      if (t.isHeading) {
        const first = t.children.find((c) => c.type === 'text' || c.type === 'raw');
        if (first?.content.startsWith(t.isHeading.trimEnd())) {
          first.content = first.content.slice(t.isHeading.length);
          t.children.unshift(raw(`<span class="n">${t.isHeading.trim().replace(/\.$/, '')}</span> `));
        }
      }
    }
  }
  return md.renderer.render(tokens, md.options, env).split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<[^>]*>)/).map((x, k) => (k % 2 ? x : x.replace(/(^|[\w)\]])'(?=s\b)/g, '$1’'))).join('').replace(/\s*\((NORMATIVE|INFORMATIVE)\b((?:(?!<\/?h\d)[\s\S])*?)\)(?=<\/h\d>)/g, (_, w, more) => ` <span class="nb">${w.toLowerCase()}</span>${more.trim() ? `<small class="nx">${more.replace(/^[\s,—–-]+/, '')}</small>` : ''}`).replace(/\s*\((NORMATIVE|INFORMATIVE)\)([.:]?)<\/strong>/g, (_, w, p) => `${p}</strong> <span class="nb">${w.toLowerCase()}</span>`);
}
const untag = (s) => s.replace(/\s*\((?:NORMATIVE|INFORMATIVE)\b[^)]*\)/, '').replace(/\s*\(\d+\.\d+\.\d+[^)]*\)$/, '');
const raw = (html) => { const t = new Token('html_inline', '', 0); t.content = html; return t; };
const unique = (set, id) => { let x = id; let n = 1; while (set.has(x)) x = `${id}-${n++}`; set.add(x); return x; };
const plain = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');

function inline(children, env, heading) {
  const out = []; let inLink = 0; const state = { prior: '', last: null };
  for (let k = 0; k < children.length; k++) {
    if (k) { const b = children[k - 1]; state.prior += /break/.test(b.type) ? ' ' : /^(?:text|code_inline)$/.test(b.type) ? b.content : ''; }
    const c = children[k];
    if (c.type === 'link_open') {
      inLink++;
      const href = resolveHref(c.attrGet('href'), env); c.attrSet('href', href);
      if (/^https?:/.test(href)) c.attrSet('class', 'out');
      // a link to a file by its name reads better as the page it is
      const label = children[k + 1];
      if (label?.type === 'code_inline' && /\.(md|json|tsv)$/.test(label.content) && children[k + 2]?.type === 'link_close') label.fileLink = true;
    }
    if (c.type === 'link_close') inLink--;
    if (c.type !== 'text' || inLink || heading) { out.push(c); continue; }
    for (const part of crossref(c.content, env, state)) {
      if (typeof part === 'string') { if (part) out.push(raw(keyword(part))); } else {
        out.push(raw(`<a class="${part.cls}" href="${esc(rel(env.url, part.href))}"${part.ref ? ` data-ref="${part.ref}"` : ''}>${esc(part.text)}</a>`));
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ page shell

const search = [];
const pages = new Map();
const NAV = [['kinp/', 'Specs'], ['scenarios/', 'Scenarios'], ['registry/', 'Registry'], ['schemas/', 'Schemas'], ['status/', 'Status'], ['docs/', 'Docs']];

function shell({ url, title, body, cls = '', section = '', description = '' }) {
  const r = (p) => rel(url, p);
  const nav = NAV.map(([p, label]) => `<a href="${r(p)}"${section === label ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  pages.set(url, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}${url ? ' · Koine' : ''}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${r('assets/icon.svg')}" type="image/svg+xml">
<link rel="preload" href="${r('assets/commissioner-latin-full-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r('assets/site.css')}">
<script>document.documentElement.classList.add('js');try{var t=localStorage.getItem('koine-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body class="${cls}" data-root="${r('')}">
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="mark" href="${r('')}" aria-label="Koine, home"><span lang="el" aria-hidden="true">κοινή</span><b>Koine</b></a>
  <nav aria-label="Site">${nav}</nav>
  <button class="find" type="button" aria-label="Search the specs" data-find><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 4 4"/></svg><span>Search the specs</span><kbd>/</kbd></button>
  <button class="theme" type="button" data-theme-toggle aria-label="Switch between light and dark"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path class="half" d="M10 3.5a6.5 6.5 0 0 1 0 13z"/></svg></button>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p>Generated from <a class="out" href="${REPO}">the repository</a>, which is what counts. Apache-2.0.</p>
  <p>Koine specifies. <a class="out" href="${AGORA}">Agora</a> is the runtime that implements it, and its Studio can explore live participants.</p>
</footer>
<dialog class="search" aria-label="Search">
  <form method="dialog"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 4 4"/></svg><input type="search" placeholder="A word, or a section: kcb 4.8" aria-label="Search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="hits"><button aria-label="Close search"><span class="esc">Esc</span><span class="x" aria-hidden="true">Close</span></button></form>
  <div id="hits" role="listbox" aria-label="Results"></div>
</dialog>
<script src="${r('assets/site.js')}" defer></script>
</body>
</html>
`);
}

const pill = (status) => `<span class="pill ${esc(status)}">${esc(status)}</span>`;
const specLink = (from, s, extra = '') => `<a class="tag t-${s.code.toLowerCase()}" href="${rel(from, s.url)}${extra}">${s.code}</a>`;
const sourceLink = (file, line) => `${REPO}/blob/main/${file}${line ? `#L${line}` : ''}`;
const tocHtml = (toc, max = 3) => `<ol>${toc.filter((t) => t.level <= max).map((t) => `<li class="l${t.level}"><a href="#${t.id}">${t.num ? `<span class="n">${t.num}</span>` : ''}${esc(t.title.replace(/\s*\((?:NORMATIVE|INFORMATIVE|informative|rationale|delta|0\.|since|\d+\.\d)[^)]*\)\s*$/i, ''))}</a></li>`).join('')}</ol>`;

/** The version entries of a changelog, newest first. */
function releases(src) {
  const at = src.indexOf('\n## Changelog');
  const out = [];
  for (const m of src.slice(at).matchAll(/^- \*\*(\d+\.\d+\.\d+)[^*]*\*\*\s*\((\d{4}-\d{2}-\d{2})/gm)) { const r = out.find((x) => x.v === m[1]); if (!r) out.push({ v: m[1], date: m[2] }); else if (m[2] < r.date) r.date = m[2]; }
  return out;
}

// ------------------------------------------------------------------ spec pages

function tables(file, heading) {
  const text = read(file); const at = text.indexOf(`\n${heading}\n`);
  if (at < 0) fail(`${file} has no "${heading}"`);
  const out = []; let cur = null;
  for (const l of text.slice(at + heading.length + 2).split('\n')) {
    if (/^#{1,2} /.test(l)) break;
    if (l.startsWith('|')) (cur ??= (out.push([]), out.at(-1))).push(l.replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|')));
    else cur = null;
  }
  return out.map((t) => t.slice(2));
}
const today = Object.fromEntries(tables('docs/reference/promotability.md', '## Today')[0].map(([c, hand, left, who]) => [c, { hand, left, who }]));
const spans = tables('docs/reference/promotability.md', '## Today')[1];
const mdInline = (text, env) => { const [t] = md.parseInline(text, {}); return md.renderer.renderInline(inline(t.children, { quiet: true, ...env }, false), md.options, {}); };

const deferred = []; // pages that show backlinks wait until every page has been rendered

for (const s of SPECS) {
  const tokens = md.parse(s.src, {});
  const cut = tokens.findIndex((t) => t.type === 'heading_open' && t.tag === 'h2');
  const pre = tokens.slice(0, cut);
  // the preamble: metadata, the abstract (its last blockquote before §1 that defines the spec), and dated notes
  const blocks = []; let depth = 0; let start = 0;
  pre.forEach((t, i) => { if (t.nesting === 1 && depth++ === 0) start = i; if (t.nesting === -1 && --depth === 0) blocks.push(pre.slice(start, i + 1)); else if (t.nesting === 0 && depth === 0) blocks.push([t]); });
  const textOf = (b) => b.filter((t) => t.type === 'inline').map((t) => t.content).join('\n');
  const notes = []; const intro = []; let abstract = null; const facts = [];
  for (const b of blocks) {
    const txt = textOf(b);
    if (b[0].type === 'heading_open' || b[0].type === 'hr') continue;
    if (/^\*\*(Spec version|Status|Last updated|Applies to|Depends on):\*\*/.test(txt)) {
      for (const f of txt.split(/\n(?=\*\*[A-Z][\w ]+:\*\*)/)) { const m = f.match(/^\*\*([\w ]+):\*\*\s*([\s\S]+)$/); if (m) facts.push([m[1], m[2].replace(/\n/g, ' ')]); }
    } else if (b[0].type === 'blockquote_open' && !/^\*\*(Status|How to read|0\.)/.test(txt)) abstract ??= b;
    else if (b[0].type !== 'blockquote_open' || /^\*\*How to read/.test(txt)) intro.push(b);
    else notes.push(b);
  }
  if (!abstract) fail(`${s.file} has no abstract`);
  const rest = tokens.slice(cut); const body = []; const hist = []; let inHist = false;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i].type === 'heading_open' && rest[i].tag === 'h2') inHist = HISTORY.test(rest[i + 1].content);
    if (rest[i].type === 'hr' && rest[i].level === 0) continue;
    (inHist ? hist : body).push(rest[i]);
  }
  const toc = []; const env = { file: s.file, url: s.url, code: s.code, spec: s, toc, ids: new Set(), name: s.code };
  const absHtml = render(abstract, { ...env, toc: null, quiet: true });
  const introHtml = intro.map((b) => render(b, { ...env, toc: null, quiet: true })).join(''); const FACTS = ['Applies to', 'Depends on', 'Adopts'];
  const html = render(body, env);
  const must = (html.match(/kw-must/g) ?? []).length;
  s.must = must; s.releases = releases(s.src); s.toc = toc;
  const histUrl = `${s.url}history/`;
  const htoc = []; const henv = { ...env, url: histUrl, toc: htoc, ids: new Set(), quiet: true };
  const notesHtml = notes.length ? `<h2 id="status-notes">Status notes</h2>${notes.map((b) => render(b, { ...henv, toc: null })).join('')}` : '';
  if (notes.length) htoc.push({ id: 'status-notes', level: 2, title: 'Status notes' });
  const histHtml = notesHtml + render(hist, henv);

  const fact = (k) => facts.find((f) => f[0] === k)?.[1];
  const sw = (from, suffix = '') => `<nav class="sw" aria-label="The six specs">${SPECS.map((x) => `<a class="t-${x.code.toLowerCase()}" href="${rel(from, x.url)}"${x === s ? ' aria-current="page"' : ''}><b>${x.code}</b> ${x.short}</a>`).join('')}</nav>`;
  deferred.push(() => {
    const lines = Object.fromEntries([...sections[s.code].values()].map((x) => [x.id, x.line]));
    const backlinks = {};
    for (const [num, x] of sections[s.code]) { const c = cited.get(`${s.code} §${num}`); if (c) backlinks[x.id] = [...c].map(([u, label]) => [u, label]); }
    const rail = `<aside class="rail" aria-label="About this section"><h2 data-rail-title></h2><p class="ver">Version ${esc(s.version)}, ${esc(s.status)}</p><div data-rail></div></aside><script type="application/json" id="rail-data">${JSON.stringify({ file: sourceLink(s.file), lines, backlinks }).replace(/</g, '\\u003c')}</script>`;
    shell({
      url: s.url, title: `${s.code} ${s.version}, ${s.title}`, section: 'Specs', cls: `doc spec s-${s.code.toLowerCase()}`, description: s.plain,
      body: `<div class="cols"><div class="side">${sw(s.url)}<details class="toc" open><summary>On this page</summary>${tocHtml(toc)}</details></div>
<button type="button" class="here" data-here hidden><b>${s.code}</b> <span></span><small>${esc(s.version)} ${esc(s.status)}</small><i>Contents</i></button>
<article>
<header class="head"><p class="eyebrow">${s.code}</p><h1>${esc(s.title)}</h1>
<dl class="facts"><div><dt>Version</dt><dd>${esc(s.version)}</dd></div><div><dt>Status</dt><dd>${pill(s.status)}</dd></div><div><dt>Updated</dt><dd><time>${esc(s.updated)}</time></dd></div></dl>
<div class="abstract">${absHtml}</div>
<details class="more"><summary>${FACTS.filter(fact).map((k, i) => (i ? k.toLowerCase() : k)).join(', ')}${intro.length ? ', background' : ''}</summary><dl>${facts.filter(([k]) => !['Spec version', 'Status', 'Last updated'].includes(k)).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${mdInline(v, { ...env, toc: null })}</dd>`).join('')}</dl>${introHtml}</details>
<div class="tools"><button type="button" data-must aria-pressed="false">Highlight MUST and SHOULD</button><a href="${rel(s.url, histUrl)}">History and pressure tests</a><a class="out" href="${sourceLink(s.file)}">Source</a></div>
</header>
<div class="prose">${html}</div>
</article>${rail}</div>`,
    });
    shell({
      url: histUrl, title: `${s.code} history`, section: 'Specs', cls: `doc spec s-${s.code.toLowerCase()}`, description: `How ${s.code} got to ${s.version}.`,
      body: `<div class="cols"><div class="side">${sw(histUrl)}<details class="toc" open><summary>On this page</summary>${tocHtml(htoc)}</details></div>
<article><header class="head"><p class="eyebrow"><a href="${rel(histUrl, s.url)}">${s.code} ${s.version}</a></p><h1>History and pressure tests</h1>
<p class="lede">What each release changed, what was tried against it, and what broke. The status notes repeat what the spec says in full. None of this binds an implementer: the <a href="${rel(histUrl, s.url)}">spec</a> does.</p></header>
<div class="prose">${histHtml}</div></article></div>`,
    });
  });
  // search: each section of the body
  for (const [num, x] of sections[s.code]) search.push({ k: s.code, n: num, t: untag(plain(x.title)), u: `${s.url}#${x.id}`, x: plain(x.body.filter((l, i, all) => !/^\s*\|[\s|:-]+$/.test(all[i + 1] ?? '') && !/^\s*```|^[\s|:-]*$/.test(l)).map((l) => l.replace(/^\s*\||\|\s*$/g, '').replace(/\s+\|\s+/g, ', ')).map((l) => l.replace(/^\s*(?:[-*>]|\d+\.)\s+/, '')).join(' ')).replace(/\s+/g, ' ').replace(/-{3,}/g, ' ') });
}

// ------------------------------------------------------------------ plain documents

function docPage({ file, url, section, crumb, crumbUrl, extra = '', title: forced }) {
  const src = read(file);
  const tokens = md.parse(src.replace(/<!-- roadmap:start -->[\s\S]*?<!-- roadmap:end -->/, ''), {});
  const title = forced ?? plain(src.match(/^# (.+)$/m)?.[1] ?? basename(file));
  const h1 = tokens.findIndex((t) => t.type === 'heading_open' && t.tag === 'h1');
  if (h1 >= 0) tokens.splice(h1, 3);
  const toc = []; const env = { file, url, toc, ids: new Set(), name: section === 'Decisions' ? title.slice(0, 8) : title.replace(/^Scenario: /, '') };
  const html = render(tokens.filter((t) => !(t.type === 'hr' && t.level === 0)), env);
  const later = (t) => /^Re-|^Downstream results|\d{4}-\d{2}-\d{2}/.test(t.title);
  const show = title.replace(/^Scenario:\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/^(ADR-\d{4})\s*[—:-]\s*/, '').replace(/^\w/, (c) => c.toUpperCase());
  deferred.push(() => shell({
    url, title: show, section: section === 'Decisions' ? 'Docs' : section, cls: 'doc plain', description: show,
    body: `<div class="cols"><div class="side"><p class="crumb"><a href="${rel(url, crumbUrl)}">← ${crumb}</a></p>${toc.length > 1 ? `<details class="toc" open><summary>On this page</summary>${section === 'Scenarios' ? tocHtml(toc.filter((t) => !later(t)), 2) + (toc.some((t) => t.level === 2 && later(t)) ? `<details class="later"><summary>Later readings</summary>${tocHtml(toc.filter(later), 2)}</details>` : '') : tocHtml(toc, toc.length > 40 ? 2 : 3)}</details>` : ''}</div>
<article><header class="head">${section === 'Scenarios' ? '' : `<p class="eyebrow">${section === 'Decisions' ? title.slice(0, 8) : 'Document'}</p>`}<h1>${esc(curl(show))}</h1>${extra?.replace('@@findings', `#${toc.find((x) => /^Findings/.test(x.title))?.id ?? ''}`) || `<div class="tools"><a class="out" href="${sourceLink(file)}">Source</a></div>`}</header>
<div class="prose">${html}</div></article></div>`,
  }));
  search.push({ k: section === 'Decisions' ? title.slice(0, 8) : section === 'Scenarios' ? 'Scenario' : 'Doc', n: '', t: show, u: url, x: plain(src).replace(/\s+/g, ' ') });
  for (const t of toc.filter((t) => t.level === 2)) search.push({ k: section === 'Decisions' ? title.slice(0, 8) : section === 'Scenarios' ? 'Scenario' : 'Doc', n: '', t: `${t.title}`, u: `${url}#${t.id}`, x: show });
  return { title: show, url, file, toc, date: src.match(/^\*\*Status:\*\*.*?(\d{4}-\d{2}-\d{2})/m)?.[1] };
}

// scenarios
/** How many findings a list such as "F–L, MT-1…MT-3" names. */
const count = (s) => { const ord = (x) => (/^\d+$/.test(x) ? Number(x) : x.charCodeAt(0));
  const n = s.split(/,\s*/).reduce((sum, r) => { const m = r.trim().match(/^(?:[A-Z]+-)?([A-Z]|\d+)(?:[…–/](?:[A-Z]+-)?([A-Z]|\d+))?$/); if (!m) return NaN; return sum + (m[2] ? ord(m[2]) - ord(m[1]) + 1 : 1); }, 0);
  return n ? `${n} finding${n === 1 ? '' : 's'}` : 'Findings'; };
const scenarioRows = tables('scenarios/README.md', '## The scenarios')[0].map(([file, tests, hunts, deltas, enc]) => {
  const f = `scenarios/${file.match(/\(([^)]+)\)/)[1]}`;
  const specs = SPECS.filter((s) => tests.includes(s.code)).map((s) => s.code);
  const [, lead, tail] = hunts.match(/\*\*(.+?)\*\*\s*(?:[—–-]\s*)?([\s\S]*)/) ?? [null, '', hunts];
  return { file: f, url: urls.get(f), specs, lead: plain(lead), tail, deltas: count(plain(deltas).replace(/\s*✅/g, '')), run: enc.match(/kcs:[a-z0-9-]+/)?.[0] };
});
for (const r of scenarioRows) { r.story = json('site/src/figures.json').scenarios[r.url.split('/').at(-2)] ?? `${r.lead}.`; }
if (scenarioRows.length !== scenarioFiles.length) fail('scenarios/README.md and scenarios/*.md disagree');
for (const row of scenarioRows) {
  const p = docPage({ file: row.file, url: row.url, section: 'Scenarios', crumb: 'All scenarios', crumbUrl: 'scenarios/',
    extra: `<p class="lede">${esc(row.story)}</p><p class="tags">Tests ${row.specs.map((c) => specLink(row.url, byCode[c])).join(' ')}<a class="out" href="${sourceLink(row.file)}">Source</a></p><p class="when"><a href="@@findings">${row.deltas}</a> so far. This is the record as written, starting from older versions. <a href="${rel(row.url, 'status/')}">Where the specs stand today</a></p>` });
  row.findings = p.toc.find((x) => /^Findings/.test(x.title))?.id;
  row.title = p.title.replace(/\s*\([^)]*\)\s*$/, '');
}
{
  const url = 'scenarios/';
  shell({
    url, title: 'Scenarios', section: 'Scenarios', cls: 'wide', description: 'The end-to-end stories each spec has to survive.',
    body: `<header class="head"><h1>${['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen'][scenarioRows.length - 10] ?? scenarioRows.length} stories, told to break things</h1>
<p class="lede">Each scenario pushes concrete data through several participants and marks, step by step, what held and what broke. A spec is promoted only after it survives the scenarios that test it.</p></header>
<div class="table" tabindex="0" role="region" aria-label="Scenarios and the specs they test"><table class="matrix"><thead><tr><th scope="col">Scenario</th>${SPECS.map((s) => `<th scope="col"><a class="tag t-${s.code.toLowerCase()}" href="${rel(url, s.url)}">${s.code}</a></th>`).join('')}<th scope="col">What broke</th></tr></thead><tbody>
${scenarioRows.map((r) => `<tr><th scope="row"><a href="${rel(url, r.url)}">${esc(curl(r.title))}</a><span>${esc(r.story)}</span></th>${SPECS.map((s) => `<td>${r.specs.includes(s.code) ? `<i class="dot t-${s.code.toLowerCase()}"><span class="vh">${s.code}</span></i>` : '<i class="no" aria-hidden="true">–</i>'}</td>`).join('')}<td class="d"><a href="${rel(url, r.url)}${r.findings ? `#${r.findings}` : ''}">${esc(r.deltas)}</a></td></tr>`).join('\n')}
</tbody></table></div>
<p class="note">Every scenario also exists as a machine-readable document that the runtime replays. <a href="${rel(url, 'docs/about-the-scenarios/')}">How they are run, and what each run found</a>. A finding is a place where a spec broke. The scenario says what was done about each.</p>`.replace('Thirteen', scenarioRows.length === 13 ? 'Thirteen' : String(scenarioRows.length)),
  });
}

// decisions and docs
const adrs = adrFiles.map((f) => docPage({ file: f, url: urls.get(f), section: 'Decisions', crumb: 'All decisions', crumbUrl: 'decisions/' }));
const docs = docFiles.map((f) => ({ ...docPage({ file: f, url: urls.get(f), section: 'Docs', crumb: 'All documents', crumbUrl: 'docs/' }), group: f.split('/')[1] }));
for (const [file, title] of [['ECOSYSTEM.md', 'The shape of the fabric'], ['ROADMAP.md', 'Roadmap'], ['specs/README.md', 'How the specs work'], ['scenarios/README.md', 'How the scenarios work'],
  ['schemas/README.md', 'About the schemas'], ['registry/README.md', 'About the registry'], ['policy/README.md', 'About the policy files']]) {
  docs.push({ ...docPage({ file, url: urls.get(file), section: 'Docs', crumb: 'All documents', crumbUrl: 'docs/', title }), group: 'overview' });
}
const REFERENCE = [
  ['Reference', ['promotability', 'upstream-standards', 'owner-rulings', 'positioning', 'layer-claim', 'governance-taxonomy-map']],
  ['Tests and audits', ['interop-trial', 'implementability-audit', 'kcs-encoding-gate-verification', 'kgp-projection-gate-verification', 'kcs-telemetry-prior-art']],
  ['How findings were settled', ['capability-versioning-fold-dispositions', 'federation-fold-dispositions', 'fold-coordination-federation-versioning', 'eval-relation-domain', 'generative-audio-modalities', 'generative-audio-modalities-downstream']],
  ['Housekeeping', ['dead-code-inventory', 'dead-code-undecidable', 'doc-drift-corrections', 'tasklist-ledger']],
];
// A document nobody has placed yet is listed last, so a change to the repository never waits for this folder.
{ const rest = docs.filter((d) => d.group === 'reference').map((d) => basename(d.file, '.md')).filter((n) => !REFERENCE.some(([, l]) => l.includes(n))); if (rest.length) REFERENCE.push(['Others', rest]); }
{
  const url = 'docs/'; const about = json('site/src/figures.json').docs;
  const entry = (d) => `<li><a href="${rel(url, d.url)}">${esc(curl(d.title.replace(/^Guide: p/, 'P').split(' — ')[0].replace(/koine$/, 'Koine')))}<small>${esc(about[basename(d.file) === 'README.md' ? d.file.split('/')[0] : basename(d.file, '.md')] ?? '')}</small></a></li>`;
  const list = (g) => `<ul class="list">${docs.filter((d) => d.group === g).map(entry).join('')}</ul>`;
  shell({ url, title: 'Docs', section: 'Docs', cls: 'wide', description: 'Guides, reference and decisions.',
    body: `<header class="head"><h1>Documents</h1><p class="lede">None of these binds an implementer. They explain the specs, record why they are as they are, and keep the evidence.</p></header>
<div class="split"><section><h2>Start here</h2>${`<ul class="list big">${docs.filter((d) => ['guides', 'explanation'].includes(d.group)).map(entry).join('')}</ul>`}<h2>Overviews</h2>${list('overview')}</section>
<section><h2 id="decisions">Decisions</h2><ul class="list">${adrs.map((d) => `<li><a href="${rel(url, d.url)}"><span class="n">${basename(d.file).slice(4, 8)}</span><span>${esc(curl(d.title))}<small>Accepted <time>${d.date ?? ''}</time></small></span></a></li>${d.file.includes('ADR-0001') ? '<li class="gap"><small>0002 to 0004 were about one deployment and are kept with it.</small></li>' : ''}`).join('')}</ul></section>
<section>${REFERENCE.map(([h, names]) => `<h2>${h}</h2><ul class="list">${docs.filter((d) => d.group === 'reference' && names.includes(basename(d.file, '.md'))).map(entry).join('')}</ul>`).join('')}</section></div>` });
  shell({ url: 'decisions/', title: 'Decisions', section: 'Docs', cls: 'wide', description: 'Architecture decision records.',
    body: `<header class="head"><h1>Decisions</h1><p class="lede">Why the fabric is shaped the way it is: one record for each decision, with what was rejected.</p></header><ul class="list big">${adrs.map((d) => `<li><a href="${rel('decisions/', d.url)}"><span class="n">${basename(d.file).slice(4, 8)}</span>${esc(d.title)}</a></li>`).join('')}</ul>` });
}

// ------------------------------------------------------------------ registry

function tsv(path) {
  const [head, ...rows] = read(path).replace(/\n$/, '').split('\n').map((l) => l.split('\t'));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
{
  const url = 'registry/';
  const equiv = Object.fromEntries(tsv('registry/equivalents.tsv').map((r) => [r.relation, r]));
  const rels = ['relations.tsv', ...readdirSync(join(ROOT, 'registry/relations')).sort().map((f) => `relations/${f}`)].flatMap((f) => tsv(`registry/${f}`));
  const PREFIX = { 'http://www.w3.org/2002/07/owl#': 'owl', 'http://www.w3.org/2004/02/skos/core#': 'skos', 'http://www.w3.org/ns/prov#': 'prov', 'http://purl.org/dc/terms/': 'dcterms', 'http://www.w3.org/1999/02/22-rdf-syntax-ns#': 'rdf' };
  const short = (iri) => { const p = Object.keys(PREFIX).find((x) => iri.startsWith(x)); return p ? `${PREFIX[p]}:${iri.slice(p.length)}` : iri; };
  const NEAR = { exactMatch: 'same as', closeMatch: 'close to', broadMatch: 'narrower than', narrowMatch: 'wider than', relatedMatch: 'related to' };
  const env = { file: 'registry/README.md', url };
  const stop = codeify;
  const domains = [...new Set(rels.map((r) => r.domain))];
  const NAMES = { core: 'Core', cine: 'Cinematography', eval: 'Evaluation', media: 'Media', soc: 'Social' };
  const relHtml = domains.map((d) => `<section class="rels" data-domain="${d}"><h3 id="d-${d}">${NAMES[d] ?? d}</h3>${rels.filter((r) => r.domain === d).map((r) => {
    const roles = r.arg_roles.split('|'); const types = r.arg_types.split('|'); const q = equiv[r.relation];
    search.push({ k: 'Relation', n: '', t: r.relation, u: `${url}#r-${slugify(r.relation.replace(':', '-'))}`, x: r.description });
    return `<div class="relrow" id="r-${slugify(r.relation.replace(':', '-'))}" data-text="${esc(`${r.relation} ${r.description} ${r.arg_roles} ${q ? short(q.property) : ''}`.toLowerCase())}"><p class="sig"><b>${esc(r.relation)}</b><span>(</span>${roles.map((x, i) => `<span class="arg">${esc(x)}<i>: ${esc(types[i])}</i></span>`).join('<span>, </span>')}<span>)</span>${r.symmetric === 'true' ? ' <span class="req">symmetric</span>' : ''}${r.tier !== 'grounding-only' ? ` <span class="req">${esc(r.tier)}</span>` : ''}</p><p>${mdInline(stop(r.description), env)}</p>${q || r.inverse ? `<p class="near">${[r.inverse ? `Inverse: ${esc(r.inverse)}` : '', q ? `${NEAR[q.match].replace(/^\w/, (c) => c.toUpperCase())} <a class="out" href="${esc(q.property)}">${esc(short(q.property))}</a>` : ''].filter(Boolean).join(' · ')}</p>${q?.note ? `<p class="near">${mdInline(stop(q.note), env)}</p>` : ''}` : ''}</div>`;
  }).join('')}</section>`).join('');
  const rules = (r) => `<h3>Rules</h3><ol>${r.map((x) => `<li>${mdInline(x.replace(/\brules\[/g, 'rules\\['), env)}</li>`).join('')}</ol>`;
  const lic = json('policy/license-classes.json'); const tiers = json('policy/trust-tiers.json');
  const cols = (title, rows, spec) => `<div class="table" tabindex="0" role="region" aria-label="${title}"><table class="stack" role="table"><thead><tr role="row">${spec.map(([h]) => `<th scope="col" role="columnheader">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr role="row">${spec.map(([h, f]) => `<td role="cell" data-label="${h}">${f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const toc = [['relations', 'Relations'], ...domains.map((d) => [`d-${d}`, NAMES[d] ?? d, 3]), ['modalities', 'Model modalities'], ['entity-types', 'Entity types'], ['media-types', 'Media types'], ['licenses', 'License classes'], ['trust', 'Trust tiers']].map(([id, title, level = 2]) => ({ id, title, level }));
  shell({
    url, title: 'Registry', section: 'Registry', cls: 'doc wide-reg', description: 'The shared vocabularies.',
    body: `<div class="cols"><div class="side"><details class="toc" open><summary>On this page</summary>${tocHtml(toc)}</details></div><article>
<header class="head"><h1>The shared vocabulary</h1><p class="lede">When two participants use one of these names, they mean the same thing by it. A published signature never changes, because every claim that uses it is hashed over it.</p><p class="when">The main columns are shown. The <a class="out" href="${REPO}/tree/main/registry">registry files</a> and <a class="out" href="${REPO}/tree/main/policy">policy files</a> have them all.</p></header>
<div class="prose reg"><h2 id="relations">Relations</h2>
<p>A relation is grounding-only (${mdInline("KGP §5", env)}) unless it is marked otherwise.</p>
<p class="filter"><label for="rf">Filter</label><input id="rf" type="search" placeholder="A name or a word" autocomplete="off"><output for="rf">${rels.length} relations</output></p>
${relHtml}
<h2 id="modalities">Model modalities</h2>${cols('Model modalities', tsv('registry/enums/modality.tsv'), [['Name', (r) => `<code>${esc(r.modality)}</code>`], ['Trained on', (r) => esc(r.data_planes)], ['Methods', (r) => esc(r.typical_method.replace(/\|/g, ', '))], ['What it is', (r) => mdInline(r.description, env)]])}
<h2 id="entity-types">Entity types</h2>${cols('Entity types', tsv('registry/entity-types.tsv'), [['Name', (r) => `<code>${esc(r.entity_type)}</code>`], ['Refined by', (r) => esc(r.refinement)], ['What it is', (r) => mdInline(r.description, env)]])}
<h2 id="media-types">Media types</h2>${cols('Media types', tsv('registry/media-types.tsv'), [['Name', (r) => `<code>${esc(r.media_type)}</code>`], ['Lineage', (r) => (r.lineage_relation ? `<code>${esc(r.lineage_relation)}</code>` : '')], ['What it is', (r) => mdInline(r.description, env)]])}
<h2 id="licenses">License classes</h2>${cols('License classes', Object.entries(lic.classes), [['Class', ([k]) => `<b>${esc(k)}</b>`], ['Identifiers', ([, v]) => [...(v.spdx ?? []), ...(v.pseudoIds ?? [])].map((x) => `<code>${esc(x)}</code>`).join(' ')], ['What it asks', ([, v]) => esc(v.obligations)]])}${(search.push(...Object.entries(lic.classes).map(([k, v]) => ({ k: 'License', n: '', t: k, u: `${url}#licenses`, x: `${[...(v.spdx ?? []), ...(v.pseudoIds ?? [])].join(', ')}. ${v.obligations}` }))), '')}${rules(lic.rules)}
<h2 id="trust">Trust tiers</h2>${cols('Trust tiers', Object.entries(tiers.tiers), [['Tier', ([k]) => `<b>${esc(k)}</b>`], ['Open releases', ([, v]) => (v.mayEnterOpenReleases ? 'May enter' : 'Never')], ['What it is', ([, v]) => [v.description, v.containment, v.note].filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('')]])}${rules(tiers.rules)}
</div></article></div>`,
  });
}

// ------------------------------------------------------------------ schemas

const schemaList = [];
for (const f of schemaFiles) {
  const d = json(f); const url = urls.get(f); const name = basename(f, '.schema.json');
  const env = { file: 'schemas/README.md', url, name };
  const ty = (p) => { if (p.$ref) { const [a, b] = p.$ref.split('#'); const n = b?.split('/').pop() ?? a; const t = a ? urls.get(`schemas/${a.split('/').pop()}`) : ''; return a && t !== undefined ? `<a href="${rel(url, t)}${b ? `#def-${n}` : ''}">${esc(n)}</a>` : b ? `<a href="#def-${esc(n)}">${esc(n)}</a>` : esc(n); }
    if (p.const !== undefined) return `<code>${esc(JSON.stringify(p.const))}</code>`; if (p.enum) return p.enum.map((e) => `<code>${esc(e)}</code>`).join(' ');
    if (p.type === 'array') return `array${p.items ? ` of ${ty(p.items)}` : ''}`; const alt = p.oneOf ?? p.anyOf; if (alt) return alt.map(ty).join(' or '); return esc([p.type].flat().filter(Boolean).join(' or ') || 'any'); };
  d.description &&= SPECS.reduce((x, s) => x.replaceAll(`${s.file} §`, `${s.code} §`), d.description).replace(/(K\w+ §[\d.]+), K\w+ (\d)/g, '$1, version $2');
  const first = (x) => x.split(/(?<=[a-z0-9)]\.)\s+(?=[A-Z])/)[0];
  const props = (o, level = 0) => (o.properties ? `<ul class="props">${Object.entries(o.properties).map(([k, p]) => { const kid = p.properties ? p : p.items?.properties ? p.items : null; return `<li${level ? '' : ` id="m-${esc(k)}"`}><p><b>${esc(k)}</b> <span class="ty">${level ? '' : newer(k)}${ty(p)}${base(p)}</span>${(o.required ?? []).includes(k) ? ' <span class="req">required</span>' : ''}</p>${p.description ? `<p>${mdInline(where(codeify(p.description)), env)}</p>` : ''}${kid && level < 4 ? props(kid, level + 1) : ''}</li>`; }).join('')}</ul>` : '');
  // grounding-pack: the shape of a record depends on the kgp_version the pack declares
  const newer = (k) => { const p = d.if?.properties?.kgp_version && d.else?.properties?.[k]; return p?.items?.$ref ? `array of ${ty(p.items)}; in a pack declaring 0.7.x or earlier, ` : ''; };
  const base = (p) => { const [a, b] = (p.$ref ?? '').split('#'); if (!b) return ''; const v = b.split('/').slice(1).reduce((o, k) => o?.[k], a ? json(`schemas/${a.split('/').pop()}`) : d); const t = v?.enum ? 'one of a list' : [v?.type].flat().filter(Boolean).join(' or '); return t ? `, ${esc(t)}` : ''; };
  const FT = [['A', 'H', 'e2e-finetune'], ['I', 'L', 'e2e-finetune-multimodal'], ['M', 'Q', 'e2e-producer-exhaust-finetune'], ['R', 'V', 'kft-resume-checkpoint'], ['W', 'W', 'e2e-producer-exhaust-finetune'], ['X', 'Y', 'kft-resume-checkpoint']];
  const where = (s) => s.replace(/\b(FT|AU)-([A-Z0-9])\b/g, (m, p, x) => { const to = p === 'AU' ? 'kft-audio-modalities' : FT.find(([a, b]) => x >= a && x <= b)?.[2]; return to ? `[${m}](../scenarios/${to}.md)` : m; });
  const defs = Object.entries(d.$defs ?? {});
  const fx = ['json'].map((x) => `schemas/fixtures/${name}.${x}`).find((p) => existsSync(join(ROOT, p)));
  const toc = [...(d.properties ? [{ id: 'members', title: 'Members', level: 2 }, ...Object.keys(d.properties).map((k) => ({ id: `m-${k}`, title: k, level: 3 }))] : []), ...(defs.length ? [{ id: 'defs', title: 'Definitions', level: 2 }, ...defs.map(([k]) => ({ id: `def-${k}`, title: k, level: 3 }))] : []), { id: 'file', title: 'The whole schema', level: 2 }];
  schemaList.push({ name, url, title: d.title, description: d.description ?? '', count: Object.keys(d.properties ?? {}).length, fx });
  search.push({ k: 'Schema', n: '', t: d.title, u: url, x: `${plain(d.description ?? '')} ${[...new Set([...read(f).matchAll(/"([A-Za-z_]\w+)":/g)].map((m) => m[1]))].join(' ')}` });
  shell({ url, title: d.title, section: 'Schemas', cls: `doc plain${fx ? ' with-eg' : ''}`, description: d.title,
    body: `<div class="cols"><div class="side"><p class="crumb"><a href="${rel(url, 'schemas/')}">← All schemas</a></p><details class="toc" open><summary>On this page</summary>${tocHtml(toc)}</details></div><article><header class="head"><p class="eyebrow">Schema</p><h1>${esc(d.title)}</h1><p class="lede">${mdInline(first(d.description ?? ''), env)}</p><div class="row"><details class="more"><summary>About this schema</summary><p>${mdInline((d.description ?? '').slice(first(d.description ?? '').length), env)}</p></details><a class="out" href="${sourceLink(f)}">Source</a></div>${fx ? '<p class="toeg"><a href="#example">See an example</a></p>' : ''}</header><div class="prose">
${d.properties ? `<h2 id="members">Members</h2>${props(d)}` : ''}${defs.length ? `<h2 id="defs">Definitions</h2>${defs.map(([k, v]) => `<h3 id="def-${esc(k)}">${esc(k)} <span class="ty">${ty(v)}</span></h3>${v.description ? `<p>${mdInline(where(codeify(v.description)), env)}</p>` : ''}${props(v, 1)}`).join('')}` : ''}<h2 id="file">The whole schema</h2><p>The lists above leave out patterns, lengths and conditions, such as a member that is required only beside another. The file has them all, and it is what a validator reads.</p><details class="more"><summary>Show the file</summary><div class="code"><pre tabindex="0"><code>${highlight(read(f).trim(), 'json')}</code></pre></div></details></div></article>${fx ? `<aside class="eg" aria-label="Example"><div class="eghead"><h2 id="example">Example</h2><button type="button" data-copy>Copy</button><a class="out" href="${sourceLink(fx)}">File</a></div><p>Hashes are shortened here. Copy gives them in full.</p><script type="application/json" id="eg-data">${read(fx).replace(/</g, '\\u003c')}</script><div class="code"><pre tabindex="0"><code>${highlight(JSON.stringify(JSON.parse(read(fx)), null, 2).replace(/((?:sha256|blake3)-[0-9a-f]{6})[0-9a-f]{20,}([0-9a-f]{4})/g, '$1…$2'), 'json')}</code></pre></div></aside>` : ''}</div>` });
}
shell({ url: 'schemas/', title: 'Schemas', section: 'Schemas', cls: 'wide', description: 'JSON Schema twins of the specs.',
  body: `<header class="head"><h1>Schemas</h1><p class="lede">The machine-readable twin of the prose, in JSON Schema 2020-12. Check your data against it in your own repository.</p></header><ul class="cards">${schemaList.map((s) => `<li><a href="${rel('schemas/', s.url)}"><b>${esc(s.title)}</b><span>${esc(plain(s.description).split(/(?<=[.:])\s/)[0].slice(0, 190))}</span></a></li>`).join('')}</ul>` });

// ------------------------------------------------------------------ status

function timeline(url) {
  const all = SPECS.flatMap((s) => s.releases.map((r) => r.date));
  const day = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5;
  const t0 = day('2026-07-15'); const t1 = Math.max(...all.map(day)) + 4;
  const W = 1000; const L = 60; const x = (d) => L + ((day(d) - t0) / (t1 - t0)) * (W - L - 10); const H = 44;
  const months = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2026, 7 + i, 1)).toISOString().slice(0, 10)).filter((d) => day(d) < t1);
  const rows = SPECS.map((s, i) => { const y = 34 + i * H;
    const by = {}; for (const r of s.releases) (by[r.date] ??= []).push(r.v);
    return `<g class="t-${s.code.toLowerCase()}"><text x="0" y="${y + 5}" class="lab">${s.code}</text><line x1="${L}" x2="${W}" y1="${y}" y2="${y}" class="ax"/>${spans.filter(([c]) => c === s.code).map(([, a, b]) => `<rect class="rat" x="${x(a)}" y="${y - 9}" width="${Math.max(4, x(b) - x(a))}" height="18" rx="3"><title>${s.code} ratified ${a} to ${b}</title></rect>`).join('')}${Object.entries(by).map(([d, v]) => `<circle cx="${x(d)}" cy="${y}" r="${v.length > 2 ? 6.5 : v.length > 1 ? 5.5 : 4.5}"><title>${s.code} ${v.reverse().join(', ')} (${d})</title></circle>`).join('')}</g>`; }).join('');
  return `<figure class="tl"><div class="table" tabindex="0" role="region" aria-label="Release timeline"><svg viewBox="0 0 ${W} ${34 + 6 * H}" role="img" aria-label="Releases of the six specs since July 2026, and the periods in which each was ratified">${months.map((d) => `<line class="mo" x1="${x(d)}" x2="${x(d)}" y1="16" y2="${20 + 6 * H}"/><text class="mt" x="${x(d) + 5}" y="12">${new Date(d).toLocaleString('en', { month: 'short', timeZone: 'UTC' })}</text>`).join('')}${rows}</svg></div><figcaption><span><i class="k-dot"></i>a release</span><span><i class="k-rat"></i>ratified, until a later change touched the model</span></figcaption></figure>`;
}
const ratified = SPECS.filter((s) => s.status === 'ratified').length;
{
  const url = 'status/';
  const road = json('.github/roadmap/roadmap.json');
  const items = road.items ?? road.waves?.flatMap((w) => w.items) ?? [];
  const waves = [...new Set(items.map((i) => i.wave))].sort((a, b) => a - b).map((w) => { const its = items.filter((i) => i.wave === w); return { w, title: (road.waves ?? []).find((x) => (x.n ?? x.id ?? x.wave) === w)?.theme ?? `Wave ${w}`, done: its.filter((i) => i.status === 'done').length, all: its.length, open: its.filter((i) => i.status !== 'done') }; });
  shell({ url, title: 'Status', section: 'Status', cls: 'wide', description: 'What stands between each spec and ratification.',
    body: `<header class="head"><h1>${ratified} of ${SPECS.length} specs are ratified</h1><p class="lede">All six are published and can be implemented today. A spec is ratified when a scenario has been read against it by hand without a finding, a machine-readable test of that scenario covers what it now says, and the owner promotes it. Those tests live in <a class="out" href="${AGORA}">Agora</a>, the runtime that implements Koine.</p></header>
<div class="standhead" aria-hidden="true"><span>Spec</span><span>Read by hand</span><span>What is left</span><span>Waits on</span></div>
<ol class="stand">${SPECS.map((s) => `<li class="t-${s.code.toLowerCase()}"><div><h2><a href="${rel(url, s.url)}">${s.code}</a> <small>${esc(s.version)} ${esc(s.status)}</small></h2><p>${esc(s.title)}</p><p class="when">Changed <time>${read(s.file).match(/^\*\*Last updated:\*\* (\d{4}-\d{2}-\d{2})/m)?.[1] ?? fail(`${s.file} has no Last updated line`)}</time></p></div><div><h3>Read by hand</h3><p class="${today[s.code].hand === 'clean' ? 'ok' : 'part'}">${esc(today[s.code].hand.replace(/^\w/, (c) => c.toUpperCase()))}</p></div><div><h3>What is left</h3><p>${mdInline(today[s.code].left.replace(/^\w/, (c) => c.toUpperCase()), { file: s.file, url, code: s.code })}</p></div><div><h3>Waits on</h3><p>${esc(today[s.code].who.replace(/\b(koine|agora)\b|^\w/g, (c) => c[0].toUpperCase() + c.slice(1)))}</p></div></li>`).join('')}</ol>
<h2>Every release so far</h2>${timeline(url)}
<p class="note">The evidence for the table is in <a href="${rel(url, 'docs/promotability/')}">the promotability register</a>.</p>
<h2>The work, wave by wave</h2><p class="note">Counted from the project’s own plan. An item under review is written and published, and has not yet had two clean readings in a row.</p><div class="waves">${waves.map((w) => `<section><h3>${esc(w.title)}</h3><p class="bar" role="img" aria-label="${w.done} of ${w.all} done"><i style="width:${(100 * w.done) / w.all}%"></i></p><p>${w.done} of ${w.all} done</p>${w.open.length ? `<ul>${w.open.map((i) => `<li><b class="st ${esc(i.status)}">${esc(i.status.replace('-', ' '))}</b> ${mdInline(i.title, { file: 'README.md', url })}</li>`).join('')}</ul>` : ''}</section>`).join('')}</div>` });
}

// ------------------------------------------------------------------ front page

{
  const url = '';
  const fig = JSON.parse(readFileSync(join(SITE, 'src/figures.json'), 'utf8'));
  const ref = (r) => { const m = r.match(/^([A-Z]+) §([\d.]+)$/); const sec = m && sections[m[1]]?.get(m[2]); if (!sec) fail(`figures.json names ${r}, which does not exist`); return `<a class="ref x-${m[1].toLowerCase()}" data-ref="${r}" href="${byCode[m[1]].url}#${sec.id}">${r}</a>`; };
  const pack = json('schemas/fixtures/grounding-pack.json');
  // two assertions of one claim, by two participants
  const pair = Object.values(Object.groupBy(pack.assertions, (a) => a.id.split(':').pop())).find((g) => g.length === 2) ?? fail('the golden pack has no claim with two asserters');
  const input = `${pair[0].world}|${pair[0].relation}(${pair[0].subject},${pair[0].object})`;
  const hash = createHash('sha256').update(input).digest('hex');
  if (!pair[0].id.endsWith(hash)) fail('the front page derives another claim id than the golden pack');
  const id = pair[0].subject.split(':');
  if (id.length !== fig.identifier.length) fail('the identifier on the front page has another number of parts');
  const inter = (tab) => { const o = tab.from === 'claim' ? pair.find((p) => p.valid_time) ?? pack.assertions.find((a) => a.valid_time) : tab.from === 'job' ? json('schemas/fixtures/finetune-job.json') : null;
    return `<ol class="lines">${tab.lines.map(([k, gloss, r]) => { const v = tab.from === 'text' ? k[1] : k.split('.').reduce((a, p) => a?.[p], o); if (v === undefined) fail(`${tab.name} has no member ${k}`); const label = tab.from === 'text' ? k[0] : k; const shown = tab.from === 'text' ? v : JSON.stringify(v).replace(/"(?:[^"\\]|\\.)*"|[:,]/g, (m) => (m.length > 1 ? m : `${m} `)).replace(/([a-f0-9]{8})[a-f0-9]{48}([a-f0-9]{8})/g, '$1…$2'); return `<li><code><b>${esc(label)}</b> ${highlight(shown, 'json')}</code><p>${esc(gloss)} ${ref(r)}</p></li>`; }).join('')}</ol>`; };
  const p0 = pair[0]; const last = (x) => x.split(':').pop();
  const tries = { hash, claim: { world: p0.world, relation: p0.relation, subject: p0.subject, object: p0.object }, tries: [
    ['As published', null, null, {}], ['Another speaker', 'who', 'reader:agent:historian', {}], ['Less sure', 'confidence', '0.4', {}],
    ['Another world', 'world', 'consensus-reality', { world: 'refkb:world:consensus-reality' }],
    ['Another person', 'claim', `${p0.relation}(npc-maris, ${last(p0.object)})`, { subject: p0.subject.replace(/[^:]+$/, 'npc-maris') }] ] };
  const brief = (a) => `<dl>${[['who', a.prov.agent], ['world', a.world.split(':').pop()], ['claim', `${a.relation}(${a.subject.split(':').pop()}, ${a.object.split(':').pop()})`], ['confidence', a.confidence], ['license', a.license]].map(([k, v]) => `<div data-f="${k}"${['world', 'claim'].includes(k) ? ' class="in"' : ''}><dt>${k}</dt><dd>${esc(v).replace(/([:(]|, )/g, '$1<wbr>').replace(/[\w]+(?:-\w+)+\)?/g, '<span class="nw">$&</span>')}</dd></div>`).join('')}</dl>`;
  shell({
    url, title: 'Koine, a common tongue for AI systems', cls: 'home', description: 'A shared language that lets independent AI systems understand each other\'s identity, knowledge, and media without custom glue.',
    body: `<section class="hero"><h1>A common tongue for AI systems</h1>
<p class="lede">Koine is six open specifications. With them, systems built by people who have never met can name the same things, trade facts and media, and call each other’s capabilities, without custom glue.</p>
<figure class="inter-id"><p class="id" aria-label="${esc(pair[0].subject)}">${id.map((s, i) => `<span><b>${esc(s)}</b><i>${esc(fig.identifier[i])}</i></span>`).join('<em aria-hidden="true">:</em>')}</p><p class="whole" aria-hidden="true">${esc(pair[0].subject).replace(/:/g, ':<wbr>')}</p><figcaption>One identifier, part by part. The full grammar is in ${ref('KINP §3.5')}.</figcaption></figure>
<p class="go"><a class="btn" href="docs/walkthrough-capability-bus/">See two systems connect</a><a href="kinp/">Read the specs</a></p></section>
<section class="six"><h2>Six specs, one question each</h2><ul>${SPECS.map((s) => `<li class="t-${s.code.toLowerCase()}"><a href="${s.url}"><b>${s.code}</b><strong>${esc(fig.questions[s.code])}</strong><span>${esc(s.title)} ${esc(s.version)}, ${esc(s.status)}</span></a></li>`).join('')}</ul></section>
<section class="meet"><div><h2>Two systems saw the same thing</h2><p>A game’s simulator knows that Renaud commands the army. A video analyzer watched a recording and thinks so too. They never spoke. Koine hashes <em>what</em> is claimed and leaves out who claimed it, so both records carry one id and can be joined.</p><p>${ref('KGP §3.1')} fixes the bytes. This page recomputed the id when it was built.</p></div>
<div class="conv" data-claim="${esc(JSON.stringify(tries))}">${pair.sort((a, b) => b.confidence - a.confidence).map((a) => `<div class="card">${brief(a)}</div>`).join('')}<div class="one"><p>one claim id</p><code>sha256-<wbr>${hash.slice(0, 32)}<wbr>${hash.slice(32)}</code></div></div></section>
<section class="gloss"><h2>Read a real record, line by line</h2><p>These come from the fixtures and specs in the repository. Each line links to the clause that defines it.</p>
<div class="tabs" role="tablist" aria-label="Records">${fig.records.map((t, i) => `<button role="tab" id="tab-${i}" aria-controls="pane-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${esc(t.name)}</button>`).join('')}</div>
${fig.records.map((t, i) => `<div role="tabpanel" id="pane-${i}" aria-labelledby="tab-${i}">${inter(t)}</div>`).join('')}<script>document.querySelectorAll('[role=tabpanel]').forEach(function(p,i){p.hidden=i>0})</script></section>
<section class="now"><div><h2>Where it stands</h2><p>All six are published and can be implemented today. ${ratified ? `${ratified} of six are ratified.` : 'None is ratified yet.'} A spec has to survive being read against a story that tries to break it, and then a test a machine can replay.</p><p><a href="status/">What is left for each spec</a></p></div>${timeline(url)}</section>
<section class="use"><h2>Join in</h2><div><p>There is nothing to install. Implement the clauses for the roles you play, and check your data against the <a href="schemas/">schemas</a>.</p><dl>${tables('README.md', '## Core concepts')[0].map(([r, d]) => `<div><dt>${esc(plain(r))}</dt><dd>${mdInline(d, { file: 'README.md', url })}</dd></div>`).join('')}</dl><p><a href="docs/self-describing-participant/">What a participant publishes about itself</a></p></div></section>`,
  });
}

// ------------------------------------------------------------------ write

for (const f of deferred) f();
rmSync(OUT, { recursive: true, force: true });
const put = (p, text) => { const f = join(OUT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, typeof text === 'string' && p.endsWith('.html') ? text.replace(/\)((?:<\/\w+>)*)‘s\b/g, ')$1’s') : text); };
for (const [url, html] of pages) put(`${url}index.html`, html);
const refs = {};
for (const s of SPECS) for (const [n, x] of sections[s.code]) {
  const para = x.body.join('\n').split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !/^(```|\||#|---)/.test(p)) ?? '';
  const text = plain(para.replace(/^>\s?/gm, '').replace(/^[-*]\s+/, '')).replace(/\s+/g, ' ');
  refs[`${s.code} §${n}`] = [plain(x.title), text.length > 260 ? `${text.slice(0, 260).replace(/\s\S*$/, '')}…` : text];
}
put('assets/search.js', `window.KOINE_SEARCH=${JSON.stringify(search)};`);
put('assets/refs.js', `window.KOINE_REFS=${JSON.stringify(refs)};`);
for (const f of ['site.css', 'site.js', 'icon.svg']) copyFileSync(join(SITE, 'src', f), join(OUT, 'assets', f));
const font = (pkg, f) => copyFileSync(join(SITE, 'node_modules/@fontsource-variable', pkg, f), join(OUT, 'assets', f === 'LICENSE' ? `${pkg}-LICENSE.txt` : basename(f)));
for (const sub of ['latin', 'latin-ext', 'greek']) { font('commissioner', `files/commissioner-${sub}-full-normal.woff2`); font('jetbrains-mono', `files/jetbrains-mono-${sub}-wght-normal.woff2`); }
font('commissioner', 'LICENSE'); font('jetbrains-mono', 'LICENSE');
put('.nojekyll', '');
console.log(`site: ${pages.size} pages, ${search.length} search entries, ${[...cited.values()].reduce((n, m) => n + m.size, 0)} citations between clauses → site/dist`);
