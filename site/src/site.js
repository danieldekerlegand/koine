(() => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.body.dataset.root || './';
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const load = (name, key) => (window[key] ? Promise.resolve(window[key]) : (load[key] ??= new Promise((ok, no) => {
    document.head.append(el('script', { src: `${root}assets/${name}`, onload: () => ok(window[key]), onerror: no }));
  })));

  // light and dark
  $('[data-theme-toggle]').addEventListener('click', () => {
    const h = document.documentElement; const dark = h.dataset.theme ? h.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    h.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('koine-theme', h.dataset.theme); } catch { /* private window */ }
  });

  // search
  const dlg = $('dialog.search'); const input = $('input', dlg); const hits = $('#hits'); let index = []; let sel = 0;
  const open = async () => { if (dlg.open) return; dlg.showModal(); input.select(); index = await load('search.js', 'KOINE_SEARCH'); run(); };
  $('[data-find]').addEventListener('click', open);
  addEventListener('keydown', (e) => {
    if ((e.key === '/' && !e.target.closest?.('input,textarea,select')) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); open(); }
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  const START = ['KINP 3.5', 'KGP 3.1', 'KMI 7.1', 'KCB 4.7', 'KCS 5.1', 'KFT 3.1'];
  function find(q) {
    const words = q.toLowerCase().replace(/(\d)\(([a-z])\)/g, '$1$2').replace(/[§"“”]/g, ' ').replace(/\b(kinp|kgp|kmi|kcb|kcs|kft)(?=\d)/g, '$1 ').split(/\s+/).filter(Boolean);
    if (!words.length) return START.map((s) => { const [k, n] = s.split(' '); return index.find((x) => x.k === k && x.n === n); }).filter(Boolean).map((x) => ({ x, words }));
    const code = words.find((w) => /^(kinp|kgp|kmi|kcb|kcs|kft)$/.test(w)); const num = words.find((w) => /^\d+(\.\d+)*[a-z]?$/.test(w))?.replace(/[a-z]$/, '');
    const letter = words.find((w) => /^\d+(\.\d+)+[a-z]$/.test(w))?.slice(-1);
    const rest = words.filter((w) => w !== code && !(num && w.replace(/[a-z]$/, '') === num));
    const out = [];
    for (const x of index) {
      if (code && x.k.toLowerCase() !== code) continue;
      let score = code ? 5 : 0;
      if (num) { if (x.n === num) score += 100 + (letter && new RegExp(`(^|\\s)(\\(${letter}\\)|${letter}\\. )`).test(x.x) ? 20 : 0); else if (x.n.startsWith(`${num}.`)) score += 40; else if (!`${x.t} ${x.x}`.includes(num)) continue; }
      const dense = Math.min(1, 3000 / (x.x.length + 1)); const t = x.t.toLowerCase(); const b = x.x.toLowerCase(); let ok = true;
      for (const w of rest) {
        if (t === w) score += 60; else if (new RegExp(`(^|[^a-z0-9])${w.replace(/[^\w]/g, '\\$&')}`).test(t)) score += 30; else if (t.includes(w)) score += 14;
        else { const s = w.length > 4 ? w.replace(/s$/, '') : w; const c = (b.match(new RegExp(`(^|[^a-z0-9])${s.replace(/[^\w]/g, '\\$&')}`, 'g')) ?? []).length || (w.length > 3 && b.includes(w) ? 0.5 : 0); if (!c) { ok = false; break; } score += Math.min(c, 8) * dense; }
      }
      const phrase = rest.join(' '); if (ok && rest.length > 1) score += (t.replace(/[^a-z0-9]+/g, ' ').includes(phrase) ? 40 : 0) + Math.min(b.replace(/[^a-z0-9]+/g, ' ').split(phrase).length - 1, 10) * 3 * dense;
      if (ok) { if (x.n) score += 14; out.push({ x, score, words: rest }); }
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 30);
  }
  function mark(text, words) {
    const f = document.createDocumentFragment(); if (!words.length) { f.append(text); return f; }
    const re = new RegExp(`(${words.map((w) => w.replace(/[^\w]/g, '\\$&')).join('|')})`, 'ig');
    text.split(re).forEach((p, i) => f.append(i % 2 ? el('mark', {}, p) : p)); return f;
  }
  function run() {
    sel = 0; const found = find(input.value); hits.replaceChildren();
    if (!found.length) { hits.append(el('p', {}, index.length ? 'Nothing matches. Try one word, or a spec and a section number.' : 'Loading…')); input.removeAttribute('aria-activedescendant'); return; }
    found.forEach(({ x, words }, i) => {
      const at = words.length ? Math.max(0, x.x.toLowerCase().indexOf(words[0]) - 50) : 0;
      let snip = x.x.slice(at, at + 150); if (at) snip = `…${snip.replace(/^\S*\s/, '')}`; if (at + 150 < x.x.length) snip = `${snip.replace(/\s\S*$/, '').replace(/[\s—∪,;:({\[-]+$/, '')}…`;
      const a = el('a', { href: root + x.u, id: `hit-${i}`, className: `x-${x.k.toLowerCase()}`, tabIndex: -1 }, el('b', {}, x.n ? `${x.k} §${x.n}` : x.k), el('span', {}, mark(x.t.replace(/(\w)'(?=\w)/g, '$1’'), words)), el('small', {}, mark(snip.replace(/(\w)'(?=\w)/g, '$1’').replace(/^…[^.]{0,60}: (?=[A-Z][a-z]*: )/, '…'), words)));
      a.setAttribute('role', 'option'); a.addEventListener('mousemove', () => pick(i)); a.addEventListener('click', () => dlg.close()); hits.append(a);
    });
    hits.append(el('p', { className: 'end' }, `${found.length === 1 ? 'One match' : `${found.length} best matches`}. Arrow keys to move, Enter to open.`)); pick(0);
  }
  function pick(i, scroll) {
    const all = $$('a', hits); if (!all.length) return; sel = (i + all.length) % all.length;
    all.forEach((a, k) => a.setAttribute('aria-selected', k === sel)); input.setAttribute('aria-activedescendant', `hit-${sel}`);
    if (scroll) all[sel].scrollIntoView({ block: 'nearest' });
  }
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); dlg.close(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick(sel + (e.key === 'ArrowDown' ? 1 : -1), true); }
    if (e.key === 'Enter') { e.preventDefault(); $$('a', hits)[sel]?.click(); }
  });

  // table of contents: closed on small screens, and following the reader on large ones
  const toc = $('.toc'); if (toc && matchMedia('(max-width: 62rem)').matches) toc.open = false;
  const links = new Map($$('.toc a').map((a) => [a.hash.slice(1), a]));
  const heads = $$('.prose :is(h2,h3,h4)[id]').filter((h) => links.has(h.id) || h.tagName === 'H4');
  const data = $('#rail-data') && JSON.parse($('#rail-data').textContent); let now = null;
  const line = 20 + parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop || 110);
  function spy() {
    let cur = data || document.querySelector('.with-eg,.wide-reg') || heads[0]?.getBoundingClientRect().top < line ? heads[0] : null; for (const h of heads) { if (h.getBoundingClientRect().top < line) cur = h; else break; }
    if (cur === now) return; now = cur;
    links.forEach((a) => { a.classList.remove('on'); a.removeAttribute('aria-current'); });
    if (!cur) return;
    let on = cur; while (on && !links.has(on.id)) on = heads[heads.indexOf(on) - 1];
    const a = on && links.get(on.id); const side = $('.side');
    if (a) { a.classList.add('on'); a.setAttribute('aria-current', 'true'); if (side.scrollHeight > side.clientHeight) { const r = a.getBoundingClientRect(); const s = side.getBoundingClientRect(); if (r.top < s.top + 40 || r.bottom > s.bottom - 40) side.scrollTop += r.top - s.top - s.height / 2; } }
    if (data) rail(cur);
    if (here) $('span', here).textContent = $('.n', cur) ? `§${$('.n', cur).textContent}` : '';
  }
  const here = $('[data-here]');
  if (here) here.addEventListener('click', () => { toc.open = true; toc.scrollIntoView({ block: 'center' }); (toc.querySelector('.on') ?? $('summary', toc)).focus({ preventScroll: true }); });
  function rail(h) {
    const n = $('.n', h)?.textContent; $('[data-rail-title]').textContent = n ? `${document.title.slice(0, 4).trim()} §${n}` : h.firstChild.textContent;
    const box = $('[data-rail]'); const cites = data.backlinks[h.id] ?? [];
    const copy = el('button', { type: 'button' }, 'Copy link to this section');
    copy.addEventListener('click', () => navigator.clipboard?.writeText(location.href.replace(/#.*|$/, `#${h.id}`)).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy link to this section'; }, 1500); }));
    const ul = el('ul', {}, el('li', {}, copy)); if (data.lines[h.id]) ul.append(el('li', {}, el('a', { href: `${data.file}#L${data.lines[h.id]}`, className: 'out' }, 'Read the source')));
    box.replaceChildren(ul);
    if (cites.length) {
      const few = (list) => list.map(([u, l]) => el('li', {}, el('a', { href: root + u, className: /^K[A-Z]+: \d/.test(l) ? `x-${l.slice(0, 4).trim().replace(':', '').toLowerCase()}` : '' }, (l = l.replace(/^(K[A-Z]+): (\d[\d.]*?)\.? /, '$1 §$2 ')).length > 70 ? `${l.slice(0, 68).replace(/\s\S*$/, '')}…` : l)));
      const list = el('ul', {}, ...few(cites.slice(0, 7))); box.append(el('h3', {}, `Cited from ${cites.length} ${cites.length === 1 ? 'place' : 'places'}`), list);
      if (cites.length > 7) { const all = el('button', { type: 'button' }, `Show all ${cites.length}`); all.addEventListener('click', () => { list.append(...few(cites.slice(7))); all.remove(); }); box.append(el('p', {}, all)); }
    } else box.append(el('p', {}, 'No other clause or document here cites this section.'));
  }
  if (heads.length) { let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; spy(); if (here) here.hidden = toc.getBoundingClientRect().bottom > 80; }); } }, { passive: true }); spy(); }
  $$('.prose :is(h2,h3,h4)[id]').forEach((h) => { const a = el('a', { href: `#${h.id}`, className: 'anchor' }, '#'); a.setAttribute('aria-label', `Link to ${h.textContent.trim()}`); h.append(a); });
  $$('.code').forEach((c) => { if (!navigator.clipboard) return; const b = el('button', { type: 'button' }, 'Copy'); b.addEventListener('click', () => navigator.clipboard.writeText($('pre', c).innerText).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1500); })); c.append(b); });

  // only what binds
  const must = $('[data-must]'); must?.addEventListener('click', () => { const on = $('article').classList.toggle('binds'); must.setAttribute('aria-pressed', on); });

  // a cross-reference shows what it points at
  let peek; let timer;
  const hide = () => { clearTimeout(timer); peek?.remove(); peek = null; };
  const show = async (a) => {
    const refs = await load('refs.js', 'KOINE_REFS'); const r = refs[a.dataset.ref]; if (!r || !(a.matches(':hover') || a.matches(':focus-visible'))) return; hide();
    peek = el('div', { className: 'peek' }, el('small', {}, a.dataset.ref), el('b', {}, r[0]), r[1]); peek.setAttribute('aria-hidden', 'true'); document.body.append(peek);
    const b = a.getBoundingClientRect(); const p = peek.getBoundingClientRect();
    peek.style.left = `${Math.max(16, Math.min(b.left, innerWidth - p.width - 16))}px`; peek.style.top = `${b.bottom + p.height + 12 > innerHeight ? b.top - p.height - 8 : b.bottom + 8}px`;
  };
  document.addEventListener('mouseover', (e) => { const a = e.target.closest?.('a[data-ref]'); if (a) { clearTimeout(timer); timer = setTimeout(() => show(a), 160); } else hide(); });
  document.addEventListener('focusin', (e) => { const a = e.target.closest?.('a[data-ref]'); if (a) show(a); else hide(); });
  addEventListener('scroll', hide, { passive: true }); addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });

  // tabs on the front page
  const tabs = $$('[role=tab]');
  const choose = (t) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(`#${x.getAttribute('aria-controls')}`).hidden = !on; });
  tabs.forEach((t, i) => { t.addEventListener('click', () => choose(t)); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; choose(n); n.focus(); } }); });

  // the registry filter
  const rf = $('#rf'); rf?.addEventListener('input', () => {
    const w = rf.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    $$('.relrow').forEach((r) => { const ok = w.every((x) => r.dataset.text.includes(x)); r.hidden = !ok; n += ok; });
    $$('.rels').forEach((s) => { s.hidden = !$$('.relrow', s).some((r) => !r.hidden); }); $('.filter output').textContent = n === 1 ? '1 relation' : `${n} relations`;
  });

  // change one thing in a claim, and watch its id
  const conv = $('.conv[data-claim]');
  if (conv && window.crypto?.subtle) {
    const base = JSON.parse(conv.dataset.claim); const card = $$('.card', conv)[1]; const one = $('.one', conv);
    const cell = (k) => $(`[data-f=${k}] dd`, card); const was = Object.fromEntries($$('[data-f]', card).map((d) => [d.dataset.f, $('dd', d).textContent])); const name = $('p', one).textContent; const code = $('code', one).innerHTML;
    const box = el('div'); const wrap = el('div', { className: 'try' }, el('p', {}, 'Change one thing in the second record'), box);
    const say = $('p', one); say.setAttribute('role', 'status');
    base.tries.forEach(([label, field, shown, change], i) => {
      const b = el('button', { type: 'button' }, label); b.setAttribute('aria-pressed', i === 0);
      b.addEventListener('click', async () => {
        $$('button', box).forEach((x) => x.setAttribute('aria-pressed', x === b));
        for (const k in was) cell(k).textContent = was[k];
        if (field) cell(field).replaceChildren(el('mark', {}, shown));
        const c = { ...base.claim, ...change }; const text = `${c.world}|${c.relation}(${c.subject},${c.object})`;
        const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((x) => x.toString(16).padStart(2, '0')).join('');
        const other = hex !== base.hash; conv.classList.toggle('split-id', other);
        say.textContent = other ? 'Another claim, so another id' : field ? `Still ${name}` : name.replace(/^\w/, (x) => x);
        if (other) $('code', one).textContent = `sha256-${hex}`; else $('code', one).innerHTML = code;
      });
      box.append(b);
    });
    conv.append(wrap);
  }
})();

document.querySelector('[data-copy]')?.addEventListener('click', (e) => navigator.clipboard?.writeText(JSON.stringify(JSON.parse(document.getElementById('eg-data').textContent), null, 2)).then(() => { e.target.textContent = 'Copied'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1500); }));
