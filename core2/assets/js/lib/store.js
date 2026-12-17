// Progress for the current course, saved in this browser only. Each course has its own key.
import { course } from './courses.js';

export const KEY = course.storageKey;

export function emptyProgress() {
  return {
    v: 1,
    objectives: {},   // id -> { done, check: { best, total }, at }
    pbq: {},          // id -> { best, attempts, solved, at }
    exams: [],        // newest first
    examInProgress: null,
    cards: {},        // card id -> 'know' | 'practice' | 'again'
    bookmarks: { cards: [], objectives: [] },
    challenges: {},   // command challenge id -> true
    security: {},     // security task id -> true
    answers: {},      // Core 1 practice question id -> answered correctly (written by core1/progress.js)
    recent: []        // { type, id, label, href, at }, newest first
  };
}

const kind = v => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);

// Keep only fields whose shape matches, so damaged or old data never breaks a page.
export function normalize(raw) {
  const out = emptyProgress();
  if (kind(raw) !== 'object') return out;
  for (const key of Object.keys(out)) {
    if (key === 'examInProgress') {
      if (kind(raw[key]) === 'object' && Array.isArray(raw[key].questions)) out[key] = raw[key];
    } else if (kind(raw[key]) === kind(out[key])) {
      out[key] = raw[key];
    }
  }
  if (!Array.isArray(out.bookmarks.cards)) out.bookmarks.cards = [];
  if (!Array.isArray(out.bookmarks.objectives)) out.bookmarks.objectives = [];
  return out;
}

let memory = null; // fallback when storage is blocked (private mode, quota)

export function load() {
  try {
    const raw = globalThis.localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
    return emptyProgress();
  } catch {
    return memory ? normalize(memory) : emptyProgress();
  }
}

export function save(data) {
  memory = data;
  try {
    globalThis.localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function update(mutate) {
  const data = load();
  mutate(data);
  save(data);
  return data;
}

export function reset() {
  memory = null;
  try { globalThis.localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}

export function addRecent(entry) {
  update(d => {
    d.recent = [{ ...entry, at: Date.now() }, ...d.recent.filter(r => !(r.type === entry.type && r.id === entry.id))].slice(0, 8);
  });
}

export function setObjectiveDone(id, done) {
  update(d => { d.objectives[id] = { ...d.objectives[id], done, at: Date.now() }; });
}

export function recordCheck(id, score, total) {
  update(d => {
    const prev = d.objectives[id] || {};
    const best = Math.max(prev.check?.best ?? 0, score);
    d.objectives[id] = { ...prev, check: { best, total }, done: prev.done || score === total, at: Date.now() };
  });
}

export function recordPbq(id, percent, passed) {
  update(d => {
    const prev = d.pbq[id] || { best: 0, attempts: 0, solved: false };
    d.pbq[id] = { best: Math.max(prev.best, percent), attempts: prev.attempts + 1, solved: prev.solved || passed, at: Date.now() };
  });
}

export function recordExam(result) {
  update(d => {
    d.exams = [result, ...d.exams].slice(0, 25);
    d.examInProgress = null;
  });
}

export function setCard(id, status) {
  update(d => { d.cards[id] = status; });
}

export function toggleBookmark(type, id) {
  const data = update(d => {
    const list = d.bookmarks[type];
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
  });
  return data.bookmarks[type].includes(id);
}

// Completion per domain from the course map: objectives marked done out of all objectives.
export function domainProgress(data, course) {
  return course.domains.map(domain => {
    const total = domain.objectives.length;
    const done = domain.objectives.filter(o => data.objectives[o.id]?.done).length;
    return { id: domain.id, name: domain.name, weight: domain.weight, done, total, percent: total ? Math.round((done / total) * 100) : 0 };
  });
}
