// Checks the built site: every internal link and anchor resolves, nothing is fetched from another host,
// ids are unique, and every page has a title, a description and one h1. Run `npm run build` first.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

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
for (const f of files.filter((x) => x.endsWith('.css'))) {
  for (const [, url] of readFileSync(f, 'utf8').matchAll(/url\(["']?([^"')]+)/g)) {
    if (/^(?:https?:)?\/\//.test(url)) errors.push(`${relative(root, f)}: loads ${url}`);
    else if (!url.startsWith('data:') && !existsSync(resolve(dirname(f), url))) errors.push(`${relative(root, f)}: missing ${url}`);
  }
}
if (errors.length) { const seen = [...new Set(errors)]; console.error(seen.slice(0, 40).join('\n')); if (seen.length > 40) console.error(`and ${seen.length - 40} more`); console.error(`site: ${errors.length} problems`); process.exit(1); }
console.log(`site: OK, ${pages.size} pages and ${links} internal links; nothing is loaded from another host`);
