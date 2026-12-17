import { h, clear, loadJSON, loadModule } from '../lib/dom.js';
import { renderLayout, pageHead, fail } from '../lib/layout.js';
import { load, recordPbq, addRecent } from '../lib/store.js';
import { course as track } from '../lib/courses.js';
import { APPS, STANDARD_APPS, createState } from '../sim/apps.js';
import { createDesktop } from '../sim/desktop.js';
import { createTerminal } from '../sim/terminal.js';
import { matchWidget, orderWidget, treeWidget, formWidget } from '../sim/widgets.js';
import { logsWidget, rulesWidget } from '../sim/secops.js';
import { table } from '../sim/ui.js';
import { score, PASS_MARK } from '../sim/rules.js';

// A lab page (<html data-lab="...">) shows only that lab's scenarios; pbq.html shows them all.
const lab = track.labs?.[document.documentElement.dataset.lab] ? document.documentElement.dataset.lab : '';
const PAGE = lab ? `${lab}.html` : 'pbq.html';
const [TITLE, INTRO] = lab ? track.labs[lab] : ['PBQ Simulator', 'Hands-on support tasks in a safe simulation. Change settings, run commands and make decisions, then get marked.'];
const { main } = renderLayout({ page: PAGE });
const TYPES = { desktop: 'Windows desktop', terminal: 'Command line', match: 'Matching', order: 'Ordering', tree: 'Troubleshooting', form: track.windowsLabs ? 'Documentation' : 'Analysis and planning', logs: 'Log analysis', rules: 'Firewall rules' };
const LEVEL = { Beginner: 'easy', Intermediate: 'medium', Advanced: 'hard' };
const filters = { domain: '', difficulty: '', type: '', objective: '' };
let course;
let scenarios;

const tags = s => h('div', { class: 'row' },
  h('span', { class: `pill d${s.domain}` }, `D${s.domain} · ${s.obj}`),
  h('span', { class: `tag ${LEVEL[s.difficulty]}` }, s.difficulty),
  h('span', { class: 'tag' }, TYPES[s.type]));

function select(label, key, options, onChange) {
  const el = h('select', { onchange: e => { filters[key] = e.target.value; onChange(); } },
    h('option', { value: '' }, label), options.map(([value, text]) => h('option', { value }, text)));
  el.value = filters[key];
  return h('label', {}, h('span', { class: 'sr-only' }, label), el);
}

function list() {
  clear(main);
  document.title = `${TITLE} · ${track.exam}`;
  const progress = load().pbq;
  const solved = scenarios.filter(s => progress[s.id]?.solved).length;
  const grid = h('div', { class: 'grid' });
  const count = h('p', { class: 'dim', role: 'status' });
  const draw = () => {
    const shown = scenarios.filter(s => (!filters.domain || String(s.domain) === filters.domain)
      && (!filters.difficulty || s.difficulty === filters.difficulty)
      && (!filters.type || s.type === filters.type)
      && (!filters.objective || s.obj === filters.objective));
    count.textContent = `${shown.length} of ${scenarios.length} scenarios shown · ${solved} passed`;
    clear(grid);
    grid.append(...shown.map(s => {
      const p = progress[s.id];
      return h('a', { class: 'card', href: `#${s.id}` }, tags(s), h('h3', {}, s.title),
        h('p', { class: 'dim' }, p ? `${p.solved ? '✓ Passed' : 'Not passed yet'} · best ${p.best}% · ${p.attempts} attempt${p.attempts === 1 ? '' : 's'}` : 'Not attempted'));
    }));
    if (!shown.length) grid.append(h('p', {}, 'No scenarios match these filters.'));
  };
  const objective = filters.objective ? h('button', { class: 'btn small', onclick: () => { filters.objective = ''; history.replaceState(null, '', PAGE); list(); } }, `Objective ${filters.objective} ✕`) : null;
  main.append(
    pageHead(TITLE, `${INTRO} Pass mark ${PASS_MARK}%.`, 'Original practice scenarios'),
    h('div', { class: 'row' },
      select('All domains', 'domain', course.domains.map(d => [String(d.id), `${d.id}. ${d.name}`]), draw),
      select('All difficulties', 'difficulty', Object.keys(LEVEL).map(x => [x, x]), draw),
      select('All activity types', 'type', Object.entries(TYPES).filter(([id]) => scenarios.some(s => s.type === id)), draw),
      objective),
    count, grid);
  draw();
}

// Evidence shown with a scenario: lines of text, or a table given as { head, rows }.
const exhibit = e => (e ? h('div', { class: 'exhibit' }, h('h4', {}, e.title),
  e.lines ? h('pre', { tabindex: '0' }, h('code', {}, e.lines.join('\n'))) : table(e.head, e.rows, e.title)) : null);

function run(scenario) {
  clear(main);
  document.title = `${scenario.title} · PBQ · ${track.name}`;
  addRecent({ type: 'pbq', id: scenario.id, label: `PBQ: ${scenario.title}`, href: `pbq.html#${scenario.id}` });
  const stage = h('div');
  const results = h('div', { 'aria-live': 'polite' });
  let activity;

  function build() {
    clear(stage);
    clear(results);
    if (scenario.type === 'desktop') {
      const state = createState(scenario.setup);
      const desktop = createDesktop({ state, apps: scenario.apps || STANDARD_APPS, open: scenario.open || null, adminByDefault: scenario.admin });
      stage.append(desktop.el);
      activity = { evaluate: () => score(scenario, state) };
    } else if (scenario.type === 'terminal') {
      const state = createState(scenario.setup);
      const term = createTerminal({ getMachine: () => state });
      const shellButtons = [['cmd', 'Command Prompt'], ['ps', 'PowerShell']].map(([id, label]) =>
        h('button', { type: 'button', class: 'btn small', 'aria-pressed': String(id === 'cmd'), 'data-shell': id, onclick: () => { term.setShell(id); shellButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shell === id))); } }, label));
      const admin = h('button', { type: 'button', class: 'btn small', 'aria-pressed': 'false', 'data-admin': '1', onclick: () => { term.setAdmin(!term.admin); admin.setAttribute('aria-pressed', String(term.admin)); } }, 'Run as administrator');
      stage.append(h('div', { class: 'row' }, shellButtons, admin), h('div', { class: 'spacer' }), term.el);
      activity = { evaluate: () => score(scenario, state) };
    } else {
      activity = { match: matchWidget, order: orderWidget, tree: treeWidget, form: formWidget, logs: logsWidget, rules: rulesWidget }[scenario.type](scenario);
      stage.append(activity.el);
    }
  }

  function submit() {
    const r = activity.evaluate();
    recordPbq(scenario.id, r.percent, r.passed);
    const next = scenarios[(scenarios.indexOf(scenario) + 1) % scenarios.length];
    clear(results);
    results.append(h('div', { class: 'card', tabindex: '-1' },
      h('h2', {}, `${r.passed ? '✓ Passed' : '✗ Not passed'}: ${r.percent}%`),
      h('ul', { class: 'checklist' }, r.checks.map(c => h('li', {}, h('strong', {}, c.passed ? '✓ ' : '✗ '), c.label, c.detail ? h('span', { class: 'dim' }, ` — ${c.detail}`) : null))),
      r.penalties.length ? h('div', { class: 'callout bad' }, h('strong', {}, 'Penalties'), h('ul', {}, r.penalties.map(p => h('li', {}, p.label)))) : null,
      h('h3', {}, 'Explanation'), scenario.explanation.map(t => h('p', {}, t)),
      h('p', {}, h('a', { href: `notes.html#obj-${scenario.obj}` }, `Review objective ${scenario.obj} in the course notes`)),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => { build(); main.querySelector('h1').scrollIntoView(); } }, 'Reset and try again'),
        h('a', { class: 'btn primary', href: `#${next.id}` }, 'Next scenario'))));
    results.firstChild.focus();
  }

  main.append(
    h('p', {}, h('a', { href: '#' }, '← All scenarios')),
    pageHead(scenario.title, null, `Objective ${scenario.obj}`),
    h('div', { class: 'card' }, tags(scenario),
      h('p', { class: 'scenario-text' }, scenario.scenario),
      h('h4', {}, 'Your task'),
      h('ul', {}, scenario.instructions.map(t => h('li', {}, t))),
      exhibit(scenario.exhibit),
      h('details', {}, h('summary', {}, 'Show a hint'), h('p', {}, scenario.hint))),
    h('div', { class: 'spacer' }),
    h('p', { class: 'sim-note' }, 'Simulation only. Nothing here runs on, reads or changes your computer.'),
    stage,
    h('div', { class: 'spacer' }),
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', id: 'submit', onclick: submit }, 'Submit for scoring'),
      h('button', { class: 'btn', id: 'reset', onclick: build }, 'Reset')),
    h('div', { class: 'spacer' }),
    results);
  build();
  window.scrollTo(0, 0);
}

function route() {
  const hash = decodeURIComponent(location.hash.slice(1));
  const scenario = scenarios.find(s => s.id === hash);
  if (scenario) { run(scenario); return; }
  if (hash.startsWith('objective-')) filters.objective = hash.slice(10);
  list();
}

try {
  let data;
  [course, data] = await Promise.all([loadJSON('course.json'), loadModule('pbq-scenarios.js')]);
  scenarios = data.scenarios.filter(s => !lab || s.lab === lab);
  window.addEventListener('hashchange', () => { if (location.hash !== '#main') route(); });
  route();
} catch (error) {
  fail(main, error);
}
