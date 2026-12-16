import { h, clear } from '../lib/dom.js';
import { renderLayout, pageHead } from '../lib/layout.js';
import { load, update, addRecent } from '../lib/store.js';
import { labs, authMethods } from '../../../data/security-labs.js';
import { APPS, createState } from '../sim/apps.js';
import { score } from '../sim/rules.js';
import { button, toggle, choose, field, draft, forget, note } from '../sim/ui.js';

const { main } = renderLayout({ page: 'security.html' });
const sessions = {};              // lab id -> { state, ui }
let active = labs[0];

function session(lab) {
  return (sessions[lab.id] ??= {
    state: createState(s => {
      lab.setup?.(s);
      s.lockout = { failed: 0, locked: false, wasLocked: false, adminUnlocked: false, signedInAfterUnlock: false, message: '' };
      s.auth = { picked: [], factorCount: 0, phishingResistant: false, needsPhone: false };
    }),
    ui: { drafts: {}, msg: '', exTab: 'Security' }
  });
}

/* ---------- extra tools beneath the Windows panels ---------- */

function passwordTools(ctx) {
  const { state: s } = ctx;
  const p = s.policy;
  const l = s.lockout;
  const test = ctx.ui.tested;
  const problems = [];
  if (test !== undefined) {
    if (test.length < p.minLength) problems.push(`It has ${test.length} characters; the policy needs ${p.minLength}.`);
    if (p.complexity && [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(test)).length < 3) problems.push('Complexity needs at least three of: lowercase, uppercase, digits, symbols.');
  }
  const attempt = good => {
    if (l.locked) { l.message = 'The account is locked. Even the correct password is refused.'; return; }
    if (good) {
      l.failed = 0; l.message = 'Signed in successfully.';
      if (l.adminUnlocked) l.signedInAfterUnlock = true;
      return;
    }
    l.failed++;
    if (p.lockoutThreshold && l.failed >= p.lockoutThreshold) { l.locked = true; l.wasLocked = true; l.message = `Account locked after ${l.failed} failed attempts.`; }
    else l.message = `Wrong password. Failed attempts: ${l.failed}${p.lockoutThreshold ? ` of ${p.lockoutThreshold}` : ' (no lockout threshold is set)'}.`;
  };
  return [
    h('div', { class: 'card' }, h('h3', {}, 'Password tester'),
      note('Type an invented password only. Nothing is saved or sent, but never type a real one into a practice tool.'),
      h('div', { class: 'row' }, field(ctx, 'pt', 'Made-up password', ''), button(ctx, 'pt-go', 'Test against policy', () => { ctx.ui.tested = draft(ctx, 'pt'); forget(ctx, 'pt'); })),
      test === undefined ? null : note(problems.length ? `Rejected. ${problems.join(' ')}` : 'Accepted by the current policy.', problems.length ? 'bad' : 'ok')),
    h('div', { class: 'card' }, h('h3', {}, 'Sign-in attempt simulator'),
      h('div', { class: 'row' },
        button(ctx, 'at-bad', 'Try a wrong password', () => attempt(false)),
        button(ctx, 'at-good', 'Try the correct password', () => attempt(true)),
        button(ctx, 'at-wait', `Wait ${p.lockoutDuration || 0} minutes`, () => { if (l.locked && p.lockoutDuration) { l.locked = false; l.failed = 0; l.message = 'The lockout period expired.'; } else l.message = l.locked ? 'With a duration of 0, only an administrator can unlock.' : 'Nothing to wait for.'; }),
        button(ctx, 'at-unlock', 'Unlock as administrator', () => { if (l.locked) { l.locked = false; l.failed = 0; l.adminUnlocked = true; l.message = 'Unlocked by an administrator.'; } else l.message = 'The account is not locked.'; })),
      l.message ? note(l.message, l.locked ? 'bad' : 'info') : null)
  ];
}

function packetTester(ctx) {
  const f = ctx.state.firewall;
  const t = (ctx.ui.packet ??= { direction: 'Inbound', protocol: 'TCP', profile: 'public' });
  let verdict = null;
  if (ctx.ui.sent) {
    const { direction, protocol, profile, port } = ctx.ui.sent;
    const matches = f.rules.filter(r => r.enabled && r.direction === direction && r.protocol === protocol && r.port === port && r[profile]);
    const block = matches.find(r => r.action === 'Block');
    const allow = matches.find(r => r.action === 'Allow');
    const where = `${direction} ${protocol} ${port} on a ${profile} network`;
    if (!f[profile]) verdict = note(`${where}: ALLOWED, because the ${profile} firewall is off.`, 'bad');
    else if (block) verdict = note(`${where}: BLOCKED by rule “${block.name}”. Block rules override allow rules.`, 'info');
    else if (allow) verdict = note(`${where}: ALLOWED by rule “${allow.name}”.`, 'ok');
    else verdict = note(`${where}: ${direction === 'Inbound' ? 'BLOCKED' : 'ALLOWED'} by the default ${direction.toLowerCase()} action.`, 'info');
  }
  return h('div', { class: 'card' }, h('h3', {}, 'Connection tester'),
    h('div', { class: 'row' },
      choose(ctx, 'pk-dir', 'Direction', ['Inbound', 'Outbound'], t.direction, v => { t.direction = v; }),
      choose(ctx, 'pk-proto', 'Protocol', ['TCP', 'UDP'], t.protocol, v => { t.protocol = v; }),
      field(ctx, 'pk-port', 'Port', '3389', { width: '90px' }),
      choose(ctx, 'pk-prof', 'Network', ['domain', 'private', 'public'], t.profile, v => { t.profile = v; }),
      button(ctx, 'pk-send', 'Send test connection', () => { ctx.ui.sent = { ...t, port: draft(ctx, 'pk-port') }; })),
    verdict);
}

function deviceTools(ctx) {
  const d = ctx.state.device;
  return h('div', { class: 'card' }, h('h3', {}, 'Account control and encryption'),
    choose(ctx, 'uac', 'User Account Control', ['Always notify', 'Notify when apps try to make changes', 'Never notify'], d.uac, v => { d.uac = v; }),
    toggle(ctx, 'bl', 'BitLocker on for drive C:', d.bitlocker, v => { d.bitlocker = v; }),
    toggle(ctx, 'blkey', 'Recovery key saved to the organisation directory (not on drive C:)', d.keySaved, v => { d.keySaved = v; }));
}

function authTools(ctx) {
  const a = ctx.state.auth;
  const chosen = authMethods.filter(m => a.picked.includes(m.id));
  const factors = [...new Set(chosen.map(m => m.factor))];
  return h('div', { class: 'card' }, h('h3', {}, 'Build a sign-in'),
    h('div', { class: 'grid' }, authMethods.map(m => h('div', {},
      toggle(ctx, `am-${m.id}`, m.name, a.picked.includes(m.id), on => {
        a.picked = on ? [...a.picked, m.id] : a.picked.filter(x => x !== m.id);
        const now = authMethods.filter(x => a.picked.includes(x.id));
        a.factorCount = new Set(now.map(x => x.factor)).size;
        a.phishingResistant = now.some(x => x.phishingResistant);
        a.needsPhone = now.some(x => x.needsPhone);
      }),
      h('p', { class: 'dim' }, `${m.factor}. ${m.note}`)))),
    note(chosen.length ? `${factors.length} factor type${factors.length === 1 ? '' : 's'} (${factors.join(', ')}). ${factors.length >= 2 ? 'This is multifactor authentication.' : 'This is not multifactor authentication.'}` : 'Choose one or more methods.', factors.length >= 2 ? 'ok' : 'info'));
}

const EXTRAS = { passwords: passwordTools, firewall: packetTester, windows: deviceTools, auth: authTools };

/* ---------- page ---------- */

const tabsBox = h('div', { class: 'app-tabs', role: 'group', 'aria-label': 'Security topics' });
const workspace = h('div', { class: 'stack' });
const taskBox = h('div', { class: 'stack' });

function renderWorkspace() {
  const lab = active;
  const current = session(lab);
  const focus = workspace.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null;
  const ctx = {
    state: current.state,
    ui: current.ui,
    has: () => false,
    open: () => {},
    act(fn) { fn(); renderWorkspace(); }
  };
  clear(workspace);
  workspace.append(h('p', {}, lab.intro));
  if (lab.app) workspace.append(h('section', { class: 'card sim-panel window-body', 'aria-label': APPS[lab.app].title }, h('h3', {}, `${APPS[lab.app].icon} ${APPS[lab.app].title} (simulated)`), APPS[lab.app].render(ctx)));
  const extra = EXTRAS[lab.id]?.(ctx);
  if (extra) workspace.append(...[extra].flat());
  if (focus) workspace.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}

function renderTasks() {
  const lab = active;
  const done = load().security;
  clear(taskBox);
  taskBox.append(h('h2', {}, 'Practice tasks'), ...lab.tasks.map(t => {
    const out = h('div', { 'aria-live': 'polite' });
    const title = h('h3', {}, `${done[t.id] ? '✓ ' : ''}${t.title}`);
    return h('div', { class: 'card', 'data-task': t.id }, title, h('p', {}, t.prompt),
      h('details', {}, h('summary', {}, 'Hint'), h('p', {}, t.hint)),
      h('button', { type: 'button', class: 'btn primary', 'data-check': t.id, onclick: () => {
        const r = score(t, session(lab).state);
        const passed = r.checks.every(c => c.passed);
        clear(out);
        out.append(h('ul', { class: 'checklist' }, r.checks.map(c => h('li', {}, h('strong', {}, c.passed ? '✓ ' : '✗ '), c.label))),
          h('div', { class: `callout ${passed ? 'ok' : ''}` }, passed ? h('span', {}, h('strong', {}, 'Correct. '), t.explanation) : 'Not yet. Adjust the settings and check again.'));
        if (passed) {
          update(d => { d.security[t.id] = true; });
          addRecent({ type: 'security', id: t.id, label: `Security task: ${t.title}`, href: `security.html#${lab.id}` });
          title.textContent = `✓ ${t.title}`;
        }
      } }, 'Check my settings'),
      out);
  }), h('button', { type: 'button', class: 'btn', 'data-reset': '1', onclick: () => { delete sessions[lab.id]; renderAll(); } }, 'Reset this lab'));
}

function renderAll() {
  clear(tabsBox);
  tabsBox.append(...labs.map(l => h('a', { class: 'btn small', href: `#${l.id}`, 'aria-current': l === active ? 'true' : false }, l.name)));
  renderWorkspace();
  renderTasks();
}

function route() {
  if (location.hash === '#main') return;
  active = labs.find(l => `#${l.id}` === location.hash) || labs[0];
  renderAll();
}

main.append(
  pageHead('Security Configuration Simulator', 'Practise accounts, password and lockout policy, permissions, firewall rules, Windows security settings and authentication.', 'Core 2 tool'),
  h('p', { class: 'sim-note' }, 'Simulation only. Every change applies to a pretend PC in this page and is gone when you leave. Your own computer is never touched.'),
  tabsBox,
  h('div', { class: 'two-col' }, workspace, taskBox));
window.addEventListener('hashchange', route);
route();
