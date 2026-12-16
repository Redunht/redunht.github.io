import { h, clear } from '../lib/dom.js';
import { renderLayout, pageHead } from '../lib/layout.js';
import { load, update, addRecent } from '../lib/store.js';
import { reference, challenges } from '../../../data/commands.js';
import { createMachine } from '../sim/machine.js';
import { createTerminal } from '../sim/terminal.js';
import { test } from '../sim/rules.js';

const { main } = renderLayout({ page: 'commands.html' });
const LEVEL = { Beginner: 'easy', Intermediate: 'medium', Advanced: 'hard' };
const SHELL = { cmd: 'Command Prompt', ps: 'PowerShell', both: 'Command Prompt and PowerShell' };

let machine = createMachine();
let current = null;           // active challenge
let attempts = 0;
let panelName = 'Explain';
let level = '';
let refShell = '';
let refTerm = '';

const term = createTerminal({ getMachine: () => machine, onRun: afterCommand });
const explainBox = h('div', {}, h('p', { class: 'dim' }, 'Run a command and an explanation appears here.'));
const feedback = h('div', { 'aria-live': 'polite' });
const panel = h('div', { class: 'card' });
const brief = h('div');

const shellButtons = ['cmd', 'ps'].map(id => h('button', { type: 'button', class: 'btn', 'data-shell': id, onclick: () => { term.setShell(id); syncButtons(); term.input.focus(); } }, SHELL[id]));
const adminButton = h('button', { type: 'button', class: 'btn', 'data-admin': '1', onclick: () => { term.setAdmin(!term.admin); syncButtons(); term.input.focus(); } }, 'Run as administrator');
const resetButton = h('button', { type: 'button', class: 'btn', 'data-reset': '1', onclick: () => { if (current) start(current); else { machine = createMachine(); term.reset(); } } }, 'Reset virtual PC');

function syncButtons() {
  shellButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shell === term.shell)));
  adminButton.setAttribute('aria-pressed', String(term.admin));
}

function entry(item) {
  return h('div', { class: 'ref-entry' },
    h('div', { class: 'row' }, h('h4', {}, item.name), h('span', { class: 'tag' }, SHELL[item.shell]), item.admin ? h('span', { class: 'tag medium' }, 'Needs admin') : null, h('span', { class: 'tag' }, `Obj ${item.objective}`)),
    h('p', {}, item.description),
    h('p', {}, h('strong', {}, 'Syntax: '), h('code', {}, item.syntax)),
    h('p', {}, h('strong', {}, 'Examples: '), item.examples.map(x => [h('button', { type: 'button', class: 'btn small example', title: 'Put in the command line', onclick: () => { if (item.shell !== 'both' && term.shell !== item.shell) { term.setShell(item.shell); syncButtons(); } term.input.value = x; term.input.focus(); } }, x), ' '])));
}

function afterCommand(line, result) {
  const found = reference.find(r => r.key === result.explain);
  clear(explainBox);
  if (found) explainBox.append(entry(found));
  else explainBox.append(h('p', {}, result.ok ? 'Command completed.' : 'That command was not recognised. Check the shell, the spelling and the Reference tab.'));
  if (current) {
    if (line.trim()) attempts++;
    grade();
  }
  draw();
}

function grade() {
  const solved = test(machine, current.check);
  clear(feedback);
  if (solved) {
    update(d => { d.challenges[current.id] = true; });
    addRecent({ type: 'commands', id: current.id, label: `Command challenge: ${current.title}`, href: 'commands.html' });
    feedback.append(h('div', { class: 'callout ok' }, h('strong', {}, '✓ Solved. '), current.explanation));
  } else if (attempts) {
    feedback.append(h('div', { class: 'callout' }, h('strong', {}, 'Not yet. '), attempts >= 2 ? `Hint: ${current.hint}` : 'Check the task and try again.'));
  }
}

function start(challenge) {
  current = challenge;
  attempts = 0;
  machine = createMachine();
  challenge.setup?.(machine);
  term.setShell(challenge.shell);
  term.setAdmin(false);
  syncButtons();
  clear(feedback);
  clear(brief);
  brief.append(h('div', { class: 'card challenge' },
    h('div', { class: 'row' }, h('span', { class: `tag ${LEVEL[challenge.level]}` }, challenge.level), h('span', { class: 'tag' }, SHELL[challenge.shell])),
    h('h3', {}, challenge.title),
    h('p', {}, challenge.prompt),
    h('details', {}, h('summary', {}, 'Hint'), h('p', {}, challenge.hint)),
    h('details', {}, h('summary', {}, 'Show answer'), h('p', {}, h('code', {}, challenge.answer))),
    feedback,
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn small', 'data-next': '1', onclick: () => start(randomChallenge()) }, 'Another random challenge'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { current = null; clear(brief); machine = createMachine(); term.reset(); draw(); } }, 'Leave challenge'))));
  draw();
  term.input.focus({ preventScroll: true });
}

function randomChallenge() {
  const solved = load().challenges;
  const pool = challenges.filter(c => (!level || c.level === level) && c !== current);
  const open = pool.filter(c => !solved[c.id]);
  const list = open.length ? open : pool;
  return list[Math.floor(Math.random() * list.length)];
}

function draw() {
  clear(panel);
  panel.append(h('div', { class: 'app-tabs' }, ['Explain', 'Reference', 'Practice'].map(n => h('button', { type: 'button', class: 'btn small', 'data-panel': n, 'aria-pressed': String(panelName === n), onclick: () => { panelName = n; draw(); } }, n))));
  if (panelName === 'Explain') panel.append(explainBox);
  else if (panelName === 'Reference') {
    const list = h('div', { class: 'ref-list' });
    const fill = () => {
      clear(list);
      const shown = reference.filter(r => (!refShell || r.shell === refShell || r.shell === 'both') && `${r.name} ${r.description} ${r.syntax}`.toLowerCase().includes(refTerm));
      list.append(...(shown.length ? shown.map(entry) : [h('p', {}, 'No commands match.')]));
    };
    const shellSelect = h('select', { 'aria-label': 'Filter by shell', onchange: e => { refShell = e.target.value; fill(); } }, h('option', { value: '' }, 'Both shells'), h('option', { value: 'cmd' }, 'Command Prompt'), h('option', { value: 'ps' }, 'PowerShell'));
    shellSelect.value = refShell;
    panel.append(h('div', { class: 'row' }, h('input', { type: 'search', placeholder: 'Find a command…', 'aria-label': 'Find a command', value: refTerm, oninput: e => { refTerm = e.target.value.trim().toLowerCase(); fill(); } }), shellSelect), list);
    fill();
  } else {
    const solved = load().challenges;
    const levelSelect = h('select', { 'aria-label': 'Difficulty', onchange: e => { level = e.target.value; draw(); } }, h('option', { value: '' }, 'All levels'), Object.keys(LEVEL).map(l => h('option', { value: l }, l)));
    levelSelect.value = level;
    panel.append(
      h('p', { class: 'dim' }, `${challenges.filter(c => solved[c.id]).length} of ${challenges.length} challenges solved.`),
      h('div', { class: 'row' }, levelSelect, h('button', { type: 'button', class: 'btn primary', 'data-random': '1', onclick: () => start(randomChallenge()) }, 'Random challenge')),
      h('div', { class: 'ref-list' }, challenges.filter(c => !level || c.level === level).map(c => h('button', { type: 'button', class: 'nav-item', 'data-challenge': c.id, 'aria-current': current === c ? 'page' : false, onclick: () => start(c) }, `${solved[c.id] ? '✓ ' : ''}${c.title} · ${c.level} · ${c.shell === 'ps' ? 'PowerShell' : 'CMD'}`))));
  }
}

main.append(
  pageHead('Windows Command Center', 'Practise Command Prompt and PowerShell on a virtual PC. Try commands freely, look them up, or take on a challenge with instant feedback.', 'Core 2 tool'),
  h('p', { class: 'sim-note' }, 'Simulation only. Commands are matched against a pretend PC in this page. Nothing is executed on your computer and none of your files or settings are read or changed. Output is simplified; real Windows prints more detail.'),
  h('div', { class: 'row' }, shellButtons, adminButton, resetButton),
  h('div', { class: 'spacer' }),
  h('div', { class: 'two-col' }, h('div', { class: 'stack' }, brief, term.el), panel));
syncButtons();
draw();
