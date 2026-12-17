// Security+ simulations: log analysis and a firewall rule editor. They work only on the
// invented data in a scenario; nothing is scanned, sent or changed.
import { h, clear } from '../lib/dom.js';
import { formWidget, result } from './widgets.js';

/* ---------- log analysis: flag the events that matter, then answer questions ---------- */

export function logsWidget(scenario) {
  const flagged = new Set();
  let filter = '';
  const questions = scenario.fields?.length ? formWidget(scenario) : null;
  const body = h('tbody');
  const count = h('p', { class: 'dim', role: 'status' });

  function draw() {
    clear(body);
    let shown = 0;
    scenario.logs.forEach((row, i) => {
      if (filter && !row.cells.join(' ').toLowerCase().includes(filter)) return;
      shown++;
      const tr = h('tr', { class: flagged.has(i) ? 'flagged' : '' },
        h('td', {}, h('input', { type: 'checkbox', 'data-log': i, checked: flagged.has(i), 'aria-label': `Flag event ${i + 1}: ${row.cells.join(', ')}`, onchange: e => {
          if (e.target.checked) flagged.add(i); else flagged.delete(i);
          tr.classList.toggle('flagged', e.target.checked);
          label(shown);
        } })),
        row.cells.map(c => h('td', {}, c)));
      body.append(tr);
    });
    label(shown);
  }
  const label = shown => { count.textContent = `${shown} of ${scenario.logs.length} events shown · ${flagged.size} flagged`; };
  draw();

  const el = h('div', { class: 'stack' },
    h('div', { class: 'card' },
      h('div', { class: 'row' }, h('input', { type: 'search', placeholder: 'Filter events…', 'aria-label': 'Filter events', oninput: e => { filter = e.target.value.trim().toLowerCase(); draw(); } })),
      count,
      h('div', { class: 'table-wrap' }, h('table', { class: 'log-table', 'aria-label': 'Events' },
        h('thead', {}, h('tr', {}, ['Flag', ...scenario.columns].map(c => h('th', { scope: 'col' }, c)))), body))),
    questions?.el);

  return {
    el,
    evaluate() {
      const wanted = scenario.logs.map((r, i) => (r.flag ? i : -1)).filter(i => i >= 0);
      const good = wanted.filter(i => flagged.has(i)).length;
      const wrong = flagged.size - good;
      const share = Math.max(0, (good - wrong) / wanted.length);
      const checks = [{ label: `Flagged the events that matter: ${good} of ${wanted.length}`, passed: share === 1, detail: wrong ? `${wrong} harmless event${wrong === 1 ? ' was' : 's were'} flagged too.` : '' }];
      if (!questions) return result(Math.round(100 * share), checks);
      const answers = questions.evaluate();
      return result(Math.round(40 * share + 0.6 * answers.percent), [...checks, ...answers.checks], answers.penalties);
    }
  };
}

/* ---------- firewall: ordered rules, first match wins, anything unmatched is denied ---------- */

const matches = (rule, flow) => ['src', 'dst', 'svc'].every(k => rule[k] === 'Any' || rule[k] === flow[k]);

export function decide(rules, flow) {
  const i = rules.findIndex(r => matches(r, flow));
  return i < 0 ? { action: 'Deny', by: 'the implicit deny' } : { action: rules[i].action, by: `rule ${i + 1}` };
}

export function rulesWidget(scenario) {
  const rules = scenario.rules.map(r => ({ ...r }));
  const body = h('tbody');
  const tester = h('div', { role: 'status' });
  const NAMES = { action: 'Action', src: 'Source', dst: 'Destination', svc: 'Service' };
  const options = { action: ['Allow', 'Deny'], src: ['Any', ...scenario.choices.src], dst: ['Any', ...scenario.choices.dst], svc: ['Any', ...scenario.choices.svc] };

  function draw(focus) {
    clear(body);
    clear(tester);
    rules.forEach((rule, i) => {
      const move = to => { rules.splice(to, 0, rules.splice(i, 1)[0]); draw(`rule-${to}-action`); };
      body.append(h('tr', {}, h('td', {}, String(i + 1)),
        Object.keys(NAMES).map(k => {
          const select = h('select', { 'data-k': `rule-${i}-${k}`, 'aria-label': `Rule ${i + 1} ${NAMES[k].toLowerCase()}`, onchange: e => { rule[k] = e.target.value; clear(tester); } }, options[k].map(o => h('option', { value: o }, o)));
          select.value = rule[k];
          return h('td', {}, select);
        }),
        h('td', {}, h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn small', 'data-k': `up-${i}`, disabled: i === 0, 'aria-label': `Move rule ${i + 1} up`, onclick: () => move(i - 1) }, '↑'),
          h('button', { type: 'button', class: 'btn small', 'data-k': `down-${i}`, disabled: i === rules.length - 1, 'aria-label': `Move rule ${i + 1} down`, onclick: () => move(i + 1) }, '↓'),
          h('button', { type: 'button', class: 'btn small danger', 'data-k': `del-${i}`, 'aria-label': `Delete rule ${i + 1}`, onclick: () => { rules.splice(i, 1); draw('add-rule'); } }, 'Delete')))));
    });
    body.append(h('tr', {}, h('td', {}, '—'), h('td', { colspan: '5', class: 'dim' }, 'Implicit deny: anything no rule matched is blocked.')));
    if (focus) el.querySelector(`[data-k="${focus}"]`)?.focus({ preventScroll: true });
  }

  const el = h('div', { class: 'card rule-list' },
    h('p', { class: 'dim' }, 'Rules are read from the top. The first match decides.'),
    h('div', { class: 'table-wrap' }, h('table', { 'aria-label': 'Firewall rules' },
      h('thead', {}, h('tr', {}, ['#', ...Object.values(NAMES), 'Edit'].map(t => h('th', { scope: 'col' }, t)))), body)),
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn small', 'data-k': 'add-rule', onclick: () => { rules.push({ action: 'Allow', src: options.src[1], dst: options.dst[1], svc: options.svc[1] }); draw(`rule-${rules.length - 1}-action`); } }, 'Add rule'),
      h('button', { type: 'button', class: 'btn small', 'data-k': 'test-traffic', onclick: () => {
        clear(tester).append(h('ul', { class: 'checklist' }, scenario.flows.map(f => {
          const d = decide(rules, f);
          return h('li', {}, `${f.src} → ${f.dst}, ${f.svc}: `, h('b', {}, d.action === 'Allow' ? 'allowed' : 'blocked'), ` by ${d.by}`);
        })));
      } }, 'Test sample traffic')),
    tester);
  draw();

  return {
    el,
    evaluate() {
      const checks = scenario.flows.map(f => {
        const got = decide(rules, f);
        return { label: `${f.label} (${f.want === 'Allow' ? 'must work' : 'must be blocked'})`, passed: got.action === f.want, detail: got.action === f.want ? '' : `Currently ${got.action === 'Allow' ? 'allowed' : 'blocked'} by ${got.by}.` };
      });
      return result(Math.round((100 * checks.filter(c => c.passed).length) / checks.length), checks);
    }
  };
}
