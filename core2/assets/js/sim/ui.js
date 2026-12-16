// Form controls shared by the simulated apps. Every control gets a data-k key so focus
// can be restored after the window is redrawn, and typed drafts survive the redraw.
import { h } from '../lib/dom.js';

export function button(ctx, key, label, onClick, { variant = '', disabled = false, pressed, title, small = true } = {}) {
  return h('button', {
    type: 'button',
    class: `btn ${small ? 'small' : ''} ${variant}`.trim(),
    'data-k': key,
    disabled,
    title,
    'aria-pressed': pressed === undefined ? false : String(pressed),
    onclick: () => ctx.act(onClick)
  }, label);
}

export function toggle(ctx, key, label, checked, onChange, { disabled = false } = {}) {
  return h('label', { class: 'check' },
    h('input', { type: 'checkbox', 'data-k': key, checked, disabled, onchange: e => ctx.act(() => onChange(e.target.checked)) }),
    h('span', {}, label));
}

export function choose(ctx, key, label, options, value, onChange, { disabled = false, inline = false } = {}) {
  const select = h('select', { 'data-k': key, disabled, onchange: e => ctx.act(() => onChange(e.target.value)), value: String(value ?? '') },
    options.map(o => (Array.isArray(o) ? h('option', { value: o[0] }, o[1]) : h('option', { value: o }, o))));
  select.value = String(value ?? '');
  return inline
    ? h('label', {}, h('span', { class: 'sr-only' }, label), select)
    : h('label', { class: 'row' }, h('span', {}, label), select);
}

// A text box whose value is kept as a draft until a button applies it.
export function field(ctx, key, label, initial = '', { type = 'text', disabled = false, width, placeholder } = {}) {
  if (ctx.ui.drafts[key] === undefined) ctx.ui.drafts[key] = String(initial ?? '');
  const input = h('input', {
    type,
    'data-k': key,
    disabled,
    placeholder,
    autocomplete: 'off',
    value: ctx.ui.drafts[key],
    style: width ? `width:${width}` : false,
    oninput: e => { ctx.ui.drafts[key] = e.target.value; }
  });
  return h('label', { class: 'row' }, h('span', {}, label), input);
}

export const draft = (ctx, key) => (ctx.ui.drafts[key] ?? '').trim();
export const forget = (ctx, ...keys) => keys.forEach(k => delete ctx.ui.drafts[k]);

export function table(headings, rows, label) {
  return h('div', { class: 'table-wrap' },
    h('table', { 'aria-label': label },
      h('thead', {}, h('tr', {}, headings.map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, rows.map(cells => h('tr', {}, cells.map(c => h('td', {}, c)))))));
}

// A selectable row name used in list views.
export function pick(ctx, group, id, label) {
  return button(ctx, `pick-${group}-${id}`, label, () => { ctx.ui[group] = id; }, { pressed: ctx.ui[group] === id });
}

export function tabs(ctx, group, names) {
  if (!names.includes(ctx.ui[group])) ctx.ui[group] = names[0];
  return h('div', { class: 'app-tabs', role: 'group' },
    names.map(n => button(ctx, `tab-${group}-${n}`, n, () => { ctx.ui[group] = n; }, { pressed: ctx.ui[group] === n })));
}

export const note = (text, kind = 'info') => h('div', { class: `callout ${kind}`, role: 'status' }, text);
