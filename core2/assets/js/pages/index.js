import { h, loadJSON, loadModule } from '../lib/dom.js';
import { renderLayout, pageHead, fail } from '../lib/layout.js';
import { load, reset, domainProgress } from '../lib/store.js';
import { course as track } from '../lib/courses.js';

const { main } = renderLayout({ page: 'index.html' });
let scenarios;
let challenges = [];     // Core 2 only
let labs = [];           // Core 2 only
const percent = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const date = at => new Date(at).toLocaleDateString(undefined, { dateStyle: 'medium' });
const bar = (value, label, cls = '') => h('div', { class: `bar ${cls}`.trim(), role: 'progressbar', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': value }, h('i', { style: `width:${value}%` }));

const stat = (id, title, big, detail, href, action) => h('div', { class: 'card', id },
  h('h3', {}, title), h('p', { class: 'stat' }, big), h('p', { class: 'dim' }, detail), h('a', { class: 'btn small', href }, action));

function render(course, cards) {
  const data = load();
  const objectives = course.domains.flatMap(d => d.objectives);
  const done = objectives.filter(o => data.objectives[o.id]?.done).length;
  const attempted = scenarios.filter(s => data.pbq[s.id]);
  const solved = attempted.filter(s => data.pbq[s.id].solved).length;
  const average = attempted.length ? Math.round(attempted.reduce((n, s) => n + data.pbq[s.id].best, 0) / attempted.length) : 0;
  const best = data.exams.reduce((n, e) => Math.max(n, e.percent), 0);
  const known = cards.filter(c => data.cards[c.id] === 'know').length;
  const commandsDone = challenges.filter(c => data.challenges[c.id]).length;
  const securityTasks = labs.flatMap(l => l.tasks);
  const securityDone = securityTasks.filter(t => data.security[t.id]).length;
  const nextObjective = objectives.find(o => !data.objectives[o.id]?.done);

  const stats = h('div', { class: 'grid' },
    stat('stat-course', 'Course completion', `${percent(done, objectives.length)}%`, `${done} of ${objectives.length} objectives complete`, nextObjective ? `notes.html#obj-${nextObjective.id}` : 'notes.html', nextObjective ? `Continue with ${nextObjective.id}` : 'Review the notes'),
    stat('stat-pbq', 'PBQ performance', `${solved}/${scenarios.length}`, attempted.length ? `solved · ${attempted.length} attempted · average best ${average}%` : 'solved · none attempted yet', 'pbq.html', 'Open the simulator'),
    stat('stat-exam', 'Practice exams', data.exams.length ? `${data.exams[0].percent}%` : '—', data.exams.length ? `latest · best ${best}% · ${data.exams.length} saved` : 'No attempts yet', 'exam.html', data.examInProgress ? 'Resume your exam' : 'Take an exam'),
    stat('stat-cards', 'Flashcards', `${known}/${cards.length}`, `marked Know it · ${cards.filter(c => data.cards[c.id] && data.cards[c.id] !== 'know').length} to revisit`, 'flashcards.html', 'Study cards'),
    track.windowsLabs ? [
      stat('stat-commands', 'Command Center', `${commandsDone}/${challenges.length}`, 'challenges solved', 'commands.html', 'Practise commands'),
      stat('stat-security', 'Security Simulator', `${securityDone}/${securityTasks.length}`, 'tasks passed', 'security.html', 'Open the labs')] : null,
    Object.entries(track.labs || {}).map(([id, [name]]) => {
      const list = scenarios.filter(s => s.lab === id);
      return stat(`stat-${id}`, name, `${list.filter(s => data.pbq[s.id]?.solved).length}/${list.length}`, 'tasks passed', `${id}.html`, 'Open the lab');
    }));

  const domains = h('div', { class: 'card', id: 'domains' }, h('h2', {}, 'Progress by exam domain'),
    domainProgress(data, course).map(d => {
      const pbqs = scenarios.filter(s => s.domain === d.id);
      let right = 0;
      let asked = 0;
      data.exams.forEach(e => e.domains?.forEach(x => { if (x.id === d.id) { right += x.correct; asked += x.total; } }));
      return h('div', { class: 'domain-score', 'data-domain': d.id },
        h('div', { class: 'row between' }, h('a', { href: `notes.html#domain-${d.id}` }, `${d.id}.0 ${d.name}`), h('span', { class: 'tag' }, `${d.weight}% of exam`)),
        bar(d.percent, `${d.name}: objectives complete`, `d${d.id}`),
        h('p', { class: 'dim' }, `Objectives ${d.done}/${d.total} · PBQs solved ${pbqs.filter(s => data.pbq[s.id]?.solved).length}/${pbqs.length} · Exam accuracy ${asked ? `${percent(right, asked)}%` : 'no data yet'}`));
    }));

  const recent = h('div', { class: 'card', id: 'recent' }, h('h2', {}, 'Recently studied'),
    data.recent.length
      ? h('ul', { class: 'checklist' }, data.recent.map(r => h('li', { class: 'row between' }, h('a', { href: r.href }, r.label), h('span', { class: 'dim' }, date(r.at)))))
      : h('p', { class: 'dim' }, 'Nothing yet. Start with the course notes.'));

  const retry = attempted.filter(s => !data.pbq[s.id].solved).slice(0, 6);
  const saved = data.bookmarks.objectives.map(id => objectives.find(o => o.id === id)).filter(Boolean);
  const revisit = h('div', { class: 'card', id: 'revisit' }, h('h2', {}, 'Revisit'),
    h('h3', {}, 'Bookmarked objectives'),
    saved.length ? h('ul', { class: 'checklist' }, saved.map(o => h('li', {}, h('a', { href: `notes.html#obj-${o.id}` }, `${o.id} ${o.title}`)))) : h('p', { class: 'dim' }, 'None bookmarked.'),
    h('p', {}, data.bookmarks.cards.length ? h('a', { href: 'flashcards.html#bookmarked' }, `${data.bookmarks.cards.length} bookmarked flashcard${data.bookmarks.cards.length === 1 ? '' : 's'}`) : h('span', { class: 'dim' }, 'No bookmarked flashcards.')),
    retry.length ? [h('h3', {}, 'PBQs to retry'), h('ul', { class: 'checklist' }, retry.map(s => h('li', {}, h('a', { href: `pbq.html#${s.id}` }, `${s.title} · best ${data.pbq[s.id].best}%`))))] : null);

  const exams = data.exams.length ? h('div', { class: 'card', id: 'exam-history' }, h('h2', {}, 'Practice exam scores'),
    h('ul', { class: 'checklist' }, data.exams.slice(0, 5).map(e => h('li', { class: 'row between' }, h('span', {}, `${date(e.at)} · ${e.mode === 'timed' ? 'Timed' : 'Study'} · ${e.correct}/${e.total}`), h('strong', {}, `${e.percent}%`))))) : null;

  const decks = h('div', { class: 'card', id: 'decks' }, h('h2', {}, 'Flashcard progress'),
    Object.entries(track.decks).map(([id, name]) => {
      const list = cards.filter(c => c.deck === id);
      const n = list.filter(c => data.cards[c.id] === 'know').length;
      return h('div', { class: 'domain-score' }, h('div', { class: 'row between' }, h('a', { href: `flashcards.html#${id}` }, name), h('span', { class: 'dim' }, `${n}/${list.length}`)), bar(percent(n, list.length), `${name}: cards known`));
    }));

  const confirmBox = h('div', { 'aria-live': 'polite' });
  const resetCard = h('div', { class: 'card' }, h('h2', {}, 'Your data'),
    h('p', { class: 'dim' }, `${track.name} progress is stored only in this browser. Clearing site data removes it, and it does not follow you to other devices. Other courses are not affected.`),
    h('button', { type: 'button', class: 'btn danger', id: 'reset-progress', onclick: () => {
      confirmBox.replaceChildren(h('div', { class: 'callout bad' }, h('p', {}, `Delete all ${track.name} progress in this browser? This cannot be undone.`),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn danger', id: 'reset-yes', onclick: () => { reset(); draw(course, cards); } }, 'Yes, delete it'),
          h('button', { type: 'button', class: 'btn', id: 'reset-no', onclick: () => confirmBox.replaceChildren() }, 'Cancel'))));
    } }, `Reset ${track.name} progress`), confirmBox);

  return [stats, h('div', { class: 'spacer' }),
    h('div', { class: 'two-col' }, h('div', { class: 'stack' }, domains, exams, decks), h('div', { class: 'stack' }, recent, revisit, resetCard))];
}

const content = h('div', { id: 'dashboard' });
function draw(course, cards) {
  content.replaceChildren(...render(course, cards));
}

try {
  const [course, flashcards, pbq] = await Promise.all([loadJSON('course.json'), loadJSON('flashcards.json'), loadModule('pbq-scenarios.js')]);
  scenarios = pbq.scenarios;
  if (track.windowsLabs) [{ challenges }, { labs }] = await Promise.all([loadModule('commands.js'), loadModule('security-labs.js')]);
  main.append(
    pageHead(`${track.name} Dashboard`, track.about, track.badge),
    h('p', { class: 'dim' }, 'Study material and questions here are original. Check the ', h('a', { href: course.officialPage, target: '_blank', rel: 'noopener noreferrer' }, `official CompTIA ${track.name} page`), ' for current exam details.', course.follows ? ` ${course.follows}` : null),
    content);
  draw(course, flashcards.cards);
  window.addEventListener('pageshow', e => { if (e.persisted) draw(course, flashcards.cards); });
} catch (error) {
  fail(main, error);
}
