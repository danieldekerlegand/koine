/** A small highlighter for the languages the specs quote. Returns escaped HTML. */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const COMMENT = { json: /\/\/[^\n]*|\/\*[\s\S]*?\*\//, prolog: /%[^\n]*/, turtle: /(?<=^|\s)#[^\n]*/, bash: /(?<=^|\s)#[^\n]*/ };
const ALIAS = { jsonc: 'json', json5: 'json', js: 'json', ts: 'json', ttl: 'turtle', trig: 'turtle', sh: 'bash', pl: 'prolog', python: 'bash', yaml: 'bash' };
export function highlight(code, lang = '') {
  const l = ALIAS[lang] ?? lang;
  if (!COMMENT[l]) return esc(code);
  const re = new RegExp(`(${COMMENT[l].source})|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*')(\\s*:(?!:))?|\\b(true|false|null)\\b|(-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b)`, 'gm');
  let out = ''; let at = 0; let m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(at, m.index)); at = re.lastIndex;
    if (m[1]) out += `<i class="c">${esc(m[1])}</i>`;
    else if (m[2]) out += `<i class="${m[3] && l === 'json' ? 'k' : 's'}">${esc(m[2])}</i>${m[3] ?? ''}`;
    else out += `<i class="l">${esc(m[0])}</i>`;
  }
  return out + esc(code.slice(at));
}
