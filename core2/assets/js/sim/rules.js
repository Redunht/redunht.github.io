// Declarative checks used to mark PBQs and security exercises. Pure functions: no DOM.

// "disks[id=1].parts[letter=D].fs" walks objects and picks array items by a property.
export function get(source, path) {
  let current = source;
  for (const segment of String(path).match(/[^.[\]]+(\[[^\]]*\])?/g) || []) {
    if (current === null || current === undefined) return undefined;
    const [, name, key, value] = segment.match(/^([^[]+)(?:\[([^=\]]+)=([^\]]*)\])?$/);
    current = current[name];
    if (key !== undefined) {
      current = Array.isArray(current) ? current.find(item => norm(item?.[key]) === norm(value)) : undefined;
    }
  }
  return current;
}

const norm = v => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().toLowerCase() : v);

// Index of the first successful command matching the pattern, or -1.
function ranIndex(state, pattern, from = 0) {
  const re = new RegExp(pattern, 'i');
  return (state.history || []).findIndex((h, i) => i >= from && h.ok && re.test(h.cmd));
}

const matchesAll = (item, where) => Object.entries(where).every(([key, want]) =>
  (want && typeof want === 'object' && want.re !== undefined
    ? new RegExp(want.re, 'i').test(String(item?.[key] ?? ''))
    : norm(item?.[key]) === norm(want)));

export function test(state, c) {
  if (c.all) return c.all.every(x => test(state, x));
  if (c.any) return c.any.some(x => test(state, x));
  if (c.not) return !test(state, c.not);
  if (c.ran) return ranIndex(state, c.ran) >= 0;
  if (c.order) {
    let from = 0;
    return c.order.every(pattern => {
      const i = ranIndex(state, pattern, from);
      from = i + 1;
      return i >= 0;
    });
  }
  const value = get(state, c.path);
  if ('eq' in c) return norm(value) === norm(c.eq);
  if ('ne' in c) return norm(value) !== norm(c.ne);
  if ('in' in c) return c.in.map(norm).includes(norm(value));
  if ('match' in c) return new RegExp(c.match, 'i').test(String(value ?? ''));
  if ('gte' in c) return Number(value) >= c.gte;
  if ('lte' in c) return Number(value) <= c.lte;
  if ('exists' in c) return (value !== undefined && value !== null) === c.exists;
  if ('includes' in c) return Array.isArray(value) && value.map(norm).includes(norm(c.includes));
  if ('excludes' in c) return Array.isArray(value) && !value.map(norm).includes(norm(c.excludes));
  if ('some' in c) return Array.isArray(value) && value.some(item => matchesAll(item, c.some));
  if ('none' in c) return Array.isArray(value) && !value.some(item => matchesAll(item, c.none));
  throw new Error(`Unknown check: ${JSON.stringify(c)}`);
}

export const PASS_MARK = 80;

export function score(scenario, state) {
  const checks = scenario.checks.map(c => ({ label: c.label, passed: test(state, c), weight: c.weight || 1 }));
  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  const penalties = (scenario.penalties || [])
    .filter(p => test(state, p))
    .map(p => ({ label: p.label, points: p.points || 20, critical: Boolean(p.critical) }));
  let percent = Math.round((100 * earned) / total) - penalties.reduce((sum, p) => sum + p.points, 0);
  const critical = penalties.some(p => p.critical);
  if (critical) percent = Math.min(percent, 50);
  percent = Math.max(0, Math.min(100, percent));
  return { checks, penalties, percent, passed: percent >= PASS_MARK && !critical };
}

// Longest run of items that are in the right relative order, as a share of the list.
export function scoreOrder(answer, correct) {
  const rows = answer.length + 1;
  const table = Array.from({ length: rows }, () => new Array(correct.length + 1).fill(0));
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j <= correct.length; j++) {
      table[i][j] = answer[i - 1] === correct[j - 1] ? table[i - 1][j - 1] + 1 : Math.max(table[i - 1][j], table[i][j - 1]);
    }
  }
  return Math.round((100 * table[answer.length][correct.length]) / correct.length);
}
