// Small helpers for building the interface. Text always goes in through
// textContent (or esc()), never raw, so names the player types stay text.
export const $ = (id) => document.getElementById(id);

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// h('div.card', { onclick, title }, child, 'text', [more]) -> HTMLElement
export function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) {
    kids.unshift(props);
    props = null;
  }
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'class') el.className += ` ${v}`;
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
// Appends children the way h() does: arrays are flattened, null and false skipped.
export function put(el, ...kids) {
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

export const fmt = (n) => Math.round(n).toLocaleString('en-GB');
export const pct = (v) => `${(v * 100).toFixed(1)}%`;

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// A filled bar: h('div.bar') with an inner fill.
export function bar(cls, frac, color) {
  return h(`div.bar.${cls}`, h('i', { style: { width: `${Math.max(0, Math.min(1, frac)) * 100}%`, background: color || '' } }));
}
