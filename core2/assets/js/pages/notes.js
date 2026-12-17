import { h, clear, loadJSON, loadModule, loadText, shuffle, toast } from '../lib/dom.js';
import { renderLayout, pageHead, fail } from '../lib/layout.js';
import { load, setObjectiveDone, recordCheck, toggleBookmark, addRecent } from '../lib/store.js';
import { markdown, parseNotes } from '../lib/md.js';
import { renderQuestion, isCorrect } from '../lib/questions.js';
import { course as track } from '../lib/courses.js';

const search = h('input', { type: 'search', placeholder: `Search ${track.name} notes…`, 'aria-label': `Search ${track.name} notes`, autocomplete: 'off' });
const sidebar = h('div');
const { main, nav } = renderLayout({ page: 'notes.html', headerTools: h('div', { class: 'search' }, search), sidebar });

let course, checks, notes, scenarios;          // notes: Map of objective id -> parsed objective
let currentDomain = 1;

const domainOf = id => Number(id.split('.')[0]);

function highlight(root, term) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.nodeValue.toLowerCase().includes(term)) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue;
    const lower = text.toLowerCase();
    const parts = [];
    let from = 0;
    for (let at = lower.indexOf(term); at >= 0; at = lower.indexOf(term, from)) {
      parts.push(text.slice(from, at), h('mark', {}, text.slice(at, at + term.length)));
      from = at + term.length;
    }
    parts.push(text.slice(from));
    node.replaceWith(...parts.filter(p => p !== ''));
  }
}

function knowledgeCheck(id) {
  const list = checks[id] || [];
  const box = h('div');
  const status = () => load().objectives[id]?.check;
  const summary = h('summary', {}, '');
  const label = () => {
    const s = status();
    summary.textContent = `Knowledge check · ${list.length} questions${s ? ` · best ${s.best}/${s.total}` : ''}`;
  };
  const start = () => {
    const picked = list.map(() => []);
    const orders = list.map(q => shuffle(q.options.map((_, i) => i)));
    const draw = reveal => {
      clear(box);
      list.forEach((q, i) => box.append(renderQuestion(q, { name: `k-${id}-${i}`, number: i + 1, order: orders[i], picked: picked[i], reveal, onChange: v => { picked[i] = v; } })));
      if (reveal) {
        const right = list.filter((q, i) => isCorrect(q, picked[i])).length;
        box.append(h('div', { class: 'row' }, h('strong', { role: 'status' }, `Score: ${right} of ${list.length}`), h('button', { class: 'btn', onclick: start }, 'Try again')));
      } else {
        box.append(h('button', { class: 'btn primary', onclick: () => {
          const right = list.filter((q, i) => isCorrect(q, picked[i])).length;
          recordCheck(id, right, list.length);
          draw(true);
          label();
          refreshDone(id);
        } }, 'Check answers'));
      }
    };
    draw(false);
  };
  label();
  start();
  return h('details', { class: 'section check-section' }, summary, box);
}

function refreshDone(id) {
  const done = Boolean(load().objectives[id]?.done);
  const button = main.querySelector(`[data-done="${id}"]`);
  if (button) {
    button.textContent = done ? '✓ Completed' : 'Mark complete';
    button.setAttribute('aria-pressed', String(done));
  }
  const link = nav.querySelector(`[data-obj="${id}"]`);
  if (link) link.textContent = `${done ? '✓ ' : ''}${id} ${notes.get(id).title}`;
}

function objective(obj, term) {
  const data = load();
  const done = Boolean(data.objectives[obj.id]?.done);
  const marked = data.bookmarks.objectives.includes(obj.id);
  const practice = scenarios.filter(s => s.obj === obj.id).length;
  const sections = obj.sections.map((s, index) => {
    const body = h('div', {}, markdown(s.body));
    const node = h('details', { class: 'section', open: term ? `${s.title}\n${body.textContent}`.toLowerCase().includes(term) : index === 0 }, h('summary', {}, s.title), body);
    if (term) highlight(node, term);
    return node;
  });
  const bookmark = h('button', { class: 'btn small', 'aria-pressed': String(marked), onclick: () => {
    const on = toggleBookmark('objectives', obj.id);
    bookmark.textContent = on ? '★ Bookmarked' : '☆ Bookmark';
    bookmark.setAttribute('aria-pressed', String(on));
  } }, marked ? '★ Bookmarked' : '☆ Bookmark');
  const title = h('h2', {}, obj.title);
  if (term) highlight(title, term);
  return h('article', { class: 'objective', id: `obj-${obj.id}` },
    h('div', { class: 'objective-head' },
      h('span', { class: `pill d${domainOf(obj.id)}` }, `Objective ${obj.id}`), title,
      bookmark,
      h('button', { class: 'btn small', 'data-done': obj.id, 'aria-pressed': String(done), onclick: () => {
        const next = !load().objectives[obj.id]?.done;
        setObjectiveDone(obj.id, next);
        if (next) { addRecent({ type: 'notes', id: obj.id, label: `Notes: ${obj.id} ${obj.title}`, href: `notes.html#obj-${obj.id}` }); toast(`Objective ${obj.id} marked complete.`); }
        refreshDone(obj.id);
      } }, done ? '✓ Completed' : 'Mark complete')),
    sections,
    knowledgeCheck(obj.id),
    h('div', { class: 'row' },
      practice ? h('a', { class: 'btn small', href: `pbq.html#objective-${obj.id}` }, `🖥️ ${practice} PBQ${practice === 1 ? '' : 's'} for ${obj.id}`) : null,
      track.windowsLabs && obj.id === '1.5' ? h('a', { class: 'btn small', href: 'commands.html' }, '⌨️ Practise in the Command Center') : null,
      track.windowsLabs && ['2.1', '2.2', '2.7'].includes(obj.id) ? h('a', { class: 'btn small', href: 'security.html' }, '🔐 Security Simulator') : null));
}

function sideNav() {
  clear(sidebar);
  const data = load();
  sidebar.append(h('div', { class: 'nav-header' }, 'Exam objectives'), ...course.domains.map(d =>
    h('details', { class: 'nav-group', open: d.id === currentDomain },
      h('summary', {}, h('span', { class: `pill d${d.id}` }, `D${d.id}`), `${d.name} · ${d.weight}%`),
      d.objectives.map(o => h('a', { class: 'nav-item sub', href: `#obj-${o.id}`, 'data-obj': o.id }, `${data.objectives[o.id]?.done ? '✓ ' : ''}${o.id} ${o.title}`)))));
}

function showDomain(id, scrollTo) {
  currentDomain = id;
  const domain = course.domains.find(d => d.id === id);
  clear(main);
  const setAll = open => main.querySelectorAll('details.section').forEach(d => { d.open = open; });
  main.append(
    pageHead(`Domain ${domain.id}: ${domain.name}`, `${domain.weight}% of the ${track.code} exam · ${domain.objectives.length} objectives. Open each section, then test yourself.`, 'Course notes'),
    h('div', { class: 'row' },
      course.domains.map(d => h('a', { class: 'btn small', href: `#domain-${d.id}`, 'aria-current': d.id === id ? 'true' : false }, `D${d.id} · ${d.weight}%`)),
      h('button', { class: 'btn small', onclick: () => setAll(true) }, 'Expand all'),
      h('button', { class: 'btn small', onclick: () => setAll(false) }, 'Collapse all')),
    h('div', { class: 'spacer' }),
    ...domain.objectives.map(o => objective(notes.get(o.id))),
    h('p', { class: 'dim' }, `Original study material. ${track.labelNote}`, h('a', { href: course.objectivesDocument, target: '_blank', rel: 'noopener noreferrer' }, 'official CompTIA objectives'), '.'));
  sideNav();
  if (scrollTo) document.getElementById(scrollTo)?.scrollIntoView();
  else window.scrollTo(0, 0);
}

function showResults(term) {
  const hits = [...notes.values()].filter(o => `${o.id} ${o.title}\n${o.sections.map(s => `${s.title}\n${s.body}`).join('\n')}`.toLowerCase().replace(/[*`]/g, '').includes(term));
  clear(main);
  main.append(pageHead(`Search: “${search.value.trim()}”`, `${hits.length} matching objective${hits.length === 1 ? '' : 's'}.`, 'Course notes'),
    h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { search.value = ''; showDomain(currentDomain); } }, 'Clear search')),
    h('div', { class: 'spacer' }),
    ...hits.slice(0, 15).map(o => objective(o, term)),
    hits.length > 15 ? h('p', { class: 'dim' }, `Showing the first 15 of ${hits.length}. Add more letters to narrow the search.`) : null);
}

function route() {
  const hash = location.hash.slice(1);
  if (hash === 'main') return;
  const obj = /^obj-(\d\.\d+)$/.exec(hash)?.[1];
  search.value = '';
  if (obj && notes.has(obj)) {
    showDomain(domainOf(obj), `obj-${obj}`);
    addRecent({ type: 'notes', id: obj, label: `Notes: ${obj} ${notes.get(obj).title}`, href: `notes.html#obj-${obj}` });
    return;
  }
  const domain = Number(/^domain-(\d)$/.exec(hash)?.[1]);
  showDomain(course.domains.some(d => d.id === domain) ? domain : currentDomain);
}

let timer;
search.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const term = search.value.trim().toLowerCase();
    if (term.length < 2) showDomain(currentDomain);
    else showResults(term);
  }, 180);
});

try {
  [course, checks, { scenarios }] = await Promise.all([loadJSON('course.json'), loadJSON('checks.json'), loadModule('pbq-scenarios.js')]);
  const files = await Promise.all(course.domains.map(d => loadText(`notes/domain${d.id}.md`)));
  notes = new Map(files.flatMap(parseNotes).map(o => [o.id, o]));
  // Following a link to the current hash again should still scroll there.
  nav.addEventListener('click', e => {
    const link = e.target.closest('[data-obj]');
    if (link && link.getAttribute('href') === location.hash) route();
  });
  window.addEventListener('hashchange', route);
  route();
} catch (error) {
  fail(main, error);
}
