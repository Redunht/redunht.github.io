// Core 1 dashboard: official objectives as a checklist, plus results saved by the Core 1 tools (core1/progress.js).
import { h, loadJSON } from '../lib/dom.js';
import { renderLayout, pageHead, fail } from '../lib/layout.js';
import { load, reset, setObjectiveDone, addRecent, domainProgress } from '../lib/store.js';
import { course as track } from '../lib/courses.js';

const { main } = renderLayout({ page: 'index.html' });
const percent = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const external = { target: '_blank', rel: 'noopener noreferrer' };
const notes = o => `../messer/index.html#${o.notes}`;

function render(course) {
  const data = load();
  const objectives = course.domains.flatMap(d => d.objectives);
  const done = objectives.filter(o => data.objectives[o.id]?.done).length;
  const next = objectives.find(o => !data.objectives[o.id]?.done);
  const answers = Object.entries(data.answers);
  const right = list => list.filter(([, ok]) => ok).length;
  const total = course.domains.reduce((n, d) => n + d.practiceQuestions, 0);
  const solved = course.pbqs.filter(id => data.pbq[id]?.solved).length;

  const stat = (id, title, big, detail, href, action) => h('div', { class: 'card', id },
    h('h3', {}, title), h('p', { class: 'stat' }, big), h('p', { class: 'dim' }, detail), h('a', { class: 'btn small', href }, action));
  const studied = o => () => addRecent({ type: 'objective', id: o.id, label: `${o.id} ${o.title}`, href: notes(o) });

  const stats = h('div', { class: 'grid' },
    stat('stat-course', 'Course completion', `${percent(done, objectives.length)}%`, `${done} of ${objectives.length} objectives complete`, next ? notes(next) : '../messer/index.html', next ? `Continue with ${next.id}` : 'Review the notes'),
    stat('stat-exam', 'Practice questions', answers.length ? `${percent(right(answers), answers.length)}%` : '—', answers.length ? `correct · ${answers.length} of ${total} answered` : `${total} questions, none answered yet`, '../practice/index.html', 'Practice questions'),
    stat('stat-pbq', 'PBQ Simulator', `${solved}/${course.pbqs.length}`, 'solved', '../messer/pbq.html', 'Open the simulator'));

  const list = domainProgress(data, course).map((d, i) => {
    const domain = course.domains[i];
    const mine = answers.filter(([id]) => id.startsWith(`D${d.id}-`));
    return h('details', { class: 'card', 'data-domain': d.id, open: next ? next.id.startsWith(`${d.id}.`) : d.id === 1 },
      h('summary', {}, h('strong', {}, `${d.id}.0 ${d.name}`), h('span', { class: 'dim' }, ` · ${d.weight}% of exam · ${d.done}/${d.total} complete · practice accuracy ${mine.length ? `${percent(right(mine), mine.length)}%` : 'no data yet'}`)),
      h('div', { class: `bar d${d.id}`, role: 'progressbar', 'aria-label': `${d.name}: objectives complete`, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': d.percent }, h('i', { style: `width:${d.percent}%` })),
      h('ul', { class: 'checklist' }, domain.objectives.map(o => h('li', { class: 'objective-row' },
        h('input', { type: 'checkbox', id: `done-${o.id}`, 'aria-label': `Objective ${o.id} complete`, checked: data.objectives[o.id]?.done, onchange: e => { setObjectiveDone(o.id, e.target.checked); draw(course, `done-${o.id}`); } }),
        h('a', { href: notes(o), onclick: studied(o) }, `${o.id} ${o.title}`)))));
  });

  const tools = h('div', { class: 'card', id: 'tools' }, h('h2', {}, 'More Core 1 tools'),
    h('ul', {}, track.pages.slice(4).map(([href, label]) => h('li', {}, h('a', { href }, label)))));

  const recent = h('div', { class: 'card', id: 'recent' }, h('h2', {}, 'Recently studied'),
    data.recent.length ? h('ul', { class: 'checklist' }, data.recent.map(r => h('li', {}, h('a', { href: r.href }, r.label)))) : h('p', { class: 'dim' }, 'Nothing yet. Open an objective from the list.'));

  const confirmBox = h('div', { 'aria-live': 'polite' });
  const resetCard = h('div', { class: 'card' }, h('h2', {}, 'Your data'),
    h('p', { class: 'dim' }, 'Core 1 progress is stored only in this browser. Other courses are not affected by a reset.'),
    h('button', { type: 'button', class: 'btn danger', id: 'reset-progress', onclick: () => {
      confirmBox.replaceChildren(h('div', { class: 'callout bad' }, h('p', {}, 'Delete all Core 1 progress in this browser? This cannot be undone.'),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn danger', id: 'reset-yes', onclick: () => { reset(); draw(course); } }, 'Yes, delete it'),
          h('button', { type: 'button', class: 'btn', id: 'reset-no', onclick: () => confirmBox.replaceChildren() }, 'Cancel'))));
    } }, 'Reset Core 1 progress'), confirmBox);

  return [stats, h('div', { class: 'spacer' }), h('div', { class: 'two-col' },
    h('div', { class: 'stack', id: 'objectives' }, h('h2', {}, 'Objectives by domain'), h('p', { class: 'dim' }, 'Open an objective to read its notes. Tick it when you know it.'), list),
    h('div', { class: 'stack' }, recent, tools, resetCard))];
}

const content = h('div', { id: 'dashboard' });
function draw(course, focus) {
  const open = [...content.querySelectorAll('details[open]')].map(d => d.dataset.domain);
  content.replaceChildren(...render(course));
  if (focus) {
    content.querySelectorAll('details').forEach(d => { d.open = open.includes(d.dataset.domain); });
    document.getElementById(focus)?.focus({ preventScroll: true });
  }
}

try {
  const course = await loadJSON('course.json');
  main.append(
    pageHead(`${track.name} Dashboard`, track.about, track.badge),
    h('p', { class: 'dim' }, `${course.follows} Check the `, h('a', { href: course.officialPage, ...external }, 'official CompTIA A+ Core 1 page'), ' for current exam details.'),
    content);
  draw(course);
  window.addEventListener('pageshow', e => { if (e.persisted) draw(course); });
} catch (error) {
  fail(main, error);
}
