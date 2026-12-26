// Checks the built site: every internal link and anchor resolves, nothing is fetched from another host,
// ids are unique, and every page has a title, a description and one h1. Run `npm run build` first.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';

const root = join(dirname(fileURLToPath(import.meta.url)), 'dist');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(root);
const pages = new Map(files.filter((f) => f.endsWith('.html')).map((f) => [f, readFileSync(f, 'utf8')]));
const idsOf = (html) => [...html.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
const ids = new Map([...pages].map(([f, h]) => [f, new Set(idsOf(h))]));
const errors = [];
let links = 0;

for (const [file, html] of pages) {
  const at = relative(root, file);
  const say = (m) => errors.push(`${at}: ${m}`);
  const all = idsOf(html);
  for (const id of new Set(all.filter((x, i) => all.indexOf(x) !== i))) say(`the id "${id}" is used twice`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) say('needs exactly one h1');
  if (!/<title>[^<]+<\/title>/.test(html)) say('has no title');
  if (!/<meta name="description" content="[^"]+"/.test(html)) say('has no description');
  if (!/<html lang="/.test(html)) say('has no language');
  // A link may lead anywhere; what the page loads by itself may not.
  for (const [tag] of html.matchAll(/<(?:script|img|iframe|link|source|video|audio)\b[^>]*>/g)) {
    const url = tag.match(/\s(?:src|href)="([^"]*)"/)?.[1];
    if (url && /^(?:[a-z]+:)?\/\//i.test(url) && !/rel="canonical"/.test(tag)) say(`loads ${url}`);
  }
  for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) continue;
    links++;
    const [path, hash = ''] = raw.replace(/&amp;/g, '&').split('#');
    let target = path ? resolve(dirname(file), decodeURIComponent(path.split('?')[0])) : file;
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
    if (!existsSync(target)) say(`dead link ${raw}`);
    else if (hash && ids.has(target) && !ids.get(target).has(decodeURIComponent(hash))) say(`dead anchor ${raw}`);
  }
}
for (const f of files.filter((x) => /\.(?:css|js)$/.test(x) && !/search/.test(x))) if (/@import|(?:fetch|import)\(\s*['"`]https?:/.test(readFileSync(f, 'utf8'))) errors.push(`${relative(root, f)}: loads something from outside`);
for (const f of files.filter((x) => x.endsWith('.css'))) {
  for (const [, url] of readFileSync(f, 'utf8').matchAll(/url\(["']?([^"')]+)/g)) {
    if (/^(?:https?:)?\/\//.test(url)) errors.push(`${relative(root, f)}: loads ${url}`);
    else if (!url.startsWith('data:') && !existsSync(resolve(dirname(f), url))) errors.push(`${relative(root, f)}: missing ${url}`);
  }
}
// The text of each spec is all there, and a § names the spec it opens.
const text = (h) => h.replace(/<(script|style|aside)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const bare = (s) => s.replace(/normative|informative/gi, '').replace(/[^\p{L}\p{N}+=<>|/%#§→≥≤-]/gu, '');
const SPECS = { KINP: 'identity', KGP: 'grounding-pack', KMI: 'media-interchange', KCB: 'capability-bus', KCS: 'conformance-scenario', KFT: 'fine-tuning' };
const names = Object.fromEntries(Object.entries(SPECS).map(([c, f]) => [`${f}.md`, c]));
const md = new MarkdownIt(); let blocks = 0; let refs = 0; let after = 0; 
for (const [code, f] of Object.entries(SPECS)) {
  const dir = join(root, code.toLowerCase());
  // Each block must follow the one before it, on the page it belongs to; the paragraphs above section 1 may be on either.
  const now = bare(text(pages.get(join(dir, 'index.html')))); const then = bare(text(pages.get(join(dir, 'history/index.html')))); const at = { now: 0, then: 0 };
  const tokens = md.parse(readFileSync(join(root, '../../specs', `${f}.md`), 'utf8'), {}); let part = 'top';
  for (const [i, t] of tokens.entries()) {
    if (t.type === 'heading_open' && t.tag === 'h2') part = /^(?:Pressure test|Changelog)/i.test(tokens[i + 1].content) ? 'then' : 'now';
    if (/^\*\*Spec version:/.test(t.content)) for (const x of t.content.split(/\n(?=\*\*)/)) { const v = bare(md.parseInline(x.replace(/^\*\*[^*]+\*\*\s*/, ''))[0].children.map((c) => c.content).join('')); if (!now.toLowerCase().includes(v.toLowerCase())) errors.push(`${code}: the header line is not on the page: ${x.slice(0, 80)}`); }
    if (t.type !== 'inline' && t.type !== 'fence') continue;
    if (/^\*\*Spec version:/.test(t.content) || t.map?.[0] === 0) continue;
    const want = bare(t.type === 'fence' ? t.content : t.children.map((c) => (/break/.test(c.type) ? ' ' : c.content)).join(''));
    blocks++;
    const k = part === 'top' ? (now + then).indexOf(want) : (part === 'now' ? now : then).indexOf(want, at[part]); if (k >= 0 && part !== 'top') at[part] = k + want.length;
    if (k < 0) errors.push(`${code}: ${t.map ? `line ${t.map[0] + 1}` : 'a table cell'} of the source is not where it belongs on the page as written: ${t.content.slice(0, 90)}`);
  }
}
for (const [file, html] of pages) for (const m of html.matchAll(/data-ref="(K\w+) §/g)) {
  const before = text(html.slice(Math.max(0, m.index - 900), html.lastIndexOf('<a', m.index)).replace(/^[^<]*>/, '').replace(/<\/?(?:td|th|tr|li|p|h\d)\b[^>]*>/g, ' ¶ ')).replace(/\s+$/, '');
  // the text, the note and the address of the link agree
  const a = html.slice(html.lastIndexOf('<a', m.index), html.indexOf('</a>', m.index)); const [, to0, num] = a.match(/data-ref="(K\w+) §([\d.]+)"/); const shown = text(a).match(/^(?:(K[A-Z]+)\s*)?§([\d.]*\d)/); const [path, id] = a.match(/href="([^"]*)"/)[1].split('#');
  const target = path ? join(resolve(dirname(file), path), 'index.html') : file; const dir = relative(root, dirname(target)).split('/')[0].toUpperCase();
  const head = (pages.get(target) ?? '').match(new RegExp(`<h\\d id="${id.replace(/-[a-z]$/, (x) => (ids.get(target)?.has(id.slice(0, -2)) ? '' : x))}"[^>]*><span class="n">([\\d.]+)</span>`));
  if (!shown || shown[2] !== num || (shown[1] && shown[1] !== to0) || dir !== to0 || head?.[1] !== num) errors.push(`${relative(root, file)}: the link "${text(a)}" opens ${dir} ${head?.[1] ?? id}`);
  const c = text(a).match(/§[\d.]*\d([a-z])$/)?.[1] ?? html.slice(html.indexOf('</a>', m.index) + 4, html.indexOf('</a>', m.index) + 7).match(/^\(([a-z])\)/)?.[1]; if (c && !id.endsWith(`-${c}`) && ids.get(target)?.has(`${id.replace(/-[a-z]$/, '')}-${c}`)) errors.push(`${relative(root, file)}: "${text(a)}" opens another clause`);
  const by = before.match(/\b(KINP|KGP|KMI|KCB|KCS|KFT)$|\b([a-z-]+\.md)$/); refs++;
  const to = by && (by[1] ?? names[by[2]] ?? 'another document');
  if (by) after++;
  if (to && to !== m[1]) errors.push(`${relative(root, file)}: a § after ${by[0]} opens ${m[1]}: …${before.slice(-60)}`);
}
if (errors.length) { const seen = [...new Set(errors)]; console.error(seen.slice(0, 40).join('\n')); if (seen.length > 40) console.error(`and ${seen.length - 40} more`); console.error(`site: ${errors.length} problems`); process.exit(1); }
console.log(`site: OK, ${pages.size} pages and ${links} internal links; ${blocks} blocks of spec text match the source, ${refs} § links open the section they show, and the ${after} with a spec or file named before them open that one, nothing is loaded from another host`);
