import { h, clear, loadJSON, shuffle } from '../lib/dom.js';
import { renderLayout, pageHead, fail } from '../lib/layout.js';
import { load, setCard, toggleBookmark, addRecent } from '../lib/store.js';

const { main } = renderLayout({ page: 'flashcards.html' });
const DECKS = { terms: 'Terms and definitions', commands: 'Command memorization', security: 'Security terminology', troubleshooting: 'Windows troubleshooting' };
const STATUS = { know: 'Know it', practice: 'Need practice', again: 'Review again' };
const FILTERS = { all: 'All cards', unrated: 'Not yet rated', again: 'Review again', practice: 'Need practice', know: 'Know it', bookmarked: 'Bookmarked' };

let cards = [];
let queue = [];
let index = 0;
let flipped = false;
let deck = '';
let filter = 'all';
let random = false;

const stage = h('div', { class: 'stack' });
const summary = h('div', { class: 'card', id: 'summary' });

const select = (id, label, options, value, onchange) => h('label', { class: 'row', for: id }, label, h('select', { id, value, onchange: e => onchange(e.target.value) }, Object.entries(options).map(([v, text]) => h('option', { value: v }, text))));

function rebuild() {
  const data = load();
  queue = cards.filter(c => {
    if (deck && c.deck !== deck) return false;
    if (filter === 'all') return true;
    if (filter === 'unrated') return !data.cards[c.id];
    if (filter === 'bookmarked') return data.bookmarks.cards.includes(c.id);
    return data.cards[c.id] === filter;
  });
  if (random) queue = shuffle(queue);
  index = 0;
  flipped = false;
  draw();
}

function move(step) {
  index = Math.max(0, Math.min(queue.length, index + step));
  flipped = false;
  draw();
}

function rate(status) {
  const card = queue[index];
  if (!card) return;
  setCard(card.id, status);
  addRecent({ type: 'flashcards', id: card.deck, label: `Flashcards: ${DECKS[card.deck]}`, href: `flashcards.html#${card.deck}` });
  move(1);
}

function bookmark() {
  if (!queue[index]) return;
  toggleBookmark('cards', queue[index].id);
  draw();
}

function flip() {
  if (!queue[index]) return;
  flipped = !flipped;
  draw();
}

function drawSummary() {
  const data = load();
  const scope = cards.filter(c => !deck || c.deck === deck);
  const count = s => scope.filter(c => data.cards[c.id] === s).length;
  const known = count('know');
  clear(summary).append(
    h('h3', {}, deck ? DECKS[deck] : 'All decks'),
    h('p', {}, `${known} of ${scope.length} marked Know it · ${count('practice')} need practice · ${count('again')} to review · ${scope.filter(c => !data.cards[c.id]).length} not rated`),
    h('div', { class: 'bar' }, h('i', { style: `width:${scope.length ? (known / scope.length) * 100 : 0}%` })));
}

function draw() {
  const focused = stage.contains(document.activeElement) ? document.activeElement.id : null;
  clear(stage);
  drawSummary();
  const card = queue[index];
  if (!card) {
    stage.append(h('div', { class: 'card', id: 'done' },
      h('h2', {}, queue.length ? 'End of this set' : 'No cards match'),
      h('p', {}, queue.length ? `You went through ${queue.length} cards.` : 'Change the deck or filter to see cards.'),
      queue.length ? h('button', { type: 'button', class: 'btn primary', id: 'restart', onclick: rebuild }, 'Start again') : null));
    return;
  }
  const data = load();
  const marked = data.bookmarks.cards.includes(card.id);
  const rating = data.cards[card.id];
  stage.append(
    h('p', { class: 'dim', id: 'position' }, `Card ${index + 1} of ${queue.length} · ${DECKS[card.deck]}${rating ? ` · marked “${STATUS[rating]}”` : ''}`),
    h('button', { type: 'button', class: 'flashcard', id: 'card', 'aria-live': 'polite', onclick: flip },
      flipped
        ? [h('span', { class: 'dim' }, card.front), h('span', { class: 'back' }, card.back)]
        : [h('span', { class: 'front' }, card.front), h('span', { class: 'dim' }, 'Select to show the answer')]),
    h('div', { class: 'row' }, Object.entries(STATUS).map(([id, label]) => h('button', { type: 'button', class: 'btn', id: `rate-${id}`, 'aria-pressed': String(rating === id), onclick: () => rate(id) }, label))),
    h('div', { class: 'row between' },
      h('button', { type: 'button', class: 'btn small', id: 'prev', disabled: index === 0, onclick: () => move(-1) }, '← Previous'),
      h('button', { type: 'button', class: 'btn small', id: 'bookmark', 'aria-pressed': String(marked), onclick: bookmark }, marked ? '★ Bookmarked' : '☆ Bookmark'),
      h('a', { class: 'btn small', href: `notes.html#obj-${card.objective}` }, `Notes ${card.objective}`),
      h('button', { type: 'button', class: 'btn small', id: 'next', onclick: () => move(1) }, 'Skip →')));
  if (focused) stage.querySelector(`#${focused}`)?.focus({ preventScroll: true });
}

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, select, textarea')) return;
  if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button, a')) { e.preventDefault(); flip(); }
  else if (e.key === '1') rate('know');
  else if (e.key === '2') rate('practice');
  else if (e.key === '3') rate('again');
  else if (e.key.toLowerCase() === 'b') bookmark();
  else if (e.key === 'ArrowRight') move(1);
  else if (e.key === 'ArrowLeft') move(-1);
});

main.append(pageHead('Flashcards', 'Terms, commands, security and troubleshooting vocabulary. Your ratings are saved in this browser.', 'Core 2 tool'));
try {
  cards = (await loadJSON('flashcards.json')).cards;
  const hash = location.hash.slice(1);
  if (DECKS[hash]) deck = hash;
  else if (hash === 'bookmarked') filter = 'bookmarked';
  main.append(
    h('div', { class: 'row' },
      select('deck', 'Deck', { '': 'All decks', ...DECKS }, deck, v => { deck = v; rebuild(); }),
      select('filter', 'Show', FILTERS, filter, v => { filter = v; rebuild(); }),
      h('button', { type: 'button', class: 'btn', id: 'random', 'aria-pressed': 'false', onclick: e => { random = !random; e.currentTarget.setAttribute('aria-pressed', String(random)); rebuild(); } }, '🔀 Random mode')),
    h('div', { class: 'spacer' }),
    stage,
    h('p', { class: 'dim' }, 'Keyboard: Space flips, 1 Know it, 2 Need practice, 3 Review again, B bookmarks, ← → move.'),
    summary);
  rebuild();
} catch (error) {
  fail(main, error);
}
