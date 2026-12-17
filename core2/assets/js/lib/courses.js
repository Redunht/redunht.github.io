// One entry per learning track. Pages pick theirs from <html data-course="...">.
// Every track has its own data folder and its own localStorage key, so content and progress never mix.

const CORE2_PAGES = [
  ['index.html', '🏠 Dashboard'],
  ['notes.html', '📘 Course Notes'],
  ['pbq.html', '🖥️ PBQ Simulator'],
  ['commands.html', '⌨️ Windows Command Center'],
  ['security.html', '🔐 Security Simulator'],
  ['exam.html', '📝 Practice Exams'],
  ['flashcards.html', '🗂️ Flashcards']
];

const CORE1_PAGES = [
  ['index.html', '🏠 Dashboard'],
  ['../messer/index.html', '📘 Course Notes'],
  ['../messer/pbq.html', '🎮 PBQ Simulator'],
  ['../practice/index.html', '📝 Practice Exams'],
  ['../messer/ipv6/index.html', '🌐 IPv6 Shortener'],
  ['../subnetting/index.html', '🧮 Subnetting'],
  ['../pbq/mobo.html', '🧩 Motherboard PBQ'],
  ['../pbq/wan.html', '🛰️ WAN PBQ']
];

const SECPLUS_PAGES = [
  ['index.html', '🏠 Dashboard'],
  ['notes.html', '📘 Course Notes'],
  ['pbq.html', '🖥️ All Performance Tasks'],
  ['incident.html', '🚨 Incident & Threat Lab'],
  ['architecture.html', '🏗️ Architecture Lab'],
  ['governance.html', '⚖️ Risk & Governance Lab'],
  ['exam.html', '📝 Practice Exams'],
  ['flashcards.html', '🗂️ Flashcards']
];

export const COURSES = {
  core1: {
    id: 'core1', dir: 'core1', tab: 'Core 1', name: 'A+ Core 1', exam: 'CompTIA A+ Core 1 (220-1201)', code: '220-1201', badge: '220-1201 · V15',
    storageKey: 'aplus.core1.v1', pages: CORE1_PAGES,
    about: 'CompTIA A+ 220-1201: mobile devices, networking, hardware, virtualization and cloud, and troubleshooting.'
  },
  core2: {
    id: 'core2', dir: 'core2', tab: 'Core 2', name: 'A+ Core 2', exam: 'CompTIA A+ Core 2 (220-1202)', code: '220-1202', badge: '220-1202 · V15',
    storageKey: 'aplus.core2.v1', pages: CORE2_PAGES, windowsLabs: true,
    about: 'CompTIA A+ 220-1202: operating systems, security, software troubleshooting and operational procedures.',
    labelNote: 'Objective labels are shortened; check the ',
    decks: { terms: 'Terms and definitions', commands: 'Command memorization', security: 'Security terminology', troubleshooting: 'Windows troubleshooting' },
    deckIntro: 'Terms, commands, security and troubleshooting vocabulary.'
  },
  secplus: {
    id: 'secplus', dir: 'secplus', tab: 'Security+', name: 'Security+', exam: 'CompTIA Security+ V8 (SY0-801)', code: 'SY0-801', badge: 'SY0-801 · V8',
    storageKey: 'secplus.v8.v1', pages: SECPLUS_PAGES,
    about: 'CompTIA Security+ V8 (SY0-801): security concepts, threats, architecture, operations and program management.',
    labelNote: 'Objective numbers and titles follow SY0-801 objectives document version 2.0. For the full list of topics, see the ',
    decks: { concepts: 'Security concepts', terms: 'Terminology', technology: 'Technologies', acronyms: 'Acronyms' },
    deckIntro: 'Security concepts, terminology, technologies and the official acronym list.',
    labs: {
      incident: ['Incident & Threat Lab', 'Read logs, recognize attacks and work through incident response. Everything here is invented data inside this page.'],
      architecture: ['Architecture Lab', 'Place controls, write firewall rules and design for resilience.'],
      governance: ['Risk & Governance Lab', 'Work through risk, policy, vendor, compliance and change-management decisions.']
    }
  }
};

export const course = COURSES[document.documentElement.dataset.course] || COURSES.core2;
