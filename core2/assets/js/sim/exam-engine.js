// Pure practice-exam logic: pool building, weighted random selection and grading.
import { shuffle } from '../lib/dom.js';
import { isCorrect } from '../lib/questions.js';

// Stable id from the question text, so editing or reordering the data does not corrupt history.
export function questionId(text) {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return `q${(n >>> 0).toString(36)}`;
}

// sources: objects keyed by objective id, each holding a list of questions.
export function buildPool(course, ...sources) {
  const domainOf = {};
  course.domains.forEach(d => d.objectives.forEach(o => { domainOf[o.id] = d.id; }));
  const pool = new Map();
  for (const source of sources) {
    for (const [objective, list] of Object.entries(source)) {
      for (const q of list) {
        if (!domainOf[objective]) continue;
        const id = questionId(q.question);
        pool.set(id, { ...q, id, objective, domain: domainOf[objective] });
      }
    }
  }
  return pool;
}

// Questions per domain, proportional to the official weighting and capped by what exists.
export function quotas(course, available, count, domainIds) {
  const chosen = course.domains.filter(d => domainIds.includes(d.id));
  const out = Object.fromEntries(chosen.map(d => [d.id, 0]));
  let left = Math.min(count, chosen.reduce((n, d) => n + (available[d.id] || 0), 0));
  while (left > 0) {
    const open = chosen.filter(d => out[d.id] < (available[d.id] || 0));
    const weight = open.reduce((n, d) => n + d.weight, 0);
    const shares = open.map(d => ({ d, exact: (left * d.weight) / weight }));
    let given = 0;
    for (const s of shares) {
      const n = Math.min(Math.floor(s.exact), available[s.d.id] - out[s.d.id]);
      out[s.d.id] += n;
      given += n;
    }
    if (!given) {
      // Only remainders are left: hand them out one at a time, largest first.
      shares.sort((a, b) => (b.exact % 1) - (a.exact % 1) || b.d.weight - a.d.weight);
      for (const s of shares.slice(0, left)) { out[s.d.id]++; given++; }
    }
    left -= given;
  }
  return out;
}

export function buildExam(course, pool, { count, domains, rng = Math.random }) {
  const all = [...pool.values()];
  const available = {};
  all.forEach(q => { available[q.domain] = (available[q.domain] || 0) + 1; });
  const want = quotas(course, available, count, domains);
  const picked = [];
  for (const [domain, n] of Object.entries(want)) {
    // Round-robin over objectives so one topic cannot crowd out the rest.
    const groups = {};
    shuffle(all.filter(q => q.domain === Number(domain) || q.domain === domain), rng).forEach(q => (groups[q.objective] ||= []).push(q));
    const queues = shuffle(Object.values(groups), rng);
    let taken = 0;
    while (taken < n) {
      for (const queue of queues) {
        if (taken < n && queue.length) { picked.push(queue.pop()); taken++; }
      }
    }
  }
  return shuffle(picked, rng).map(q => ({ id: q.id, order: shuffle(q.options.map((_, i) => i), rng), picked: [], flagged: false, checked: false }));
}

export function grade(course, pool, items) {
  const domains = course.domains.map(d => ({ id: d.id, name: d.name, correct: 0, total: 0 }));
  let correct = 0;
  let total = 0;
  const wrong = [];
  for (const item of items) {
    const q = pool.get(item.id);
    if (!q) continue; // question was edited or removed since the attempt
    const domain = domains.find(d => d.id === q.domain);
    total++;
    domain.total++;
    if (isCorrect(q, item.picked)) { correct++; domain.correct++; } else wrong.push(item);
  }
  const percent = (c, t) => (t ? Math.round((c / t) * 100) : 0);
  return { correct, total, percent: percent(correct, total), wrong, domains: domains.filter(d => d.total).map(d => ({ ...d, percent: percent(d.correct, d.total) })) };
}
