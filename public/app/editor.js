// A small accessible Python editor built on <textarea>:
// - Tab / Shift+Tab indent and dedent (4 spaces); Enter keeps indentation and
//   adds a level after a line ending with ":".
// - Escape releases the Tab key so keyboard users can leave the editor
//   (Tab then moves focus normally until the editor is focused again).
// - Line numbers are a separate aria-hidden column.
import { h } from './dom.js';

const INDENT = '    ';

export function createCodeEditor({ id, label, value = '', onInput }) {
  const gutter = h('div', { class: 'gutter', 'aria-hidden': 'true' });
  const ta = h('textarea', {
    id,
    class: 'code-input',
    spellcheck: 'false',
    autocapitalize: 'off',
    autocomplete: 'off',
    autocorrect: 'off',
    wrap: 'off',
    rows: '14',
    'aria-describedby': `${id}-help`,
  });
  ta.value = value;
  const help = h('p', { id: `${id}-help`, class: 'help' }, 'Tab thụt lề 4 dấu cách. Nhấn Esc rồi Tab để rời trình soạn thảo.');
  const wrap = h('div', { class: 'editor' }, gutter, ta);
  let tabReleased = false;

  function renderGutter() {
    const n = ta.value.split('\n').length;
    if (gutter.childElementCount === n) return;
    gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
  }
  function syncScroll() {
    gutter.scrollTop = ta.scrollTop;
  }
  function replaceSelection(start, end, text, selStart, selEnd) {
    ta.setRangeText(text, start, end, 'end');
    if (selStart !== undefined) ta.setSelectionRange(selStart, selEnd ?? selStart);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      tabReleased = true;
      return;
    }
    if (e.key === 'Tab' && !tabReleased && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const { selectionStart: s, selectionEnd: en, value: v } = ta;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      if (s === en && !e.shiftKey) {
        replaceSelection(s, en, INDENT);
        return;
      }
      const blockEnd = v.indexOf('\n', en - (en > s && v[en - 1] === '\n' ? 1 : 0));
      const end = blockEnd === -1 ? v.length : blockEnd;
      const lines = v.slice(lineStart, end).split('\n');
      const changed = e.shiftKey ? lines.map((l) => l.replace(/^ {1,4}/, '')) : lines.map((l) => INDENT + l);
      const text = changed.join('\n');
      replaceSelection(lineStart, end, text, lineStart, lineStart + text.length);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.isComposing) {
      const { selectionStart: s, selectionEnd: en, value: v } = ta;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const line = v.slice(lineStart, s);
      const indent = (line.match(/^ */) || [''])[0];
      const extra = /:\s*(#.*)?$/.test(line) ? INDENT : '';
      if (indent || extra) {
        e.preventDefault();
        replaceSelection(s, en, `\n${indent}${extra}`);
      }
    }
  });
  ta.addEventListener('focus', () => {
    tabReleased = false;
  });
  ta.addEventListener('input', () => {
    renderGutter();
    onInput?.(ta.value);
  });
  ta.addEventListener('scroll', syncScroll);
  renderGutter();

  const labelEl = h('label', { for: id, class: 'field-label' }, label);
  return {
    element: h('div', { class: 'field' }, labelEl, wrap, help),
    textarea: ta,
    get value() {
      return ta.value;
    },
    set value(v) {
      ta.value = v;
      renderGutter();
    },
  };
}

export function createTextAnswer({ id, label, value = '', placeholder = '', rows = 7, onInput, describedBy }) {
  const ta = h('textarea', { id, class: 'text-input', rows: String(rows), placeholder, lang: 'en', spellcheck: 'true', 'aria-describedby': describedBy || null });
  ta.value = value;
  ta.addEventListener('input', () => onInput?.(ta.value));
  return {
    element: h('div', { class: 'field' }, h('label', { for: id, class: 'field-label' }, label), ta),
    textarea: ta,
    get value() {
      return ta.value;
    },
    set value(v) {
      ta.value = v;
    },
  };
}
