// Non-desktop PBQ interactions: matching, ordering, decision trees and structured forms.
// Each factory returns { el, evaluate() } and keeps its answers in memory only.
import { h, clear, shuffle } from '../lib/dom.js';
import { PASS_MARK, scoreOrder } from './rules.js';

export const result = (percent, checks, penalties = []) => ({ percent, passed: percent >= PASS_MARK && !penalties.some(p => p.critical), checks, penalties });

/* ---------- matching ---------- */

export function matchWidget(scenario) {
  const answers = {};           // item index -> target id
  const order = shuffle(scenario.items.map((_, i) => i));
  let selected = null;
  let graded = false;
  const el = h('div', { class: 'match' });
  const label = id => scenario.targets.find(t => t.id === id).label;

  function place(item, target, focus) {
    if (item === null) return;
    if (target) answers[item] = target; else delete answers[item];
    selected = null;
    graded = false;
    render(focus);
  }

  const tile = i => h('button', {
    type: 'button',
    class: `tile ${graded ? (answers[i] === scenario.items[i].target ? 'ok' : 'bad') : ''}`,
    draggable: 'true',
    'data-item': i,
    'data-k': `tile-${i}`,
    'aria-pressed': String(selected === i),
    onclick: e => { e.stopPropagation(); selected = selected === i ? null : i; render(`tile-${i}`); },
    ondragstart: e => { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; }
  }, graded ? (answers[i] === scenario.items[i].target ? '✓ ' : '✗ ') : '', scenario.items[i].text);

  const dropZone = (node, target) => {
    node.addEventListener('dragover', e => { e.preventDefault(); node.classList.add('over'); });
    node.addEventListener('dragleave', () => node.classList.remove('over'));
    node.addEventListener('drop', e => {
      e.preventDefault();
      node.classList.remove('over');
      const i = Number(e.dataTransfer.getData('text/plain'));
      if (Number.isInteger(i) && scenario.items[i]) place(i, target, `tile-${i}`);
    });
    return node;
  };

  function render(focus) {
    const unplaced = order.filter(i => !answers[i]);
    clear(el);
    el.append(
      h('p', { class: 'dim' }, 'Select an item, then choose where it belongs. You can also drag and drop.'),
      dropZone(h('div', { class: 'pool', 'aria-label': 'Items to place' },
        unplaced.length ? unplaced.map(tile) : h('span', { class: 'dim' }, 'All items placed.'),
        selected !== null && answers[selected] ? h('button', { type: 'button', class: 'btn small', 'data-k': 'unplace', onclick: () => place(selected, null, `tile-${selected}`) }, 'Return selected item here') : null
      ), null),
      h('div', { class: 'targets' }, scenario.targets.map(t => dropZone(h('div', { class: 'target', 'data-target': t.id },
        h('button', { type: 'button', class: 'place', 'data-k': `target-${t.id}`, disabled: selected === null, 'aria-label': `Place selected item in ${t.label}`, onclick: () => { const item = selected; const next = order.find(j => j !== item && !answers[j]); place(item, t.id, `tile-${next ?? item}`); } }, t.label),
        h('div', { class: 'target-items' }, order.filter(i => answers[i] === t.id).map(tile))), t.id)))
    );
    if (focus) el.querySelector(`[data-k="${focus}"]`)?.focus({ preventScroll: true });
  }
  render();

  return {
    el,
    evaluate() {
      graded = true;
      render();
      const checks = scenario.items.map((item, i) => ({
        label: `${item.text} → ${label(item.target)}`,
        passed: answers[i] === item.target,
        detail: answers[i] && answers[i] !== item.target ? `You chose ${label(answers[i])}.` : answers[i] ? '' : 'Not placed.'
      }));
      return result(Math.round((100 * checks.filter(c => c.passed).length) / checks.length), checks);
    }
  };
}

/* ---------- ordering ---------- */

export function orderWidget(scenario) {
  const correct = scenario.items.map((_, i) => i);
  let answer = shuffle(correct);
  while (scoreOrder(answer, correct) > 60) answer = shuffle(correct);
  const el = h('ol', { class: 'order', 'aria-label': 'Steps in your order' });

  function move(from, to, focus) {
    if (to < 0 || to >= answer.length || from === to) return;
    const [item] = answer.splice(from, 1);
    answer.splice(to, 0, item);
    render(focus);
  }

  function render(focus) {
    clear(el);
    answer.forEach((item, pos) => {
      const text = scenario.items[item];
      const li = h('li', {
        draggable: 'true',
        'data-item': item,
        ondragstart: e => { e.dataTransfer.setData('text/plain', String(pos)); e.dataTransfer.effectAllowed = 'move'; },
        ondragover: e => { e.preventDefault(); li.classList.add('over'); },
        ondragleave: () => li.classList.remove('over'),
        ondrop: e => { e.preventDefault(); move(Number(e.dataTransfer.getData('text/plain')), pos); }
      },
      h('span', { class: 'n' }, String(pos + 1)),
      h('span', { class: 't' }, text),
      h('button', { type: 'button', class: 'btn small', 'data-k': `up-${item}`, disabled: pos === 0, 'aria-label': `Move up: ${text}`, onclick: () => move(pos, pos - 1, pos - 1 === 0 ? `down-${item}` : `up-${item}`) }, '↑'),
      h('button', { type: 'button', class: 'btn small', 'data-k': `down-${item}`, disabled: pos === answer.length - 1, 'aria-label': `Move down: ${text}`, onclick: () => move(pos, pos + 1, pos + 1 === answer.length - 1 ? `up-${item}` : `down-${item}`) }, '↓'));
      el.append(li);
    });
    if (focus) el.querySelector(`[data-k="${focus}"]`)?.focus({ preventScroll: true });
  }
  render();

  return {
    el,
    evaluate() {
      const checks = scenario.items.map((text, i) => ({ label: `${i + 1}. ${text}`, passed: answer[i] === i }));
      return result(scoreOrder(answer, correct), checks);
    }
  };
}

/* ---------- decision tree ---------- */

export function treeWidget(scenario) {
  let node = 'start';
  let mistakes = 0;
  let correct = 0;
  const trail = [];
  const tried = new Set();
  let feedback = null;
  const el = h('div', { class: 'stack' });

  let total = 0;
  for (let id = 'start'; scenario.nodes[id] && !scenario.nodes[id].end; id = scenario.nodes[id].choices.find(c => c.good).next) total++;

  function choosePath(choice, index) {
    if (choice.good) {
      correct++;
      trail.push({ question: scenario.nodes[node].text, answer: choice.text });
      feedback = { good: true, text: choice.feedback };
      node = choice.next;
      tried.clear();
    } else {
      mistakes++;
      tried.add(index);
      feedback = { good: false, text: choice.feedback };
    }
    render(true);
  }

  function render(focus) {
    const current = scenario.nodes[node];
    const choices = current.end ? [] : shuffledFor(node, current.choices);
    clear(el);
    el.append(...[
      trail.length ? h('ol', { class: 'dim' }, trail.map(t => h('li', {}, t.answer))) : null,
      feedback ? h('div', { class: `callout ${feedback.good ? 'ok' : 'bad'}`, role: 'status' }, feedback.good ? '✓ ' : '✗ ', feedback.text) : null,
      h('p', { class: 'q-text tree-question', tabindex: '-1' }, current.text),
      current.end
        ? h('p', { class: 'dim' }, `Path complete. Wrong turns: ${mistakes}. Submit for scoring.`)
        : h('div', { class: 'stack' }, choices.map(([choice, i]) => h('button', { type: 'button', class: 'btn', disabled: tried.has(i), 'data-good': choice.good ? '1' : '0', onclick: () => choosePath(choice, i) }, choice.text)))
    ].filter(Boolean));
    if (focus) el.querySelector('.tree-question')?.focus({ preventScroll: true });
  }

  const orderCache = {};
  const shuffledFor = (id, choices) => (orderCache[id] ??= shuffle(choices.map((c, i) => [c, i])));
  render();

  return {
    el,
    evaluate() {
      const done = Boolean(scenario.nodes[node].end);
      const percent = total ? Math.round((100 * correct) / (total + mistakes)) : 0;
      const checks = [
        { label: 'Reached a resolution', passed: done },
        { label: `Correct decisions: ${correct} of ${total}`, passed: correct === total },
        { label: `Wrong turns: ${mistakes}`, passed: done && mistakes === 0 }
      ];
      return result(percent, checks);
    }
  };
}

/* ---------- forms ---------- */

export function gradeField(field, value) {
  if (field.type === 'checks') {
    const picked = value || [];
    const good = picked.filter(v => field.answer.includes(v)).length;
    const wrong = picked.length - good;
    return { share: Math.max(0, (good - wrong) / field.answer.length), banned: false };
  }
  if (field.type === 'textarea' || field.type === 'text') {
    const text = String(value || '').toLowerCase();
    const found = field.keywords.filter(group => group.some(k => text.includes(k))).length;
    const banned = (field.banned || []).some(re => new RegExp(re, 'i').test(text));
    const long = text.trim().split(/\s+/).length >= (field.minWords || 1);
    return { share: banned ? 0 : (long ? found / field.keywords.length : Math.min(0.5, found / field.keywords.length)), banned };
  }
  if (field.type === 'number') {
    const n = Number(String(value ?? '').replace(/[$,%\s]/g, ''));
    return { share: String(value ?? '').trim() && Math.abs(n - field.answer) <= (field.tolerance || 0) ? 1 : 0, banned: false };
  }
  return { share: value === field.answer ? 1 : 0, banned: false };
}

export function formWidget(scenario) {
  const values = {};
  const el = h('form', { class: 'stack', onsubmit: e => e.preventDefault() });
  for (const f of scenario.fields) {
    const id = `f-${f.id}`;
    let control;
    if (f.type === 'select') {
      control = h('select', { id, 'data-field': f.id, onchange: e => { values[f.id] = e.target.value; } },
        h('option', { value: '' }, 'Choose…'), shuffle(f.options).map(o => h('option', { value: o }, o)));
    } else if (f.type === 'checks') {
      values[f.id] = [];
      control = h('div', { id, 'data-field': f.id }, shuffle(f.options).map(o => h('label', { class: 'check' },
        h('input', { type: 'checkbox', value: o, onchange: e => { values[f.id] = e.target.checked ? [...values[f.id], o] : values[f.id].filter(x => x !== o); } }),
        h('span', {}, o))));
    } else if (f.type === 'number') {
      control = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-field': f.id, oninput: e => { values[f.id] = e.target.value; } });
    } else {
      control = h('textarea', { id, 'data-field': f.id, rows: f.type === 'textarea' ? '4' : '2', maxlength: '600', oninput: e => { values[f.id] = e.target.value; } });
    }
    el.append(h('fieldset', {}, h('legend', {}, f.label), f.help ? h('p', { class: 'dim' }, f.help) : null,
      f.type === 'checks' ? control : h('label', { for: id }, h('span', { class: 'sr-only' }, f.label)), f.type === 'checks' ? null : control));
  }

  return {
    el,
    evaluate() {
      let sum = 0;
      const penalties = [];
      const checks = scenario.fields.map(f => {
        const { share, banned } = gradeField(f, values[f.id]);
        sum += share;
        if (banned) penalties.push({ label: f.bannedMessage || `${f.label}: contains something that must not be written there.`, critical: true });
        return { label: f.label, passed: share === 1, detail: share === 1 ? '' : f.feedback };
      });
      let percent = Math.round((100 * sum) / scenario.fields.length);
      if (penalties.length) percent = Math.min(percent, 50);
      return result(percent, checks, penalties);
    }
  };
}
