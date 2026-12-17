import { h, clear, loadJSON } from '../lib/dom.js';
import { course as track } from '../lib/courses.js';
import { renderLayout, pageHead, fail } from '../lib/layout.js';
import { load, update, recordExam, addRecent } from '../lib/store.js';
import { renderQuestion } from '../lib/questions.js';
import { buildPool, buildExam, grade } from '../sim/exam-engine.js';

const { main } = renderLayout({ page: 'exam.html' });
const view = h('div');
let course;
let pool;
let exam = null;      // the attempt in progress
let timer = null;

const persist = () => update(d => { d.examInProgress = exam; });
const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const date = at => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const stopTimer = () => { clearInterval(timer); timer = null; };
const show = (...nodes) => { clear(view).append(...nodes.flat().filter(Boolean)); window.scrollTo(0, 0); main.scrollTop = 0; };

/* ---------- setup ---------- */

function setup() {
  stopTimer();
  exam = null;
  const data = load();
  const radio = (name, value, label, checked, onchange) => h('label', { class: 'opt' }, h('input', { type: 'radio', name, value, checked, onchange }), h('span', {}, label));
  let mode = 'study';
  const instant = h('input', { type: 'checkbox', id: 'instant', checked: true });
  const note = h('p', { class: 'dim' }, 'Check each answer as you go.');
  const setMode = value => {
    mode = value;
    instant.disabled = value === 'timed';
    if (value === 'timed') instant.checked = false;
    note.textContent = value === 'timed' ? 'Timed mode gives one minute per question and shows answers only at the end.' : 'Check each answer as you go.';
  };
  const count = h('select', { id: 'count' }, [10, 20, 40, 90].map(n => h('option', { value: n }, n === 90 ? '90 (full length)' : String(n))));
  count.value = '20';
  const domainBoxes = course.domains.map(d => h('label', { class: 'opt' }, h('input', { type: 'checkbox', name: 'domain', value: d.id, checked: true, onchange: check }), h('span', {}, `${d.id}. ${d.name} (${d.weight}%)`)));
  const startButton = h('button', { type: 'button', class: 'btn primary', id: 'start', onclick: () => {
    const domains = chosen();
    const questions = buildExam(course, pool, { count: Number(count.value), domains });
    exam = { mode, instant: mode === 'study' && instant.checked, startedAt: Date.now(), deadline: mode === 'timed' ? Date.now() + questions.length * 60000 : null, current: 0, questions };
    persist();
    run();
  } }, 'Start practice exam');
  const warn = h('p', { class: 'callout bad', hidden: true, role: 'alert' }, 'Choose at least one domain.');
  function chosen() { return domainBoxes.map(l => l.querySelector('input')).filter(i => i.checked).map(i => course.domains.find(d => String(d.id) === i.value).id); }
  function check() { const none = !chosen().length; startButton.disabled = none; warn.hidden = !none; }

  const saved = data.examInProgress;
  show(
    saved ? h('div', { class: 'card', id: 'resume-card' }, h('h2', {}, 'Exam in progress'),
      h('p', {}, `${saved.mode === 'timed' ? 'Timed' : 'Study'} attempt with ${saved.questions.length} questions, started ${date(saved.startedAt)}.`),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn primary', id: 'resume', onclick: resume }, 'Resume'),
        h('button', { type: 'button', class: 'btn danger', id: 'discard', onclick: () => { update(d => { d.examInProgress = null; }); setup(); } }, 'Discard'))) : null,
    h('div', { class: 'card' },
      h('h2', {}, saved ? 'Or start a new one' : 'New practice exam'),
      h('p', { class: 'dim' }, `${pool.size} original questions: single answer, multiple response and scenario based.`),
      h('div', { class: 'grid' },
        h('fieldset', {}, h('legend', {}, 'Mode'),
          radio('mode', 'study', 'Study: no time limit', true, () => setMode('study')),
          radio('mode', 'timed', 'Timed exam', false, () => setMode('timed')),
          h('label', { class: 'opt' }, instant, h('span', {}, 'Instant feedback (study mode)')),
          note),
        h('fieldset', {}, h('legend', {}, 'Questions'), h('label', { for: 'count' }, 'How many '), count,
          h('p', { class: 'dim' }, 'Selected domains are mixed in proportion to the official weighting. A single domain may hold fewer than 90.')),
        h('fieldset', {}, h('legend', {}, 'Domains'), domainBoxes)),
      warn,
      startButton),
    history(data));
}

function history(data) {
  if (!data.exams.length) return null;
  return h('div', { class: 'card', id: 'history' }, h('h2', {}, 'Previous attempts'),
    h('ul', { class: 'checklist' }, data.exams.slice(0, 10).map(r => h('li', { class: 'row between' },
      h('span', {}, `${date(r.at)} · ${r.mode === 'timed' ? 'Timed' : 'Study'} · ${r.correct}/${r.total} · ${r.percent}%`),
      r.items ? h('button', { type: 'button', class: 'btn small review-old', onclick: () => results(r) }, 'View results') : null))));
}

/* ---------- running ---------- */

function resume() {
  exam = load().examInProgress;
  if (!exam) return setup();
  exam.questions = exam.questions.filter(q => pool.has(q.id));
  if (!exam.questions.length) { update(d => { d.examInProgress = null; }); return setup(); }
  exam.current = Math.min(exam.current || 0, exam.questions.length - 1);
  if (exam.deadline && Date.now() >= exam.deadline) return finish(true);
  run();
}

function run() {
  stopTimer();
  const timeBox = exam.deadline ? h('strong', { id: 'timer', role: 'timer' }) : null;
  const questionBox = h('div');
  const navBox = h('div', { class: 'q-nav', role: 'group', 'aria-label': 'Jump to question' });
  const confirmBox = h('div', { 'aria-live': 'polite' });
  const status = h('p', { class: 'dim' });

  const tick = () => {
    if (!timeBox) return;
    const left = Math.max(0, Math.ceil((exam.deadline - Date.now()) / 1000));
    timeBox.textContent = `Time left ${clock(left)}`;
    if (!left) finish(true);
  };

  function drawNav() {
    clear(navBox).append(...exam.questions.map((q, i) => h('button', {
      type: 'button',
      class: [q.picked.length ? 'answered' : '', q.flagged ? 'flagged' : '', i === exam.current ? 'current' : ''].join(' ').trim(),
      'aria-label': `Question ${i + 1}${q.picked.length ? ', answered' : ''}${q.flagged ? ', flagged' : ''}`,
      'aria-current': i === exam.current ? 'step' : false,
      onclick: () => go(i)
    }, String(i + 1))));
    status.textContent = `${exam.questions.filter(q => q.picked.length).length} of ${exam.questions.length} answered · ${exam.questions.filter(q => q.flagged).length} flagged`;
  }

  function go(i) {
    exam.current = i;
    persist();
    drawQuestion();
  }

  function drawQuestion() {
    const item = exam.questions[exam.current];
    const q = pool.get(item.id);
    const checkButton = exam.instant && !item.checked ? h('button', { type: 'button', class: 'btn primary', id: 'check', disabled: !item.picked.length, onclick: () => { item.checked = true; persist(); drawQuestion(); } }, 'Check answer') : null;
    clear(confirmBox);
    clear(questionBox).append(
      renderQuestion(q, {
        name: `q-${item.id}`,
        number: exam.current + 1,
        order: item.order,
        picked: item.picked,
        reveal: item.checked,
        onChange: chosen => { item.picked = chosen; persist(); if (checkButton) checkButton.disabled = !chosen.length; drawNav(); }
      }),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn', id: 'prev', disabled: exam.current === 0, onclick: () => go(exam.current - 1) }, '← Previous'),
        checkButton,
        h('button', { type: 'button', class: 'btn', id: 'next', disabled: exam.current === exam.questions.length - 1, onclick: () => go(exam.current + 1) }, 'Next →'),
        h('button', { type: 'button', class: 'btn', id: 'flag', 'aria-pressed': String(item.flagged), onclick: () => { item.flagged = !item.flagged; persist(); drawQuestion(); } }, item.flagged ? '⚑ Flagged' : '⚐ Flag for review')));
    drawNav();
  }

  function askFinish() {
    const open = exam.questions.filter(q => !q.picked.length).length;
    if (!open) return finish(false);
    clear(confirmBox).append(h('div', { class: 'callout' },
      h('p', {}, `${open} question${open === 1 ? ' is' : 's are'} unanswered and will count as incorrect.`),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn danger', id: 'finish-yes', onclick: () => finish(false) }, 'Finish anyway'),
        h('button', { type: 'button', class: 'btn', onclick: () => clear(confirmBox) }, 'Keep working'))));
  }

  show(
    h('div', { class: 'row between' }, h('strong', {}, exam.mode === 'timed' ? 'Timed exam' : 'Study mode'), timeBox),
    questionBox,
    h('div', { class: 'card' }, status, navBox,
      h('div', { class: 'spacer' }),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn primary', id: 'finish', onclick: askFinish }, 'Finish exam'),
        h('button', { type: 'button', class: 'btn', id: 'leave', onclick: setup }, 'Save and leave')),
      confirmBox));
  drawQuestion();
  if (timeBox) { timer = setInterval(tick, 500); tick(); }
}

/* ---------- results ---------- */

function finish(timeUp) {
  stopTimer();
  const result = grade(course, pool, exam.questions);
  const ended = timeUp && exam.deadline ? exam.deadline : Date.now();
  const record = {
    at: Date.now(),
    mode: exam.mode,
    timeUp,
    seconds: Math.round((ended - exam.startedAt) / 1000),
    correct: result.correct,
    total: result.total,
    percent: result.percent,
    domains: result.domains.map(({ id, correct, total }) => ({ id, correct, total })),
    items: exam.questions.map(({ id, order, picked }) => ({ id, order, picked }))
  };
  exam = null;
  recordExam(record);
  addRecent({ type: 'exam', id: String(record.at), label: `Practice exam: ${record.percent}%`, href: 'exam.html' });
  results(record);
}

function results(record) {
  const result = grade(course, pool, record.items);
  const reviewBox = h('div', { id: 'review' });
  const review = items => {
    clear(reviewBox).append(...(items.length ? items.map(item => {
      const q = pool.get(item.id);
      return renderQuestion(q, {
        name: `r-${item.id}`,
        number: record.items.indexOf(item) + 1,
        order: item.order,
        picked: item.picked,
        reveal: true,
        extra: h('p', {}, h('a', { href: `notes.html#obj-${q.objective}` }, `Study objective ${q.objective} →`))
      });
    }) : [h('p', { class: 'callout ok' }, 'No incorrect answers in this attempt.')]));
    reviewBox.scrollIntoView({ block: 'start' });
  };
  show(
    h('div', { class: 'card', id: 'results' },
      h('h2', {}, 'Results'),
      record.timeUp ? h('p', { class: 'callout' }, 'Time ran out, so the exam was submitted automatically.') : null,
      h('p', { class: 'stat', id: 'score' }, `${record.percent}%`),
      h('p', {}, `${record.correct} of ${record.total} correct · ${clock(record.seconds)} elapsed · ${record.mode === 'timed' ? 'timed' : 'study'} mode`),
      h('p', { class: 'dim' }, 'This is a plain percentage on practice questions. CompTIA reports a scaled score, so it does not predict your exam result.'),
      h('h3', {}, 'By domain'),
      record.domains.map(d => {
        const percent = d.total ? Math.round((d.correct / d.total) * 100) : 0;
        const name = course.domains.find(x => x.id === d.id)?.name ?? d.id;
        return h('div', { class: 'domain-score' },
          h('div', { class: 'row between' }, h('span', {}, `${d.id}. ${name}`), h('span', {}, `${d.correct}/${d.total} · ${percent}%`)),
          h('div', { class: `bar d${d.id}` }, h('i', { style: `width:${percent}%` })));
      }),
      h('div', { class: 'spacer' }),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn primary', id: 'review-wrong', onclick: () => review(result.wrong) }, `Review incorrect (${result.wrong.length})`),
        h('button', { type: 'button', class: 'btn', id: 'review-all', onclick: () => review(record.items.filter(i => pool.has(i.id))) }, 'Review all'),
        h('button', { type: 'button', class: 'btn', id: 'again', onclick: setup }, 'New exam'))),
    reviewBox);
}

/* ---------- start ---------- */

main.append(
  pageHead('Practice Exams', 'Randomized practice with domain scores and explanations.', `${track.name} tool`),
  h('p', { class: 'sim-note' }, 'Practice material written for this site. These are not actual CompTIA exam questions.'),
  view);
try {
  const [c, examQuestions, checks] = await Promise.all([loadJSON('course.json'), loadJSON('exam-questions.json'), loadJSON('checks.json')]);
  course = c;
  pool = buildPool(course, examQuestions, checks);
  setup();
} catch (error) {
  fail(main, error);
}
