// Multiple-choice and multiple-response questions, shared by knowledge checks and practice exams.
import { h } from './dom.js';

export const isMulti = q => Array.isArray(q.answer);
export const correctSet = q => (isMulti(q) ? q.answer : [q.answer]);

export function isCorrect(q, picked = []) {
  const want = correctSet(q);
  return picked.length === want.length && want.every(i => picked.includes(i));
}

/**
 * order:   display order of option indexes (keeps stored answers independent of shuffling)
 * picked:  option indexes the learner has chosen
 * reveal:  show which options are right and the explanation
 */
export function renderQuestion(q, { name, number, order, picked = [], reveal = false, onChange, extra } = {}) {
  const multi = isMulti(q);
  const want = correctSet(q);
  let chosen = [...picked];
  const options = (order || q.options.map((_, i) => i)).map(i => {
    const right = want.includes(i);
    const wrong = chosen.includes(i) && !right;
    const input = h('input', {
      type: multi ? 'checkbox' : 'radio',
      name,
      value: i,
      checked: chosen.includes(i),
      disabled: reveal,
      onchange: e => {
        if (multi) chosen = e.target.checked ? [...chosen, i] : chosen.filter(x => x !== i);
        else chosen = [i];
        onChange?.(chosen);
      }
    });
    return h('label', { class: `opt ${reveal && right ? 'is-correct' : ''} ${reveal && wrong ? 'is-wrong' : ''}`.trim() },
      input, h('span', {}, q.options[i]),
      reveal && (right || wrong) ? h('span', { class: 'mark' }, right ? (chosen.includes(i) ? '✓ Correct' : '✓ Correct answer') : '✗ Your answer') : null);
  });
  return h('fieldset', { class: 'q' },
    h('legend', {}, number ? `Question ${number}` : 'Question', multi ? ` · choose ${want.length}` : ''),
    q.scenario ? h('p', { class: 'scenario-text' }, q.scenario) : null,
    h('p', { class: 'q-text' }, q.question),
    options,
    reveal ? h('div', { class: `callout ${isCorrect(q, chosen) ? 'ok' : 'bad'}` }, h('strong', {}, isCorrect(q, chosen) ? 'Correct. ' : chosen.length ? 'Not quite. ' : 'Not answered. '), q.explanation) : null,
    extra || null);
}
