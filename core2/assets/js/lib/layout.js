// Shared page frame: header with the course switch, sidebar and main area.
import { h, append } from './dom.js';
import { COURSES, course } from './courses.js';

export function renderLayout({ page, headerTools, sidebar } = {}) {
  const main = h('main', { class: 'main', id: 'main', tabindex: '-1' });
  const nav = h('nav', { class: 'sidebar', id: 'sidebar', 'aria-label': course.name },
    h('div', { class: 'nav-header' }, `${course.name} · ${course.code}`),
    course.pages.map(([href, label]) => h('a', { class: 'nav-item', href, 'aria-current': href === page ? 'page' : false }, label)),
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
    h('a', { class: 'logo', href: 'index.html' }, `${course.name} `, h('span', {}, course.code)),
    h('div', { class: 'core-switch', role: 'group', 'aria-label': 'Choose exam' },
      Object.values(COURSES).map(c => h('a', { href: `../${c.dir}/index.html`, 'aria-current': c === course ? 'true' : false }, c.tab))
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
