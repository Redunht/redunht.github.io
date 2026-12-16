// A small Windows-style desktop that hosts the simulated programs.
import { h, clear } from '../lib/dom.js';
import { APPS, STANDARD_APPS } from './apps.js';

export function createDesktop({ state, apps = STANDARD_APPS, open = null, adminByDefault = false } = {}) {
  const ui = {};            // per-app view state
  const windows = [];       // open app ids, in taskbar order
  let active = null;
  let startOpen = false;

  const area = h('div', { class: 'desk-area' });
  const taskbar = h('div', { class: 'taskbar', role: 'toolbar', 'aria-label': 'Taskbar' });
  const el = h('div', { class: 'desktop', role: 'application', 'aria-label': 'Simulated Windows desktop' }, area, taskbar);

  const appUi = id => (ui[id] ??= { drafts: {}, msg: '' });

  function launch(id) {
    if (!apps.includes(id)) return;
    if (!windows.includes(id)) windows.push(id);
    active = id;
    startOpen = false;
    render(`close-${id}`);
  }

  const context = id => ({
    state,
    ui: appUi(id),
    adminByDefault,
    has: other => apps.includes(other),
    open: launch,
    act(fn) { fn(); render(); }
  });

  function startMenu() {
    const run = h('input', { type: 'text', 'data-k': 'run', placeholder: 'Run: e.g. diskmgmt.msc', 'aria-label': 'Run a program by name', autocomplete: 'off' });
    const form = h('form', {
      onsubmit: e => {
        e.preventDefault();
        const wanted = run.value.trim().toLowerCase();
        const id = apps.find(a => APPS[a].run.includes(wanted) || APPS[a].title.toLowerCase() === wanted);
        if (id) launch(id);
        else { run.value = ''; run.placeholder = 'Not found. Try a name below.'; }
      }
    }, run);
    return h('div', { class: 'start-menu', role: 'menu' }, form, apps.map(id => h('button', { type: 'button', role: 'menuitem', 'data-k': `start-${id}`, onclick: () => launch(id) }, `${APPS[id].icon} ${APPS[id].title}`)));
  }

  function render(focusKey) {
    const previous = document.activeElement;
    const key = focusKey || (el.contains(previous) ? previous.getAttribute('data-k') : null);
    const body = area.querySelector('.window-body');
    const scroll = body && body.dataset.app === active ? body.scrollTop : 0;

    clear(area);
    area.append(h('div', { class: 'desk-icons' }, apps.map(id => h('button', { type: 'button', class: 'desk-icon', 'data-k': `icon-${id}`, onclick: () => launch(id) }, h('b', { 'aria-hidden': 'true' }, APPS[id].icon), APPS[id].title))));

    let windowBody = null;
    if (active) {
      const id = active;
      windowBody = h('div', { class: 'window-body', 'data-app': id }, APPS[id].render(context(id)));
      area.append(h('section', { class: 'window', 'aria-label': APPS[id].title },
        h('div', { class: 'window-title' },
          h('span', {}, `${APPS[id].icon} ${APPS[id].title}`),
          h('span', { class: 'row' },
            h('button', { type: 'button', class: 'btn small', 'data-k': `min-${id}`, 'aria-label': 'Minimize', onclick: () => { active = null; render(`task-${id}`); } }, '—'),
            h('button', { type: 'button', class: 'btn small', 'data-k': `close-${id}`, 'aria-label': 'Close window', onclick: () => {
              windows.splice(windows.indexOf(id), 1);
              active = null;
              render(`icon-${id}`);
            } }, '✕'))),
        windowBody));
    }
    if (startOpen) area.append(startMenu());

    clear(taskbar);
    taskbar.append(h('button', { type: 'button', 'data-k': 'start', 'aria-expanded': String(startOpen), onclick: () => { startOpen = !startOpen; render(startOpen ? 'run' : 'start'); } }, '⊞ Start'));
    for (const id of windows) {
      taskbar.append(h('button', { type: 'button', class: id === active ? 'active' : '', 'data-k': `task-${id}`, onclick: () => { active = active === id ? null : id; startOpen = false; render(); } }, `${APPS[id].icon} ${APPS[id].title}`));
    }
    taskbar.append(h('span', { class: 'clock' }, state.clock.synced ? '9:00 AM' : '8:42 AM'));

    if (windowBody) windowBody.scrollTop = scroll;
    if (key) el.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  }

  el.addEventListener('keydown', e => {
    if (e.key === 'Escape' && startOpen) { startOpen = false; render('start'); }
  });

  if (open) { windows.push(open); active = open; }
  render();
  return { el, render, launch };
}
