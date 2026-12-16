// The programs inside the simulated desktop. Each one draws itself from the virtual
// machine state and changes only that state.
import { h } from '../lib/dom.js';
import { createMachine, merge } from './machine.js';
import { createTerminal } from './terminal.js';
import { button, toggle, choose, field, draft, forget, table, pick, tabs, note } from './ui.js';

const LETTERS = ['D', 'E', 'F', 'G', 'H', 'S', 'T'];
const isIp = s => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every(n => Number(n) <= 255);
const strongSecret = s => s.length >= 12 && [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(s)).length >= 3 && !/password|admin|1234|qwerty/i.test(s);

function guiDefaults() {
  return {
    net: { profile: 'Private', metered: false, proxy: { enabled: false, address: '' } },
    startup: [
      { name: 'Microsoft OneDrive', publisher: 'Microsoft Corporation', impact: 'Medium', enabled: true },
      { name: 'Windows Security notification icon', publisher: 'Microsoft Corporation', impact: 'Low', enabled: true }
    ],
    devices: [
      { id: 'gpu', category: 'Display adapters', name: 'Intel UHD Graphics', status: 'ok', version: '31.0.101.5186', date: '2026-08-02' },
      { id: 'nic', category: 'Network adapters', name: 'Intel Ethernet I219-V', status: 'ok', version: '12.19.2.45', date: '2025-11-10' },
      { id: 'audio', category: 'Sound, video and game controllers', name: 'Realtek High Definition Audio', status: 'ok', version: '6.0.9646.1', date: '2025-06-14' },
      { id: 'disk', category: 'Disk drives', name: 'NVMe SSD 512GB', status: 'ok', version: '10.0.26100.1', date: '2024-06-21' }
    ],
    principals: ['Everyone', 'Users', 'Administrators', 'Finance', 'HR', 'Auditors', 'Contractors'],
    members: {},
    folders: [
      { name: 'Public', path: 'D:\\Shares\\Public', files: [{ name: 'welcome.txt' }, { name: 'desktop.ini', hidden: true }], inherit: false, ntfs: { Administrators: 'full', Users: 'read' }, shared: true, shareName: 'Public', sharePerms: { Everyone: 'read' } }
    ],
    explorer: { showHidden: false, showExtensions: false },
    firewall: {
      domain: true, private: true, public: true,
      rules: [
        { name: 'File and Printer Sharing', direction: 'Inbound', action: 'Allow', protocol: 'TCP', port: '445', domain: true, private: true, public: false, enabled: true },
        { name: 'Core Networking - DHCP', direction: 'Inbound', action: 'Allow', protocol: 'UDP', port: '68', domain: true, private: true, public: true, enabled: true }
      ]
    },
    defender: { realtime: true, cloud: true, tamper: true, smartscreen: true, controlledFolders: false, definitions: 'Current', lastScan: 'None', threats: [], hidden: [] },
    browser: {
      home: 'https://intranet.corp.local', search: 'Bing', popupBlocker: true, cacheCleared: false,
      extensions: [{ name: 'Password Manager', publisher: 'Company approved', enabled: true }],
      notifications: [{ site: 'calendar.corp.local', allowed: true }]
    },
    router: { adminChanged: false, adminStrong: false, firmware: '1.0.3', latest: '1.2.0', ssid: 'Linksys-4F2A', security: 'WPA2-Personal (TKIP)', passStrong: false, wps: true, upnp: true, remote: true, dmz: false, guest: false, guestIsolated: false, forwards: [] },
    mail: { messages: [] },
    events: [
      { log: 'System', level: 'Information', id: 6005, source: 'EventLog', time: '08:02', message: 'The Event log service was started.' },
      { log: 'Application', level: 'Information', id: 1001, source: 'Windows Error Reporting', time: '08:05', message: 'No problems to report.' }
    ],
    apps: [
      { name: 'Microsoft 365 Apps', publisher: 'Microsoft', size: '2.9 GB' },
      { name: '7-Zip', publisher: 'Igor Pavlov', size: '6 MB' },
      { name: 'Adobe Acrobat Reader', publisher: 'Adobe', size: '420 MB' }
    ],
    power: { plan: 'Balanced', lidAC: 'Sleep', lidDC: 'Sleep', sleepAC: '15 minutes', sleepDC: '5 minutes', hibernate: false, fastStartup: true, usbSuspend: true },
    accounts: { requireSignIn: 'Never', pin: false },
    time: { auto: true, zone: '(UTC-06:00) Central Time' },
    update: { paused: false, pending: ['2026-12 Cumulative Update for Windows 11'], installed: [] },
    policy: { minLength: 0, complexity: false, history: 0, maxAge: 0, lockoutThreshold: 0, lockoutDuration: 0, idleMinutes: 0 },
    msconfig: { startup: 'Normal', safeBoot: false, safeType: 'Minimal', disabledServices: [] },
    firmware: { bootOrder: 'Internal disk first' },
    recovery: { restorePoints: [], restored: null, message: '', booted: false }
  };
}

export function createState(setup) {
  const state = createMachine(guiDefaults());
  setup?.(state);
  return state;
}

/* ---------- permissions ---------- */

const NTFS_LEVELS = [['read', 'Read & execute'], ['modify', 'Modify'], ['full', 'Full control'], ['deny-write', 'Deny write']];
const SHARE_LEVELS = [['read', 'Read'], ['change', 'Change'], ['full', 'Full control']];
const RANK = { read: 1, modify: 2, change: 2, full: 3 };
const NAMES = ['No access', 'Read only', 'Modify / Change', 'Full control'];

export function effective(folder, groups) {
  const all = [...new Set([...groups, 'Everyone'])];
  const best = perms => Math.max(0, ...all.map(g => RANK[perms?.[g]] || 0));
  let ntfs = best(folder.ntfs);
  if (all.some(g => folder.ntfs?.[g] === 'deny-write')) ntfs = Math.min(ntfs, 1);
  const share = folder.shared ? best(folder.sharePerms) : 0;
  return { ntfs: NAMES[ntfs], share: folder.shared ? NAMES[share] : 'Not shared', network: NAMES[Math.min(ntfs, share)], ranks: { ntfs, share } };
}

/* ---------- Disk Management ---------- */

const freeOn = d => Math.max(0, d.size - d.parts.reduce((sum, p) => sum + p.size, 0));
const size = n => (n >= 1 ? `${Math.round(n * 10) / 10} GB` : `${Math.round(n * 1024)} MB`);
const usedLetters = s => s.disks.flatMap(d => d.parts.map(p => p.letter).filter(Boolean));

function diskmgmt(ctx) {
  const s = ctx.state;
  const sel = ctx.ui.disk;
  const select = (disk, part) => { ctx.ui.disk = { disk, part }; ctx.ui.msg = ''; forget(ctx, 'dm-size', 'dm-label', 'dm-amount'); ctx.ui.confirm = false; };
  const selected = (disk, part) => sel?.disk === disk && sel?.part === part;
  const rows = s.disks.map(d => {
    const label = !d.online ? 'Offline' : !d.initialized ? 'Not Initialized' : `${d.style} · Online`;
    return h('div', { class: 'disk-row' },
      h('button', { type: 'button', class: 'disk-label part', 'data-k': `disk-${d.id}`, 'aria-pressed': String(selected(d.id, 'disk')), onclick: () => ctx.act(() => select(d.id, 'disk')) },
        h('strong', {}, `Disk ${d.id}`), h('br'), size(d.size), h('br'), label),
      d.parts.map((p, i) => h('button', { type: 'button', class: 'part', 'data-k': `part-${d.id}-${i}`, 'aria-pressed': String(selected(d.id, i)), style: `flex-grow:${Math.max(1, Math.round(p.size / 50))}`, onclick: () => ctx.act(() => select(d.id, i)) },
        h('strong', {}, p.letter ? `${p.label || 'Volume'} (${p.letter}:)` : p.label || p.kind), h('br'), `${size(p.size)} ${p.fs || 'RAW'}`, h('br'), p.kind === 'Basic' ? 'Basic data' : `${p.kind} partition`)),
      freeOn(d) >= 0.5 ? h('button', { type: 'button', class: 'part unalloc', 'data-k': `free-${d.id}`, 'aria-pressed': String(selected(d.id, 'free')), style: `flex-grow:${Math.max(1, Math.round(freeOn(d) / 50))}`, onclick: () => ctx.act(() => select(d.id, 'free')) },
        h('strong', {}, 'Unallocated'), h('br'), size(freeOn(d))) : null);
  });

  const panel = [];
  const d = sel && s.disks.find(x => x.id === sel.disk);
  if (!d) panel.push(h('p', { class: 'dim' }, 'Select a disk, a partition or unallocated space to see the available actions.'));
  else if (!d.initialized) {
    ctx.ui.style ??= 'MBR';
    panel.push(h('h4', {}, `Disk ${d.id}: initialize`),
      h('div', { class: 'row' },
        choose(ctx, 'dm-style', 'Partition style', ['MBR', 'GPT'], ctx.ui.style, v => { ctx.ui.style = v; }),
        button(ctx, 'dm-init', 'Initialize disk', () => { d.initialized = true; d.online = true; d.style = ctx.ui.style; ctx.ui.msg = `Disk ${d.id} initialized as ${d.style}.`; }, { variant: 'primary' })));
  } else if (sel.part === 'disk') {
    panel.push(h('h4', {}, `Disk ${d.id}`), h('p', {}, `${d.style}, ${size(d.size)}, ${size(freeOn(d))} unallocated.`),
      button(ctx, 'dm-convert', `Convert to ${d.style === 'GPT' ? 'MBR' : 'GPT'} disk`, () => {
        if (d.parts.length) ctx.ui.msg = 'Only a disk with no volumes can be converted.';
        else { d.style = d.style === 'GPT' ? 'MBR' : 'GPT'; ctx.ui.msg = `Converted to ${d.style}.`; }
      }));
  } else if (sel.part === 'free' && freeOn(d) >= 0.5) {
    const open = LETTERS.filter(l => !usedLetters(s).includes(l));
    if (!open.includes(ctx.ui.letter)) ctx.ui.letter = open[0];
    ctx.ui.fs ??= 'NTFS';
    panel.push(h('h4', {}, 'New simple volume'),
      h('div', { class: 'row' },
        field(ctx, 'dm-size', 'Size (GB)', Math.floor(freeOn(d)), { type: 'number', width: '110px' }),
        choose(ctx, 'dm-letter', 'Drive letter', open, ctx.ui.letter, v => { ctx.ui.letter = v; }),
        choose(ctx, 'dm-fs', 'File system', ['NTFS', 'exFAT', 'FAT32', 'ReFS'], ctx.ui.fs, v => { ctx.ui.fs = v; }),
        field(ctx, 'dm-label', 'Volume label', 'New Volume', { width: '130px' }),
        button(ctx, 'dm-create', 'Create and format', () => {
          const wanted = Number(draft(ctx, 'dm-size'));
          if (!(wanted > 0) || wanted > freeOn(d) + 0.01) { ctx.ui.msg = `Enter a size between 1 and ${Math.floor(freeOn(d))} GB.`; return; }
          if (ctx.ui.fs === 'FAT32' && wanted > 32) { ctx.ui.msg = 'Windows will not format a FAT32 volume larger than 32 GB.'; return; }
          d.parts.push({ kind: 'Basic', letter: ctx.ui.letter, size: Math.abs(wanted - freeOn(d)) < 1 ? freeOn(d) : wanted, used: 0, fs: ctx.ui.fs, label: draft(ctx, 'dm-label') });
          ctx.ui.disk = { disk: d.id, part: d.parts.length - 1 };
          ctx.ui.msg = 'Volume created.';
          forget(ctx, 'dm-size', 'dm-label');
        }, { variant: 'primary' })));
  } else if (d.parts[sel.part]) {
    const p = d.parts[sel.part];
    const i = sel.part;
    const canExtend = i === d.parts.length - 1 && freeOn(d) >= 0.5 && Boolean(p.letter);
    const open = LETTERS.filter(l => !usedLetters(s).includes(l) || l === p.letter);
    panel.push(h('h4', {}, p.letter ? `${p.label || 'Volume'} (${p.letter}:)` : `${p.kind} partition`),
      h('p', {}, `${size(p.size)}, ${p.fs || 'RAW'}${p.used ? `, ${size(p.used)} in use` : ''}${p.protected ? ' · system or boot partition' : ''}`));
    if (p.letter) {
      panel.push(h('fieldset', {}, h('legend', {}, 'Extend or shrink'),
        h('div', { class: 'row' },
          field(ctx, 'dm-amount', 'Amount (GB)', canExtend ? Math.floor(freeOn(d)) : 10, { type: 'number', width: '110px' }),
          button(ctx, 'dm-extend', 'Extend volume', () => {
            const n = Number(draft(ctx, 'dm-amount'));
            if (!(n > 0) || n > freeOn(d) + 1) { ctx.ui.msg = `You can add up to ${Math.floor(freeOn(d))} GB.`; return; }
            p.size += Math.abs(n - freeOn(d)) < 1 ? freeOn(d) : n;
            ctx.ui.msg = `${p.letter}: is now ${size(p.size)}.`;
            forget(ctx, 'dm-amount');
          }, { disabled: !canExtend }),
          button(ctx, 'dm-shrink', 'Shrink volume', () => {
            const n = Number(draft(ctx, 'dm-amount'));
            if (!(n > 0) || n > p.size - (p.used || 0) - 1) { ctx.ui.msg = 'You cannot shrink below the space in use.'; return; }
            p.size -= n;
            ctx.ui.msg = `${p.letter}: is now ${size(p.size)}.`;
            forget(ctx, 'dm-amount');
          })),
        canExtend ? null : h('p', { class: 'dim' }, 'Extend needs unallocated space immediately after this volume.')),
        h('div', { class: 'row' },
          choose(ctx, 'dm-newletter', 'Drive letter', p.letter === 'C' ? ['C'] : open, p.letter, v => { p.letter = v; ctx.ui.msg = `Drive letter changed to ${v}:.`; }, { disabled: p.letter === 'C' })));
    }
    ctx.ui.fs ??= 'NTFS';
    panel.push(h('fieldset', {}, h('legend', {}, 'Destructive actions'),
      p.protected ? h('p', { class: 'dim' }, 'Windows does not allow formatting or deleting this partition while it is in use.') : [
        toggle(ctx, 'dm-confirm', 'I understand that this erases the data on this volume', ctx.ui.confirm, v => { ctx.ui.confirm = v; }),
        h('div', { class: 'row' },
          choose(ctx, 'dm-fmtfs', 'File system', ['NTFS', 'exFAT', 'FAT32', 'ReFS'], ctx.ui.fs, v => { ctx.ui.fs = v; }),
          field(ctx, 'dm-label', 'Label', p.label, { width: '130px' }),
          button(ctx, 'dm-format', 'Format', () => {
            if (ctx.ui.fs === 'FAT32' && p.size > 32) { ctx.ui.msg = 'Windows will not format a FAT32 volume larger than 32 GB.'; return; }
            if (p.used > 0) s.flags.dataLost = true;
            Object.assign(p, { fs: ctx.ui.fs, label: draft(ctx, 'dm-label'), used: 0 });
            ctx.ui.confirm = false; ctx.ui.msg = 'Format complete.';
          }, { variant: 'danger', disabled: !ctx.ui.confirm }),
          button(ctx, 'dm-delete', 'Delete volume', () => {
            if (p.used > 0) s.flags.dataLost = true;
            d.parts.splice(i, 1);
            ctx.ui.disk = null; ctx.ui.confirm = false; ctx.ui.msg = 'Volume deleted.';
          }, { variant: 'danger', disabled: !ctx.ui.confirm }))
      ]));
  }
  return [rows, ctx.ui.msg ? note(ctx.ui.msg) : null, h('div', { class: 'stack' }, panel)];
}

/* ---------- Task Manager ---------- */

function taskmgr(ctx) {
  const s = ctx.state;
  const bar = tabs(ctx, 'tm', ['Processes', 'Performance', 'Startup apps']);
  const out = [bar];
  if (ctx.ui.tm === 'Processes') {
    const p = s.processes.find(x => x.pid === ctx.ui.proc);
    out.push(h('div', { class: 'row' },
      button(ctx, 'tm-end', 'End task', () => {
        if (p.protected) { ctx.ui.msg = `Access is denied. ${p.name} is a protected system process.`; return; }
        s.processes.splice(s.processes.indexOf(p), 1);
        s.net.connections = s.net.connections.filter(c => c.pid !== p.pid);
        ctx.ui.msg = `${p.name} ended.`; ctx.ui.proc = null;
      }, { disabled: !p }),
      button(ctx, 'tm-loc', 'Open file location', () => { ctx.ui.msg = `${p.name} runs from: ${p.path || 'C:\\Windows\\System32 or Program Files'}`; }, { disabled: !p })),
      ctx.ui.msg ? note(ctx.ui.msg) : null,
      table(['Name', 'PID', 'CPU', 'Memory', 'User'], [...s.processes].sort((a, b) => b.cpu - a.cpu).map(x => [pick(ctx, 'proc', x.pid, x.name), x.pid, `${x.cpu}%`, `${x.mem} MB`, x.user]), 'Processes'));
  } else if (ctx.ui.tm === 'Performance') {
    const cpu = Math.min(100, s.processes.reduce((a, x) => a + x.cpu, 0));
    const mem = s.processes.reduce((a, x) => a + x.mem, 2400);
    out.push(h('div', { class: 'grid' },
      h('div', { class: 'card' }, h('h4', {}, 'CPU'), h('div', { class: 'stat' }, `${cpu}%`)),
      h('div', { class: 'card' }, h('h4', {}, 'Memory'), h('div', { class: 'stat' }, `${(mem / 1024).toFixed(1)} / 16 GB`)),
      h('div', { class: 'card' }, h('h4', {}, 'Network'), h('div', { class: 'stat' }, s.net.adapter.disabled ? 'Off' : 'Connected'))));
  } else {
    out.push(table(['Name', 'Publisher', 'Impact', 'Status', 'Action'], s.startup.map((a, i) => [
      a.name, a.publisher, a.impact, a.enabled ? 'Enabled' : 'Disabled',
      button(ctx, `st-${i}`, a.enabled ? 'Disable' : 'Enable', () => { a.enabled = !a.enabled; })
    ]), 'Startup apps'));
  }
  return out;
}

/* ---------- Services ---------- */

function services(ctx) {
  const s = ctx.state;
  const svc = s.services.find(x => x.name === ctx.ui.svc);
  const start = () => {
    if (svc.start === 'Disabled') { ctx.ui.msg = 'Error 1058: the service cannot be started because it is disabled.'; return false; }
    const dep = svc.dependsOn && s.services.find(x => x.name === svc.dependsOn);
    if (dep && dep.status !== 'Running') {
      if (dep.start === 'Disabled') { ctx.ui.msg = `Error 1068: the dependency service ${dep.display} failed to start.`; return false; }
      dep.status = 'Running';
    }
    svc.status = 'Running'; ctx.ui.msg = `${svc.display} started.`; return true;
  };
  const panel = svc ? h('fieldset', {}, h('legend', {}, svc.display),
    h('div', { class: 'row' },
      button(ctx, 'svc-start', 'Start', start, { disabled: svc.status === 'Running' }),
      button(ctx, 'svc-stop', 'Stop', () => { svc.status = 'Stopped'; ctx.ui.msg = `${svc.display} stopped.`; }, { disabled: svc.status !== 'Running' }),
      button(ctx, 'svc-restart', 'Restart', start, { disabled: svc.status !== 'Running' }),
      choose(ctx, 'svc-type', 'Startup type', ['Automatic', 'Manual', 'Disabled'], svc.start, v => { svc.start = v; }))
  ) : h('p', { class: 'dim' }, 'Select a service to manage it.');
  return [panel, ctx.ui.msg ? note(ctx.ui.msg) : null,
    table(['Name', 'Status', 'Startup type'], s.services.map(x => [pick(ctx, 'svc', x.name, x.display), x.status, x.start]), 'Services')];
}

/* ---------- System Configuration ---------- */

function msconfig(ctx) {
  const s = ctx.state;
  const c = s.msconfig;
  const out = [tabs(ctx, 'mc', ['General', 'Boot', 'Services', 'Tools'])];
  if (ctx.ui.mc === 'General') {
    out.push(choose(ctx, 'mc-start', 'Startup selection', ['Normal', 'Diagnostic', 'Selective'], c.startup, v => { c.startup = v; }),
      h('p', { class: 'dim' }, 'Diagnostic loads only basic devices and services. Selective lets you choose what loads.'));
  } else if (ctx.ui.mc === 'Boot') {
    out.push(h('p', {}, 'Windows 11 (C:\\Windows) : Current OS; Default OS'),
      toggle(ctx, 'mc-safe', 'Safe boot', c.safeBoot, v => { c.safeBoot = v; }),
      choose(ctx, 'mc-type', 'Safe boot option', ['Minimal', 'Network'], c.safeType, v => { c.safeType = v; }, { disabled: !c.safeBoot }));
  } else if (ctx.ui.mc === 'Services') {
    ctx.ui.hideMs ??= false;
    const vendors = s.services.filter(x => !ctx.ui.hideMs || x.vendor);
    out.push(toggle(ctx, 'mc-hide', 'Hide all Microsoft services', ctx.ui.hideMs, v => { ctx.ui.hideMs = v; }),
      table(['Enabled at startup', 'Manufacturer'], vendors.map(x => [
        toggle(ctx, `mc-svc-${x.name}`, x.display, !c.disabledServices.includes(x.name), v => {
          c.disabledServices = v ? c.disabledServices.filter(n => n !== x.name) : [...c.disabledServices, x.name];
        }), x.vendor || 'Microsoft Corporation']), 'Services'));
  } else {
    out.push(h('div', { class: 'row' }, ['eventvwr', 'devmgmt', 'services', 'taskmgr', 'terminal'].filter(id => ctx.has(id)).map(id => button(ctx, `mc-tool-${id}`, APPS[id].title, () => ctx.open(id)))));
  }
  return out;
}

/* ---------- Device Manager ---------- */

function devmgmt(ctx) {
  const s = ctx.state;
  const dev = s.devices.find(x => x.id === ctx.ui.dev);
  const icon = d => (d.status === 'ok' ? '✔' : d.status === 'disabled' ? '⬇ Disabled:' : '⚠ Problem:');
  const categories = [...new Set(s.devices.map(d => d.category))];
  const out = [h('div', { class: 'row' }, button(ctx, 'dev-scan', 'Scan for hardware changes', () => {
    const gone = s.removedDevices || [];
    s.devices.push(...gone);
    if (gone.some(d => d.id === 'nic' && d.status === 'ok')) s.net.adapter.disabled = false;
    ctx.ui.msg = gone.length ? `Found and reinstalled: ${gone.map(d => d.name).join(', ')} (Windows reused the driver in its driver store).` : 'No new hardware found.';
    s.removedDevices = [];
  })), ctx.ui.msg ? note(ctx.ui.msg) : null];
  if (dev) {
    out.push(h('fieldset', {}, h('legend', {}, `${dev.name} properties`),
      h('p', {}, dev.status === 'ok' ? 'This device is working properly.' : dev.status === 'disabled' ? 'This device is disabled.' : dev.problem || 'Windows has stopped this device because it has reported problems. (Code 43)'),
      h('p', { class: 'dim' }, `Driver version ${dev.version}, dated ${dev.date}${dev.previous ? `. Previous version ${dev.previous} is stored.` : ''}`),
      h('div', { class: 'row' },
        button(ctx, 'dev-update', 'Update driver', () => {
          if (dev.update) { dev.previous = dev.version; dev.version = dev.update; dev.update = null; dev.status = 'ok'; ctx.ui.msg = 'Driver updated.'; }
          else ctx.ui.msg = 'The best drivers for your device are already installed.';
        }),
        button(ctx, 'dev-rollback', 'Roll back driver', () => {
          dev.version = dev.previous; dev.previous = null; dev.rolledBack = true; dev.status = 'ok'; ctx.ui.msg = `Rolled back to ${dev.version}.`;
          if (dev.id === 'nic') s.net.adapter.disabled = false;
        }, { disabled: !dev.previous }),
        button(ctx, 'dev-toggle', dev.status === 'disabled' ? 'Enable device' : 'Disable device', () => {
          if (dev.status === 'disabled') { dev.status = dev.was || 'ok'; } else { dev.was = dev.status; dev.status = 'disabled'; }
          if (dev.id === 'nic') s.net.adapter.disabled = dev.status !== 'ok';
        }),
        button(ctx, 'dev-uninstall', 'Uninstall device', () => {
          s.removedDevices = [...(s.removedDevices || []), dev];
          if (dev.id === 'nic') s.net.adapter.disabled = true;
          s.devices.splice(s.devices.indexOf(dev), 1);
          ctx.ui.dev = null; ctx.ui.msg = `${dev.name} uninstalled.`;
        }, { variant: 'danger' }))));
  } else out.push(h('p', { class: 'dim' }, 'Select a device to see its properties.'));
  for (const category of categories) {
    out.push(h('h4', {}, category), h('div', { class: 'row' }, s.devices.filter(d => d.category === category).map(d => pick(ctx, 'dev', d.id, `${icon(d)} ${d.name}`))));
  }
  return out;
}

/* ---------- File Explorer ---------- */

function permissionEditor(ctx, prefix, perms, levels, principals, locked) {
  const names = Object.keys(perms);
  const addable = principals.filter(p => !(p in perms));
  const key = `${prefix}-add`;
  if (!addable.includes(ctx.ui[key])) ctx.ui[key] = addable[0];
  return [
    table(['Group or user', 'Permission', ''], names.map(n => [
      n,
      choose(ctx, `${prefix}-${n}`, `Permission for ${n}`, levels, perms[n], v => { perms[n] = v; }, { inline: true, disabled: locked }),
      button(ctx, `${prefix}-rm-${n}`, 'Remove', () => { delete perms[n]; }, { disabled: locked })
    ]), `${prefix} permissions`),
    addable.length ? h('div', { class: 'row' },
      choose(ctx, key, 'Add group', addable, ctx.ui[key], v => { ctx.ui[key] = v; }, { disabled: locked }),
      button(ctx, `${prefix}-addbtn`, 'Add', () => { perms[ctx.ui[key]] = 'read'; }, { disabled: locked })) : null
  ];
}

function explorer(ctx) {
  const s = ctx.state;
  const view = s.explorer;
  if (!s.folders.some(f => f.name === ctx.ui.folder)) ctx.ui.folder = s.folders[0]?.name;
  const folder = s.folders.find(f => f.name === ctx.ui.folder);
  const out = [
    h('div', { class: 'row' },
      toggle(ctx, 'ex-ext', 'File name extensions', view.showExtensions, v => { view.showExtensions = v; }),
      toggle(ctx, 'ex-hidden', 'Hidden items', view.showHidden, v => { view.showHidden = v; })),
    h('div', { class: 'app-tabs' }, s.folders.map(f => pick(ctx, 'folder', f.name, `📁 ${f.name}`))),
    tabs(ctx, 'exTab', ['Files', 'Sharing', 'Security'])
  ];
  if (!folder) return out;
  out.push(h('p', { class: 'dim' }, folder.path));
  if (ctx.ui.exTab === 'Files') {
    const files = folder.files.filter(f => view.showHidden || !f.hidden);
    out.push(table(['Name'], files.map(f => [`📄 ${view.showExtensions ? f.name : f.name.replace(/\.[^.]+$/, '')}${f.hidden ? ' (hidden)' : ''}`]), 'Files'));
  } else if (ctx.ui.exTab === 'Sharing') {
    out.push(toggle(ctx, 'ex-shared', 'Share this folder', folder.shared, v => { folder.shared = v; }));
    if (folder.shared) {
      out.push(h('div', { class: 'row' },
        field(ctx, `ex-name-${folder.name}`, 'Share name', folder.shareName || folder.name),
        button(ctx, 'ex-rename', 'Apply name', () => { folder.shareName = draft(ctx, `ex-name-${folder.name}`) || folder.name; })),
        h('p', {}, `Network path: \\\\${s.hostname}\\${folder.shareName || folder.name}`),
        h('h4', {}, 'Share permissions'),
        permissionEditor(ctx, `share-${folder.name}`, folder.sharePerms, SHARE_LEVELS, s.principals, false));
    }
  } else {
    out.push(h('h4', {}, 'NTFS permissions'));
    if (folder.inherit) {
      out.push(note('These permissions are inherited from the parent folder. Disable inheritance to edit them.', 'info'),
        button(ctx, 'ex-inherit', 'Disable inheritance (convert to explicit)', () => { folder.inherit = false; }));
    }
    out.push(permissionEditor(ctx, `ntfs-${folder.name}`, folder.ntfs, NTFS_LEVELS, s.principals, folder.inherit));
    const users = Object.keys(s.members);
    if (users.length) {
      if (!users.includes(ctx.ui.who)) ctx.ui.who = users[0];
      const result = effective(folder, s.members[ctx.ui.who]);
      out.push(h('fieldset', {}, h('legend', {}, 'Effective access'),
        choose(ctx, 'ex-who', 'User', users, ctx.ui.who, v => { ctx.ui.who = v; }),
        h('p', { class: 'dim' }, `Member of: ${s.members[ctx.ui.who].join(', ')}`),
        h('p', {}, `NTFS: ${result.ntfs} · Share: ${result.share} · Over the network: ${result.network}`)));
    }
  }
  return out;
}

/* ---------- Settings ---------- */

function settings(ctx) {
  const s = ctx.state;
  const out = [tabs(ctx, 'set', ['Power', 'Network', 'Apps', 'Accounts', 'Time', 'Windows Update'])];
  const a = s.net.adapter;
  if (ctx.ui.set === 'Power') {
    const p = s.power;
    const lid = ['Do nothing', 'Sleep', 'Hibernate', 'Shut down'];
    const sleep = ['5 minutes', '15 minutes', '30 minutes', '1 hour', 'Never'];
    out.push(h('div', { class: 'stack' },
      choose(ctx, 'pw-plan', 'Power plan', ['Balanced', 'Power saver', 'High performance'], p.plan, v => { p.plan = v; }),
      h('fieldset', {}, h('legend', {}, 'When plugged in'),
        choose(ctx, 'pw-sleepac', 'Put the device to sleep after', sleep, p.sleepAC, v => { p.sleepAC = v; }),
        choose(ctx, 'pw-lidac', 'When I close the lid', lid, p.lidAC, v => { p.lidAC = v; })),
      h('fieldset', {}, h('legend', {}, 'On battery'),
        choose(ctx, 'pw-sleepdc', 'Put the device to sleep after', sleep, p.sleepDC, v => { p.sleepDC = v; }),
        choose(ctx, 'pw-liddc', 'When I close the lid', lid, p.lidDC, v => { p.lidDC = v; })),
      toggle(ctx, 'pw-hib', 'Enable hibernate', p.hibernate, v => { p.hibernate = v; }),
      toggle(ctx, 'pw-fast', 'Turn on fast startup', p.fastStartup, v => { p.fastStartup = v; }),
      toggle(ctx, 'pw-usb', 'USB selective suspend', p.usbSuspend, v => { p.usbSuspend = v; })));
  } else if (ctx.ui.set === 'Network') {
    out.push(h('div', { class: 'stack' },
      toggle(ctx, 'nw-on', `${a.name} adapter enabled`, !a.disabled, v => { a.disabled = !v; }),
      choose(ctx, 'nw-profile', 'Network profile', ['Public', 'Private'], s.net.profile, v => { s.net.profile = v; }),
      toggle(ctx, 'nw-meter', 'Metered connection', s.net.metered, v => { s.net.metered = v; }),
      h('fieldset', {}, h('legend', {}, 'IP settings'),
        choose(ctx, 'nw-mode', 'IP assignment', [['dhcp', 'Automatic (DHCP)'], ['manual', 'Manual']], a.dhcp ? 'dhcp' : 'manual', v => {
          a.dhcp = v === 'dhcp';
          if (a.dhcp) Object.assign(a, s.net.lease);
          forget(ctx, 'nw-ip', 'nw-mask', 'nw-gw', 'nw-dns');
        }),
        a.dhcp ? h('p', { class: 'dim' }, `IP ${a.ip} · mask ${a.mask} · gateway ${a.gateway} · DNS ${a.dns}`) : h('div', { class: 'stack' },
          field(ctx, 'nw-ip', 'IP address', a.ip),
          field(ctx, 'nw-mask', 'Subnet mask', a.mask),
          field(ctx, 'nw-gw', 'Gateway', a.gateway),
          field(ctx, 'nw-dns', 'Preferred DNS', a.dns),
          button(ctx, 'nw-save', 'Save', () => {
            const v = ['nw-ip', 'nw-mask', 'nw-gw', 'nw-dns'].map(k => draft(ctx, k));
            if (!v.every(isIp)) { ctx.ui.msg = 'Each value must be an IPv4 address such as 192.168.1.10.'; return; }
            [a.ip, a.mask, a.gateway, a.dns] = v;
            ctx.ui.msg = 'Network settings saved.';
          }, { variant: 'primary' }))),
      h('fieldset', {}, h('legend', {}, 'Proxy'),
        toggle(ctx, 'nw-proxy', 'Use a proxy server', s.net.proxy.enabled, v => { s.net.proxy.enabled = v; }),
        s.net.proxy.address ? h('p', { class: 'dim' }, `Proxy address: ${s.net.proxy.address}`) : null)));
  } else if (ctx.ui.set === 'Apps') {
    out.push(table(['App', 'Publisher', 'Size', ''], s.apps.map((app, i) => [app.name, app.publisher, app.size,
      button(ctx, `app-${i}`, 'Uninstall', () => {
        s.apps.splice(s.apps.indexOf(app), 1);
        s.uninstalled = [...(s.uninstalled || []), app.name];
        ctx.ui.msg = `${app.name} uninstalled.`;
      })]), 'Installed apps'));
  } else if (ctx.ui.set === 'Accounts') {
    const c = s.accounts;
    out.push(h('div', { class: 'stack' },
      choose(ctx, 'ac-req', 'Require sign-in after being away', ['Never', 'When PC wakes from sleep'], c.requireSignIn, v => { c.requireSignIn = v; }),
      toggle(ctx, 'ac-pin', 'Windows Hello PIN set up', c.pin, v => { c.pin = v; })));
  } else if (ctx.ui.set === 'Time') {
    out.push(h('div', { class: 'stack' },
      h('p', {}, s.clock.synced ? 'Clock is synchronized.' : '⚠ The clock is 18 minutes behind.'),
      toggle(ctx, 'tz-auto', 'Set time automatically', s.time.auto, v => { s.time.auto = v; }),
      choose(ctx, 'tz-zone', 'Time zone', ['(UTC-08:00) Pacific Time', '(UTC-06:00) Central Time', '(UTC-05:00) Eastern Time', '(UTC+00:00) London'], s.time.zone, v => { s.time.zone = v; }),
      button(ctx, 'tz-sync', 'Sync now', () => {
        const w = s.services.find(x => x.name === 'W32Time');
        if (w.status !== 'Running') ctx.ui.msg = 'Sync failed: the Windows Time service is not running.';
        else { s.clock.synced = true; ctx.ui.msg = 'Time synchronized.'; }
      })));
  } else {
    const u = s.update;
    out.push(h('div', { class: 'stack' },
      h('p', {}, u.pending.length ? `Pending: ${u.pending.join(', ')}` : 'You are up to date.'),
      u.installed.length ? h('p', { class: 'dim' }, `Installed: ${u.installed.join(', ')}`) : null,
      toggle(ctx, 'up-pause', 'Pause updates', u.paused, v => { u.paused = v; }),
      button(ctx, 'up-check', 'Check for updates', () => {
        const wu = s.services.find(x => x.name === 'wuauserv');
        if (u.paused) ctx.ui.msg = 'Updates are paused.';
        else if (a.disabled) ctx.ui.msg = 'Error 0x8024402c: cannot reach the update service.';
        else if (wu.status !== 'Running') ctx.ui.msg = 'Error 0x80070426: the Windows Update service is not running.';
        else { u.installed.push(...u.pending); u.pending = []; ctx.ui.msg = 'Updates installed.'; }
      }, { variant: 'primary' })));
  }
  if (ctx.ui.msg) out.push(note(ctx.ui.msg));
  return out;
}

/* ---------- Local Users and Groups ---------- */

function lusrmgr(ctx) {
  const s = ctx.state;
  const user = s.users.find(u => u.name === ctx.ui.usr);
  const out = [table(['Name', 'Full name', 'Status'], s.users.map(u => [pick(ctx, 'usr', u.name, u.name), u.fullName, !u.enabled ? 'Disabled' : u.locked ? 'Locked out' : 'Enabled']), 'Users')];
  if (ctx.ui.msg) out.push(note(ctx.ui.msg));
  if (user) {
    const addable = s.groups.filter(g => !user.groups.includes(g));
    if (!addable.includes(ctx.ui.grp)) ctx.ui.grp = addable[0];
    out.push(h('fieldset', {}, h('legend', {}, `${user.name} properties`),
      toggle(ctx, 'u-disabled', 'Account is disabled', !user.enabled, v => { user.enabled = !v; }),
      toggle(ctx, 'u-must', 'User must change password at next sign-in', user.mustChange, v => { user.mustChange = v; if (v) user.neverExpires = false; }),
      toggle(ctx, 'u-never', 'Password never expires', user.neverExpires, v => { user.neverExpires = v; if (v) user.mustChange = false; }),
      toggle(ctx, 'u-locked', 'Account is locked out', user.locked, v => { user.locked = v; }, { disabled: !user.locked }),
      h('p', {}, 'Member of:'),
      h('div', { class: 'row' }, user.groups.map(g => button(ctx, `u-leave-${g}`, `${g} ✕`, () => { user.groups = user.groups.filter(x => x !== g); }, { title: `Remove from ${g}` }))),
      h('div', { class: 'row' },
        addable.length ? choose(ctx, 'u-group', 'Group', addable, ctx.ui.grp, v => { ctx.ui.grp = v; }) : null,
        addable.length ? button(ctx, 'u-join', 'Add to group', () => { user.groups.push(ctx.ui.grp); }) : null),
      h('div', { class: 'row' },
        button(ctx, 'u-reset', 'Set temporary password', () => { user.passwordReset = true; user.mustChange = true; user.neverExpires = false; ctx.ui.msg = `Temporary password set for ${user.name}. They must change it at next sign-in.`; }),
        button(ctx, 'u-delete', 'Delete account', () => {
          if (user.name === s.user) { ctx.ui.msg = 'You cannot delete the account you are signed in with.'; return; }
          s.users.splice(s.users.indexOf(user), 1); ctx.ui.usr = null; ctx.ui.msg = `${user.name} deleted.`;
        }, { variant: 'danger' }))));
  }
  ctx.ui.newMust ??= false;
  out.push(h('fieldset', {}, h('legend', {}, 'New user'),
    h('div', { class: 'row' }, field(ctx, 'nu-name', 'User name', ''), field(ctx, 'nu-full', 'Full name', '')),
    toggle(ctx, 'nu-must', 'User must change password at next sign-in', ctx.ui.newMust, v => { ctx.ui.newMust = v; }),
    button(ctx, 'nu-create', 'Create user', () => {
      const name = draft(ctx, 'nu-name');
      if (!/^[\w.-]{1,20}$/.test(name)) { ctx.ui.msg = 'Enter a user name of up to 20 letters, numbers, dots, hyphens or underscores.'; return; }
      if (s.users.some(u => u.name.toLowerCase() === name.toLowerCase())) { ctx.ui.msg = 'That account already exists.'; return; }
      s.users.push({ name, fullName: draft(ctx, 'nu-full'), enabled: true, groups: ['Users'], mustChange: ctx.ui.newMust });
      ctx.ui.usr = name; ctx.ui.newMust = false; ctx.ui.msg = `${name} created as a standard user.`;
      forget(ctx, 'nu-name', 'nu-full');
    }, { variant: 'primary' })));
  return out;
}

/* ---------- Local Security Policy ---------- */

function secpol(ctx) {
  const p = ctx.state.policy;
  const num = (key, label) => field(ctx, `sp-${key}`, label, p[key], { type: 'number', width: '90px' });
  ctx.ui.complex ??= p.complexity;
  return [
    h('fieldset', {}, h('legend', {}, 'Password Policy'),
      num('minLength', 'Minimum password length (characters)'),
      num('history', 'Enforce password history (passwords remembered)'),
      num('maxAge', 'Maximum password age (days, 0 = never expires)'),
      toggle(ctx, 'sp-complex', 'Password must meet complexity requirements', ctx.ui.complex, v => { ctx.ui.complex = v; })),
    h('fieldset', {}, h('legend', {}, 'Account Lockout Policy'),
      num('lockoutThreshold', 'Account lockout threshold (failed attempts, 0 = never)'),
      num('lockoutDuration', 'Account lockout duration (minutes)')),
    h('fieldset', {}, h('legend', {}, 'Security Options'),
      num('idleMinutes', 'Lock the screen after inactivity (minutes, 0 = never)')),
    button(ctx, 'sp-apply', 'Apply policy', () => {
      for (const key of ['minLength', 'history', 'maxAge', 'lockoutThreshold', 'lockoutDuration', 'idleMinutes']) {
        const n = Math.max(0, Math.min(999, Math.floor(Number(draft(ctx, `sp-${key}`)) || 0)));
        p[key] = n;
        ctx.ui.drafts[`sp-${key}`] = String(n);
      }
      p.complexity = ctx.ui.complex;
      ctx.ui.msg = 'Policy applied.';
    }, { variant: 'primary', small: false }),
    ctx.ui.msg ? note(ctx.ui.msg, 'ok') : null
  ];
}

/* ---------- Windows Defender Firewall ---------- */

function firewall(ctx) {
  const f = ctx.state.firewall;
  ctx.ui.rule ??= { direction: 'Inbound', action: 'Allow', protocol: 'TCP', domain: true, private: true, public: true };
  const r = ctx.ui.rule;
  const profiles = rule => ['domain', 'private', 'public'].filter(k => rule[k]).map(k => k[0].toUpperCase() + k.slice(1)).join(', ') || 'None';
  return [
    h('fieldset', {}, h('legend', {}, 'Firewall state'),
      h('div', { class: 'row' }, ['domain', 'private', 'public'].map(k => toggle(ctx, `fw-${k}`, `${k[0].toUpperCase()}${k.slice(1)} profile on`, f[k], v => { f[k] = v; })))),
    table(['On', 'Rule', 'Direction', 'Action', 'Protocol / port', 'Profiles', ''], f.rules.map((rule, i) => [
      toggle(ctx, `fw-en-${i}`, h('span', { class: 'sr-only' }, `Enable ${rule.name}`), rule.enabled, v => { rule.enabled = v; }),
      rule.name, rule.direction, rule.action, `${rule.protocol} ${rule.port}`, profiles(rule),
      button(ctx, `fw-del-${i}`, 'Delete', () => { f.rules.splice(i, 1); })
    ]), 'Firewall rules'),
    h('fieldset', {}, h('legend', {}, 'New rule'),
      h('div', { class: 'row' },
        field(ctx, 'fw-name', 'Name', ''),
        choose(ctx, 'fw-dir', 'Direction', ['Inbound', 'Outbound'], r.direction, v => { r.direction = v; }),
        choose(ctx, 'fw-act', 'Action', ['Allow', 'Block'], r.action, v => { r.action = v; }),
        choose(ctx, 'fw-proto', 'Protocol', ['TCP', 'UDP'], r.protocol, v => { r.protocol = v; }),
        field(ctx, 'fw-port', 'Port', '', { width: '90px' })),
      h('div', { class: 'row' }, ['domain', 'private', 'public'].map(k => toggle(ctx, `fw-new-${k}`, `${k[0].toUpperCase()}${k.slice(1)}`, r[k], v => { r[k] = v; }))),
      button(ctx, 'fw-create', 'Create rule', () => {
        const name = draft(ctx, 'fw-name');
        const port = draft(ctx, 'fw-port');
        if (!name || !(Number(port) >= 1 && Number(port) <= 65535)) { ctx.ui.msg = 'Give the rule a name and a port from 1 to 65535.'; return; }
        f.rules.push({ name, port: String(Number(port)), direction: r.direction, action: r.action, protocol: r.protocol, domain: r.domain, private: r.private, public: r.public, enabled: true });
        ctx.ui.msg = 'Rule created.';
        forget(ctx, 'fw-name', 'fw-port');
      }, { variant: 'primary' }),
      ctx.ui.msg ? note(ctx.ui.msg) : null)
  ];
}

/* ---------- Windows Security ---------- */

function defender(ctx) {
  const s = ctx.state;
  const d = s.defender;
  const scan = (kind, depth) => {
    const found = d.hidden.filter(t => depth >= (t.depth || 1) && (!t.needsUpdate || d.definitions === 'Updated just now'));
    d.threats.push(...found.map(t => ({ ...t, status: 'Active' })));
    d.hidden = d.hidden.filter(t => !found.includes(t));
    d.lastScan = kind;
    const active = d.threats.filter(t => t.status === 'Active').length;
    ctx.ui.msg = `${kind} finished. ${active ? `${active} active threat(s) need action.` : 'No current threats.'}`;
  };
  return [
    h('fieldset', {}, h('legend', {}, 'Virus & threat protection'),
      h('p', {}, `Security intelligence: ${d.definitions}. Last scan: ${d.lastScan}.`),
      h('div', { class: 'row' },
        button(ctx, 'av-update', 'Check for protection updates', () => {
          if (s.net.adapter.disabled) ctx.ui.msg = 'Update failed: no network connection.';
          else { d.definitions = 'Updated just now'; ctx.ui.msg = 'Security intelligence updated.'; }
        }),
        button(ctx, 'av-quick', 'Quick scan', () => scan('Quick scan', 1)),
        button(ctx, 'av-full', 'Full scan', () => scan('Full scan', 2)),
        button(ctx, 'av-offline', 'Offline scan (restarts)', () => scan('Offline scan', 3))),
      ctx.ui.msg ? note(ctx.ui.msg) : null),
    d.threats.length ? table(['Threat', 'Location', 'Status', 'Action'], d.threats.map((t, i) => [t.name, t.path, t.status,
      t.status === 'Active' ? h('div', { class: 'row' },
        button(ctx, `av-q-${i}`, 'Quarantine', () => { t.status = 'Quarantined'; }),
        button(ctx, `av-r-${i}`, 'Remove', () => { t.status = 'Removed'; }),
        button(ctx, `av-a-${i}`, 'Allow on device', () => { t.status = 'Allowed'; }, { variant: 'danger' })) : '—'
    ]), 'Detected threats') : h('p', { class: 'dim' }, 'No current threats.'),
    h('fieldset', {}, h('legend', {}, 'Protection settings'),
      toggle(ctx, 'av-rt', 'Real-time protection', d.realtime, v => { d.realtime = v; }),
      toggle(ctx, 'av-cloud', 'Cloud-delivered protection', d.cloud, v => { d.cloud = v; }),
      toggle(ctx, 'av-tamper', 'Tamper Protection', d.tamper, v => { d.tamper = v; }),
      toggle(ctx, 'av-smart', 'SmartScreen (app and browser control)', d.smartscreen, v => { d.smartscreen = v; }),
      toggle(ctx, 'av-cfa', 'Controlled folder access (ransomware protection)', d.controlledFolders, v => { d.controlledFolders = v; }))
  ];
}

/* ---------- Web browser ---------- */

function browser(ctx) {
  const s = ctx.state;
  const b = s.browser;
  const out = [tabs(ctx, 'br', ['Extensions', 'Notifications', 'Settings'])];
  if (ctx.ui.br === 'Extensions') {
    out.push(b.extensions.length ? table(['Extension', 'Source', 'On', ''], b.extensions.map((x, i) => [x.name, x.publisher,
      toggle(ctx, `ex-on-${i}`, h('span', { class: 'sr-only' }, `Enable ${x.name}`), x.enabled, v => { x.enabled = v; }),
      button(ctx, `ex-del-${i}`, 'Remove', () => { b.extensions.splice(i, 1); })]), 'Extensions') : h('p', {}, 'No extensions installed.'));
  } else if (ctx.ui.br === 'Notifications') {
    out.push(b.notifications.length ? table(['Site', 'Permission', ''], b.notifications.map((n, i) => [n.site, n.allowed ? 'Allowed' : 'Blocked',
      button(ctx, `nt-${i}`, n.allowed ? 'Block' : 'Allow', () => { n.allowed = !n.allowed; })]), 'Notification permissions') : h('p', {}, 'No sites have permissions.'));
  } else {
    out.push(h('div', { class: 'stack' },
      h('div', { class: 'row' }, field(ctx, 'br-home', 'Home page', b.home, { width: '260px' }), button(ctx, 'br-savehome', 'Save', () => { b.home = draft(ctx, 'br-home'); })),
      choose(ctx, 'br-search', 'Search engine', [...new Set(['Bing', 'Google', 'DuckDuckGo', b.search])], b.search, v => { b.search = v; }),
      toggle(ctx, 'br-pop', 'Block pop-ups and redirects', b.popupBlocker, v => { b.popupBlocker = v; }),
      button(ctx, 'br-clear', 'Clear browsing data (cache and cookies)', () => { b.cacheCleared = true; ctx.ui.msg = 'Browsing data cleared.'; }),
      h('p', { class: 'dim' }, `System proxy: ${s.net.proxy.enabled ? `on (${s.net.proxy.address || 'unknown address'})` : 'off'}. Change it in Settings, Network.`)));
  }
  if (ctx.ui.msg) out.push(note(ctx.ui.msg));
  return out;
}

/* ---------- Router administration page ---------- */

function router(ctx) {
  const r = ctx.state.router;
  const out = [h('p', { class: 'dim' }, 'http://192.168.1.1 — simulated SOHO router'), tabs(ctx, 'rt', ['Administration', 'Wireless', 'Guest network', 'Advanced', 'Firmware'])];
  if (ctx.ui.rt === 'Administration') {
    out.push(h('div', { class: 'stack' },
      h('p', {}, r.adminChanged ? 'Administrator password has been changed.' : '⚠ The router still uses its factory administrator password.'),
      note('Simulation only: make up a password. Do not type a real one.', 'info'),
      field(ctx, 'rt-pass', 'New administrator password', '', { type: 'password' }),
      field(ctx, 'rt-pass2', 'Confirm password', '', { type: 'password' }),
      button(ctx, 'rt-savepass', 'Save password', () => {
        const p = draft(ctx, 'rt-pass');
        if (p !== draft(ctx, 'rt-pass2') || !p) { ctx.ui.msg = 'The two entries do not match.'; return; }
        r.adminChanged = true; r.adminStrong = strongSecret(p);
        ctx.ui.msg = r.adminStrong ? 'Password saved. Strength: strong.' : 'Password saved, but it is weak: use 12+ characters mixing three character types.';
        forget(ctx, 'rt-pass', 'rt-pass2');
      }, { variant: 'primary' })));
  } else if (ctx.ui.rt === 'Wireless') {
    ctx.ui.sec ??= r.security;
    ctx.ui.wps ??= r.wps;
    out.push(h('div', { class: 'stack' },
      field(ctx, 'rt-ssid', 'Network name (SSID)', r.ssid),
      choose(ctx, 'rt-sec', 'Security mode', ['Open', 'WEP', 'WPA2-Personal (TKIP)', 'WPA2-Personal (AES)', 'WPA3-Personal'], ctx.ui.sec, v => { ctx.ui.sec = v; }),
      field(ctx, 'rt-key', 'New passphrase (made-up)', '', { type: 'password' }),
      toggle(ctx, 'rt-wps', 'Wi-Fi Protected Setup (WPS)', ctx.ui.wps, v => { ctx.ui.wps = v; }),
      button(ctx, 'rt-savew', 'Save wireless settings', () => {
        r.ssid = draft(ctx, 'rt-ssid') || r.ssid;
        r.security = ctx.ui.sec; r.wps = ctx.ui.wps;
        const key = draft(ctx, 'rt-key');
        if (key) r.passStrong = strongSecret(key);
        forget(ctx, 'rt-key');
        ctx.ui.msg = key && !r.passStrong ? 'Saved, but the passphrase is weak.' : 'Wireless settings saved.';
      }, { variant: 'primary' })));
  } else if (ctx.ui.rt === 'Guest network') {
    out.push(h('div', { class: 'stack' },
      toggle(ctx, 'rt-guest', 'Enable guest network', r.guest, v => { r.guest = v; }),
      toggle(ctx, 'rt-iso', 'Isolate guests from the local network', r.guestIsolated, v => { r.guestIsolated = v; }, { disabled: !r.guest })));
  } else if (ctx.ui.rt === 'Advanced') {
    out.push(h('div', { class: 'stack' },
      toggle(ctx, 'rt-upnp', 'UPnP', r.upnp, v => { r.upnp = v; }),
      toggle(ctx, 'rt-remote', 'Remote management from the internet', r.remote, v => { r.remote = v; }),
      toggle(ctx, 'rt-dmz', 'DMZ host (expose one PC to the internet)', r.dmz, v => { r.dmz = v; }),
      h('h4', {}, 'Port forwarding'),
      r.forwards.length ? table(['External port', 'Internal address', ''], r.forwards.map((f, i) => [f.port, f.ip, button(ctx, `pf-${i}`, 'Delete', () => { r.forwards.splice(i, 1); })]), 'Port forwards') : h('p', { class: 'dim' }, 'No forwarded ports.'),
      h('div', { class: 'row' }, field(ctx, 'pf-port', 'External port', '', { width: '90px' }), field(ctx, 'pf-ip', 'Internal IP', ''),
        button(ctx, 'pf-add', 'Add forward', () => {
          const port = draft(ctx, 'pf-port'); const ip = draft(ctx, 'pf-ip');
          if (!(Number(port) >= 1 && Number(port) <= 65535) || !isIp(ip)) { ctx.ui.msg = 'Enter a valid port and IP address.'; return; }
          r.forwards.push({ port, ip }); forget(ctx, 'pf-port', 'pf-ip'); ctx.ui.msg = 'Port forward added.';
        }))));
  } else {
    out.push(h('p', {}, `Installed firmware: ${r.firmware}. Latest: ${r.latest}.`),
      button(ctx, 'rt-fw', 'Update firmware', () => { r.firmware = r.latest; ctx.ui.msg = 'Firmware updated.'; }, { disabled: r.firmware === r.latest, variant: 'primary' }));
  }
  if (ctx.ui.msg) out.push(note(ctx.ui.msg));
  return out;
}

/* ---------- Mail ---------- */

function mail(ctx) {
  const s = ctx.state;
  const list = s.mail.messages;
  const m = list.find(x => x.id === ctx.ui.mail);
  const verdict = x => ({ phish: ' · reported', safe: ' · kept', deleted: ' · deleted' }[x.verdict] || '');
  const act = (v, text) => button(ctx, `ml-${v}`, text, () => { m.verdict = v; }, { pressed: m.verdict === v });
  return h('div', { class: 'mail' },
    h('div', { class: 'mail-list' }, list.length ? list.map(x => h('button', { type: 'button', 'data-k': `msg-${x.id}`, 'aria-pressed': String(ctx.ui.mail === x.id), onclick: () => ctx.act(() => { ctx.ui.mail = x.id; ctx.ui.msg = ''; }) },
      h('strong', {}, x.from), h('br'), x.subject, h('span', { class: 'dim' }, verdict(x)))) : h('p', {}, 'The inbox is empty.')),
    m ? h('div', { class: 'stack' },
      h('div', {}, h('h4', {}, m.subject), h('p', { class: 'dim' }, `From: ${m.from} <${m.address}>`)),
      h('p', {}, m.body),
      m.link ? h('div', { class: 'row' },
        h('span', { class: 'fake-link' }, m.link.text),
        button(ctx, 'ml-hover', 'Show link address', () => { ctx.ui.msg = `The link actually goes to: ${m.link.url}`; }),
        button(ctx, 'ml-open', 'Open link', () => { m.clicked = true; ctx.ui.msg = `The browser opened ${m.link.url}`; })) : null,
      m.attachment ? h('div', { class: 'row' }, h('span', {}, `📎 ${m.attachment}`), button(ctx, 'ml-attach', 'Open attachment', () => { m.opened = true; ctx.ui.msg = `${m.attachment} opened.`; })) : null,
      ctx.ui.msg ? note(ctx.ui.msg) : null,
      h('div', { class: 'row' }, act('phish', 'Report phishing'), act('safe', 'Keep, it is legitimate'), act('deleted', 'Delete only')))
      : h('p', { class: 'dim' }, 'Select a message to read it.'));
}

/* ---------- Event Viewer ---------- */

function eventvwr(ctx) {
  const s = ctx.state;
  ctx.ui.log ??= 'System';
  const rows = s.events.map((e, i) => ({ ...e, i })).filter(e => e.log === ctx.ui.log);
  const ev = s.events[ctx.ui.ev];
  return [
    choose(ctx, 'ev-log', 'Windows log', ['Application', 'Security', 'System'], ctx.ui.log, v => { ctx.ui.log = v; ctx.ui.ev = null; }),
    ev ? note(`Event ${ev.id}, ${ev.source}: ${ev.message}`) : h('p', { class: 'dim' }, 'Select an event to read its message.'),
    table(['Level', 'Time', 'Source', 'Event ID'], rows.map(e => [button(ctx, `ev-${e.i}`, e.level, () => { ctx.ui.ev = e.i; }, { pressed: ctx.ui.ev === e.i }), e.time, e.source, e.id]), `${ctx.ui.log} log`)
  ];
}

/* ---------- Windows Recovery Environment ---------- */

function recovery(ctx) {
  const s = ctx.state;
  const r = s.recovery;
  const bootable = s.bcd.bcdOk && s.bcd.bootOk && s.bcd.mbrOk;
  ctx.ui.rec ??= 'menu';
  const out = [h('h3', {}, 'Choose an option'),
    h('div', { class: 'grid' }, [
      ['startup', 'Startup Repair'], ['cmd', 'Command Prompt'], ['updates', 'Uninstall Updates'],
      ['restore', 'System Restore'], ['uefi', 'UEFI Firmware Settings'], ['reset', 'Reset this PC'], ['continue', 'Continue to Windows']
    ].map(([id, label]) => button(ctx, `rec-${id}`, label, () => {
      r.message = '';
      if (id === 'cmd') { ctx.open('terminal'); return; }
      ctx.ui.rec = id;
      if (id === 'startup') { r.startupRepairRun = true; r.message = bootable ? 'Startup Repair found no problems.' : 'Startup Repair couldn’t repair your PC. Log file: C:\\Windows\\System32\\Logfiles\\Srt\\SrtTrail.txt (the boot configuration data is damaged).'; }
      if (id === 'updates') r.message = 'No recently installed quality or feature updates could be removed.';
      if (id === 'continue') { r.booted = bootable; r.message = bootable ? 'Windows started successfully.' : 'The PC restarted and stopped again: “Your PC needs to be repaired. Error 0xc000000f”.'; }
    }, { small: false, pressed: ctx.ui.rec === id })))];
  if (ctx.ui.rec === 'uefi') {
    out.push(choose(ctx, 'rec-boot', 'Boot priority', ['USB first', 'Network first', 'Internal disk first'], s.firmware.bootOrder, v => { s.firmware.bootOrder = v; }));
  }
  if (ctx.ui.rec === 'restore') {
    out.push(r.restorePoints.length ? table(['Restore point', ''], r.restorePoints.map((p, i) => [p, button(ctx, `rp-${i}`, 'Restore', () => { r.restored = p; r.message = `Restored to “${p}”. Personal files were not changed.`; })]), 'Restore points')
      : note('No restore points exist on this PC.'));
  }
  if (ctx.ui.rec === 'reset') {
    out.push(note('Reset reinstalls Windows. “Remove everything” erases personal files.', 'bad'),
      h('div', { class: 'row' },
        button(ctx, 'reset-keep', 'Keep my files', () => { s.flags.reset = true; r.message = 'Windows was reset. Installed applications were removed; personal files were kept.'; }, { variant: 'danger' }),
        button(ctx, 'reset-all', 'Remove everything', () => { s.flags.reset = true; s.flags.dataLost = true; r.message = 'Windows was reset and all personal files were erased.'; }, { variant: 'danger' })));
  }
  if (r.message) out.push(note(r.message, r.booted ? 'ok' : 'info'));
  return out;
}

/* ---------- Terminal ---------- */

function terminal(ctx) {
  ctx.ui.term ??= createTerminal({ getMachine: () => ctx.state, shell: 'cmd', admin: ctx.adminByDefault });
  const t = ctx.ui.term;
  t.refresh();
  return [
    h('div', { class: 'row' },
      button(ctx, 'tr-cmd', 'Command Prompt', () => t.setShell('cmd'), { pressed: t.shell === 'cmd' }),
      button(ctx, 'tr-ps', 'PowerShell', () => t.setShell('ps'), { pressed: t.shell === 'ps' }),
      button(ctx, 'tr-admin', 'Run as administrator', () => t.setAdmin(!t.admin), { pressed: t.admin })),
    h('div', { class: 'spacer' }),
    t.el
  ];
}

export const APPS = {
  explorer: { title: 'File Explorer', icon: '📁', run: ['explorer'], render: explorer },
  settings: { title: 'Settings', icon: '⚙️', run: ['settings', 'ms-settings:', 'control'], render: settings },
  terminal: { title: 'Terminal', icon: '⌨️', run: ['cmd', 'powershell', 'wt'], render: terminal },
  taskmgr: { title: 'Task Manager', icon: '📊', run: ['taskmgr'], render: taskmgr },
  services: { title: 'Services', icon: '🧩', run: ['services.msc'], render: services },
  devmgmt: { title: 'Device Manager', icon: '🖨️', run: ['devmgmt.msc'], render: devmgmt },
  diskmgmt: { title: 'Disk Management', icon: '💽', run: ['diskmgmt.msc'], render: diskmgmt },
  eventvwr: { title: 'Event Viewer', icon: '📋', run: ['eventvwr', 'eventvwr.msc'], render: eventvwr },
  msconfig: { title: 'System Configuration', icon: '🛠️', run: ['msconfig'], render: msconfig },
  lusrmgr: { title: 'Local Users and Groups', icon: '👥', run: ['lusrmgr.msc'], render: lusrmgr },
  secpol: { title: 'Local Security Policy', icon: '🔒', run: ['secpol.msc'], render: secpol },
  firewall: { title: 'Defender Firewall', icon: '🧱', run: ['wf.msc', 'firewall.cpl'], render: firewall },
  defender: { title: 'Windows Security', icon: '🛡️', run: ['windowsdefender:'], render: defender },
  browser: { title: 'Browser', icon: '🌐', run: ['msedge', 'inetcpl.cpl'], render: browser },
  mail: { title: 'Mail', icon: '✉️', run: ['outlook'], render: mail },
  router: { title: 'Router Admin', icon: '📶', run: ['192.168.1.1'], render: router },
  recovery: { title: 'Recovery (WinRE)', icon: '🚑', run: ['winre'], render: recovery }
};

export const STANDARD_APPS = ['explorer', 'settings', 'terminal', 'taskmgr', 'services', 'devmgmt', 'diskmgmt', 'eventvwr', 'msconfig', 'lusrmgr', 'secpol', 'firewall', 'defender', 'browser'];

export { merge };
