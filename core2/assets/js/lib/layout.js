// Shared page frame: header with the Core 1 / Core 2 switch, sidebar and main area.
import { h, append } from './dom.js';

const PAGES = [
  ['index.html', '🏠 Dashboard'],
  ['notes.html', '📘 Course Notes'],
  ['pbq.html', '🖥️ PBQ Simulator'],
  ['commands.html', '⌨️ Windows Command Center'],
  ['security.html', '🔐 Security Simulator'],
  ['exam.html', '📝 Practice Exams'],
  ['flashcards.html', '🗂️ Flashcards']
];

export function renderLayout({ page, headerTools, sidebar } = {}) {
  const main = h('main', { class: 'main', id: 'main', tabindex: '-1' });
  const nav = h('nav', { class: 'sidebar', id: 'sidebar', 'aria-label': 'Core 2' },
    h('div', { class: 'nav-header' }, 'Core 2 · 220-1202'),
    PAGES.map(([href, label]) => h('a', { class: 'nav-item', href, 'aria-current': href === page ? 'page' : false }, label)),
    sidebar || null
  );

  let backdrop = null;
  const menu = h('button', { class: 'hamburger', 'aria-label': 'Menu', 'aria-expanded': 'false', 'aria-controls': 'sidebar' }, '☰');
  const setOpen = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    backdrop?.remove();
    backdrop = null;
    if (open) {
      backdrop = h('button', { class: 'backdrop', 'aria-label': 'Close menu', onclick: () => setOpen(false) });
      document.body.append(backdrop);
    }
  };
  menu.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a, .nav-item')) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setOpen(false); });

  const header = h('header', { class: 'header' },
    menu,
    h('a', { class: 'logo', href: 'index.html' }, 'A+ Core 2 ', h('span', {}, '220-1202')),
    h('div', { class: 'core-switch', role: 'group', 'aria-label': 'Choose exam' },
      h('a', { href: '../messer/index.html' }, 'Core 1'),
      h('a', { href: 'index.html', 'aria-current': 'true' }, 'Core 2')
    ),
    h('div', { class: 'header-tools' }, headerTools || null)
  );

  append(document.body, [
    h('a', { class: 'skip', href: '#main' }, 'Skip to content'),
    header,
    h('div', { class: 'app' }, nav, main)
  ]);
  return { main, nav };
}

export function pageHead(title, description, badge) {
  return h('div', { class: 'page-head' },
    badge ? h('span', { class: 'badge' }, badge) : null,
    h('h1', {}, title),
    description ? h('p', {}, description) : null
  );
}

export function fail(main, error) {
  console.error(error);
  main.append(h('div', { class: 'callout bad', role: 'alert' },
    'This page could not load its study data. ',
    location.protocol === 'file:' ? 'Open the site through a web server (GitHub Pages or a local server), not directly from a file.' : String(error.message || error)
  ));
}
