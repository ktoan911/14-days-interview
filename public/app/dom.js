// Tiny DOM helpers. All text goes through textContent; the mini markdown
// renderer builds elements directly and never uses innerHTML, so content from
// the model or the learner can never inject markup or scripts.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'text') el.textContent = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// Inline: `code`, **bold**, *italic*, [text](https://url)
function inline(text) {
  const out = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\((https?:\/\/[^)\s]+)\))/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(h('code', {}, m[1].slice(1, -1)));
    else if (m[2]) out.push(h('strong', {}, m[2].slice(2, -2)));
    else if (m[3]) out.push(h('em', {}, m[3].slice(1, -1)));
    else if (m[4]) {
      const label = m[4].slice(1, m[4].indexOf(']'));
      out.push(h('a', { href: m[5], target: '_blank', rel: 'noopener noreferrer' }, label));
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Block markdown subset: paragraphs, fenced code, bullet/numbered lists, tables.
export function md(src) {
  const root = h('div', { class: 'md' });
  if (!src) return root;
  const lines = String(src).replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim();
      const buf = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i += 1;
      root.append(h('pre', { class: 'code-block', tabindex: '0', 'aria-label': lang ? `Đoạn ${lang}` : 'Đoạn code' }, h('code', {}, buf.join('\n'))));
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const row = (l) => l.trim().slice(1, -1).split('|').map((c) => c.trim());
      const head = row(line);
      i += 2;
      const body = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) body.push(row(lines[i++]));
      root.append(
        h('div', { class: 'table-wrap', tabindex: '0' },
          h('table', {}, h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, inline(c))))),
            h('tbody', {}, body.map((r) => h('tr', {}, r.map((c) => h('td', {}, inline(c)))))))),
      );
      continue;
    }
    const hm = line.match(/^(#{1,4})\s+(.*)$/);
    if (hm) {
      const level = Math.min(6, hm[1].length + 1); // "##" in lessons -> h3 inside the page
      root.append(h(`h${level}`, { class: 'md-h' }, inline(hm[2])));
      i += 1;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      root.append(h('blockquote', { class: 'md-quote' }, inline(buf.join(' '))));
      continue;
    }
    if (/^\s*- \[[ x]\] /.test(line)) {
      const ul = h('ul', { class: 'checklist' });
      while (i < lines.length && /^\s*- \[[ x]\] /.test(lines[i])) ul.append(h('li', {}, inline(lines[i++].replace(/^\s*- \[[ x]\] /, ''))));
      root.append(ul);
      continue;
    }
    if (/^\s*[-*] /.test(line)) {
      const ul = h('ul');
      while (i < lines.length && /^\s*[-*] /.test(lines[i])) ul.append(h('li', {}, inline(lines[i++].replace(/^\s*[-*] /, ''))));
      root.append(ul);
      continue;
    }
    if (/^\s*\d+\. /.test(line)) {
      const ol = h('ol');
      while (i < lines.length && /^\s*\d+\. /.test(lines[i])) ol.append(h('li', {}, inline(lines[i++].replace(/^\s*\d+\. /, ''))));
      root.append(ol);
      continue;
    }
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^```|^\s*[-*] |^\s*\d+\. |^\s*\||^#{1,4}\s|^>/.test(lines[i])) buf.push(lines[i++]);
    root.append(h('p', {}, inline(buf.join(' '))));
  }
  return root;
}

// Plain multi-line text (model output): keeps line breaks and inline code only.
export function plain(text) {
  const wrap = h('div', { class: 'plain' });
  for (const para of String(text || '').split(/\n{2,}/)) {
    if (!para.trim()) continue;
    if (/^```/.test(para.trim())) {
      wrap.append(h('pre', { class: 'code-block', tabindex: '0' }, h('code', {}, para.trim().replace(/^```\w*\n?|```$/g, ''))));
      continue;
    }
    const p = h('p');
    para.split('\n').forEach((ln, idx) => {
      if (idx) p.append(h('br'));
      append(p, inline(ln));
    });
    wrap.append(p);
  }
  return wrap;
}

export function fmtClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function fmtMinutes(ms) {
  return `${Math.round(ms / 60000)} phút`;
}

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const x = [...b].map((v) => v.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export function fmtDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

let toastTimer = null;
export function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}
