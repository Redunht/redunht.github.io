// Simulated Command Prompt and PowerShell. A command line is only ever parsed as text and
// matched against the handlers below; nothing is evaluated or sent anywhere.

const PAD = (s, n) => String(s).padEnd(n);
const LPAD = (s, n) => String(s).padStart(n);
const ci = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const isIp = s => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every(n => Number(n) <= 255);

export function tokenize(line) {
  const out = [];
  const re = /"([^"]*)"|(\S+)/g;
  let m;
  while ((m = re.exec(line))) out.push(m[1] !== undefined ? m[1] : m[2]);
  return out;
}

const ok = (out, explain, extra) => ({ out, explain, ok: true, ...extra });
const fail = (out, explain, extra) => ({ out, explain, ok: false, ...extra });

const DENIED = 'System error 5 has occurred.\n\nAccess is denied.\n(Run the console as administrator.)';

/* ---------- file system ---------- */

function resolvePath(m, target) {
  if (!target) return [...m.cwd];
  let parts = target.replace(/\//g, '\\').split('\\');
  let base = [...m.cwd];
  if (/^[a-z]:$/i.test(parts[0])) { base = [parts[0].toUpperCase()]; parts = parts.slice(1); }
  else if (parts[0] === '') { base = [m.cwd[0]]; }
  for (const p of parts) {
    if (p === '' || p === '.') continue;
    if (p === '..') { if (base.length > 1) base.pop(); continue; }
    base.push(p);
  }
  return base;
}

// Returns { node, names } with the stored capitalisation, or null.
function lookup(m, path) {
  let node = m.fs;
  const names = [];
  for (const part of path) {
    if (typeof node !== 'object') return null;
    const key = Object.keys(node).find(k => ci(k, part));
    if (key === undefined) return null;
    node = node[key];
    names.push(key);
  }
  return { node, names };
}

const showPath = names => (names.length === 1 ? `${names[0]}\\` : names.join('\\'));

export function promptFor(m, shell) {
  if (m.mode === 'diskpart') return 'DISKPART>';
  if (m.pending) return '';
  return shell === 'ps' ? `PS ${showPath(m.cwd)}>` : `${showPath(m.cwd)}>`;
}

function changeDir(m, target) {
  if (!target) return ok(showPath(m.cwd), 'cd');
  const found = lookup(m, resolvePath(m, target));
  if (!found || typeof found.node !== 'object') return fail('The system cannot find the path specified.', 'cd');
  m.cwd = found.names;
  return ok('', 'cd');
}

function listDir(m, target, ps) {
  const found = lookup(m, resolvePath(m, target));
  if (!found) return fail(ps ? `Get-ChildItem : Cannot find path '${target}' because it does not exist.` : 'File Not Found', 'dir');
  const entries = typeof found.node === 'object' ? Object.entries(found.node) : [[found.names.at(-1), found.node]];
  if (ps) {
    const rows = entries.map(([n, v]) => `${PAD(typeof v === 'object' ? 'd----' : '-a---', 8)}${LPAD(typeof v === 'string' ? v.length : '', 8)}  ${n}`);
    return ok(`\n    Directory: ${showPath(found.names)}\n\nMode      Length  Name\n----      ------  ----\n${rows.join('\n')}`, 'dir');
  }
  const rows = entries.map(([n, v]) => `12/16/2026  09:00 AM    ${typeof v === 'object' ? '<DIR>         ' : LPAD(v.length, 14)} ${n}`);
  const files = entries.filter(([, v]) => typeof v === 'string').length;
  return ok(` Directory of ${showPath(found.names)}\n\n${rows.join('\n')}\n${LPAD(files, 16)} File(s)\n${LPAD(entries.length - files, 16)} Dir(s)`, 'dir');
}

function makeDir(m, target) {
  if (!target) return fail('The syntax of the command is incorrect.', 'md');
  const path = resolvePath(m, target);
  let node = m.fs;
  let created = false;
  for (const part of path) {
    const key = Object.keys(node).find(k => ci(k, part)) ?? part;
    if (node[key] === undefined) {
      if (node === m.fs) return fail('The system cannot find the drive specified.', 'md');
      if (/[<>:"|?*]/.test(part)) return fail('The filename, directory name, or volume label syntax is incorrect.', 'md');
      node[key] = {}; created = true;
    }
    if (typeof node[key] !== 'object') return fail('A subdirectory or file already exists.', 'md');
    node = node[key];
  }
  return created ? ok('', 'md') : fail('A subdirectory or file already exists.', 'md');
}

function removePath(m, target, { recurse, wantDir }) {
  const label = wantDir === false ? 'del' : 'rmdir';
  if (!target) return fail('The syntax of the command is incorrect.', label);
  const found = lookup(m, resolvePath(m, target));
  if (!found) return fail('The system cannot find the file specified.', label);
  if (found.names.length < 2) return fail('Access is denied.', label);
  const isDir = typeof found.node === 'object';
  if (wantDir === true && !isDir) return fail('The directory name is invalid.', label);
  if (wantDir === false && isDir) return fail('Access is denied. Use rmdir for folders.', label);
  if (isDir && !recurse && Object.keys(found.node).length) return fail('The directory is not empty.', label);
  if (m.cwd.join('\\').toLowerCase().startsWith(found.names.join('\\').toLowerCase())) return fail('The process cannot access the file because it is being used by another process.', label);
  const parent = lookup(m, found.names.slice(0, -1)).node;
  delete parent[found.names.at(-1)];
  return ok('', label);
}

const copyNode = v => (typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);

function robocopy(m, args) {
  const paths = args.filter(a => !a.startsWith('/'));
  const flags = args.filter(a => a.startsWith('/')).map(a => a.toLowerCase());
  if (paths.length < 2) return fail('ERROR : No Destination Directory Specified.\n\nUsage: robocopy source destination [/E] [/Z] [/MIR]', 'robocopy');
  const src = lookup(m, resolvePath(m, paths[0]));
  if (!src || typeof src.node !== 'object') return fail(`ERROR 2 (0x00000002) Accessing Source Directory ${paths[0]}`, 'robocopy');
  makeDir(m, paths[1]);
  const dst = lookup(m, resolvePath(m, paths[1]));
  if (!dst || typeof dst.node !== 'object') return fail('ERROR : Invalid destination.', 'robocopy');
  const mirror = flags.includes('/mir');
  const recurse = mirror || flags.includes('/e') || flags.includes('/s');
  let files = 0; let extra = 0;
  const walk = (from, to, depth) => {
    if (mirror) for (const key of Object.keys(to)) if (!(key in from)) { delete to[key]; extra++; }
    for (const [key, value] of Object.entries(from)) {
      if (typeof value === 'string') { to[key] = value; files++; }
      else if (recurse && depth < 12) {
        if (flags.includes('/s') && !flags.includes('/e') && !mirror && !Object.keys(value).length) continue;
        if (typeof to[key] !== 'object') to[key] = {};
        walk(copyNode(value), to[key], depth + 1);
      }
    }
  };
  walk(copyNode(src.node), dst.node, 0);
  return ok(`-------------------------------------------------\n   ROBOCOPY  ::  Robust File Copy (simulated)\n-------------------------------------------------\n  Source : ${showPath(src.names)}\n    Dest : ${showPath(dst.names)}\n Options : ${flags.join(' ').toUpperCase() || '(none)'}\n\n   Files copied : ${files}\n   Extras removed : ${extra}`, 'robocopy');
}

/* ---------- network ---------- */

const hasAddress = a => !a.disabled && !a.ip.startsWith('169.254') && a.ip !== '0.0.0.0';

function resolveName(m, name) {
  const host = name.toLowerCase();
  if (host === 'localhost' || host === m.hostname.toLowerCase()) return '127.0.0.1';
  if (isIp(host)) return host;
  if (m.net.dnsCache[host]) return m.net.dnsCache[host];
  const a = m.net.adapter;
  if (!hasAddress(a) || !m.net.dnsServers.includes(a.dns)) return null;
  const ip = m.net.records[host] || null;
  if (ip) m.net.dnsCache[host] = ip;
  return ip;
}

function reachable(m, ip) {
  if (ip === '127.0.0.1') return true;
  const a = m.net.adapter;
  if (!hasAddress(a)) return false;
  if (ip === a.ip) return true;
  const local = ip.split('.').slice(0, 3).join('.') === a.ip.split('.').slice(0, 3).join('.');
  if (!local && a.gateway !== m.net.lease.gateway) return false;
  return m.net.reachable.includes(ip);
}

function ping(m, args) {
  let count = 4;
  const n = args.findIndex(a => /^[-/]n$/i.test(a));
  if (n >= 0) count = Math.min(Math.max(parseInt(args[n + 1], 10) || 4, 1), 10);
  const forever = args.some(a => /^[-/]t$/i.test(a));
  const host = args.filter((a, i) => !/^[-/]/.test(a) && !(n >= 0 && i === n + 1)).pop();
  if (!host) return fail('Usage: ping [-t] [-n count] target_name', 'ping');
  const ip = resolveName(m, host);
  if (!ip) return fail(`Ping request could not find host ${host}. Please check the name and try again.`, 'ping');
  const up = reachable(m, ip);
  const line = up ? `Reply from ${ip}: bytes=32 time${ip === '127.0.0.1' ? '<1ms' : '=4ms'} TTL=${ip.startsWith('192.168') ? 128 : 56}`
    : hasAddress(m.net.adapter) ? 'Request timed out.' : 'PING: transmit failed. General failure.';
  const got = up ? count : 0;
  const out = `\nPinging ${host}${isIp(host) ? '' : ` [${ip}]`} with 32 bytes of data:\n${Array(count).fill(line).join('\n')}\n\nPing statistics for ${ip}:\n    Packets: Sent = ${count}, Received = ${got}, Lost = ${count - got} (${up ? 0 : 100}% loss),${forever ? '\n\n(Simulation: -t would repeat until Ctrl+C. Stopped after 4 replies.)' : ''}`;
  return up ? ok(out, 'ping') : fail(out, 'ping');
}

function hops(m, ip) {
  if (ip.startsWith('192.168.1.') || ip === '127.0.0.1') return [ip];
  return [m.net.adapter.gateway, '100.64.0.1', '203.0.113.9', ip];
}

function tracert(m, args, pathping) {
  const name = pathping ? 'pathping' : 'tracert';
  const host = args.filter(a => !/^[-/]/.test(a)).pop();
  if (!host) return fail(`Usage: ${name} [-d] target_name`, name);
  const ip = resolveName(m, host);
  if (!ip) return fail(`Unable to resolve target system name ${host}.`, name);
  const up = reachable(m, ip);
  const list = up ? hops(m, ip) : [m.net.adapter.gateway, '*', '*'];
  if (pathping) {
    const rows = list.map((h, i) => `${LPAD(i + 1, 3)}  ${PAD(h, 18)} ${h === '*' ? '100%' : '  0%'} loss`);
    return ok(`\nTracing route to ${host} [${ip}]\nComputing statistics...\n\nHop  Address            Lost/Sent\n${rows.join('\n')}\n\nTrace complete.`, name);
  }
  const rows = list.map((h, i) => (h === '*' ? `${LPAD(i + 1, 3)}     *        *        *     Request timed out.` : `${LPAD(i + 1, 3)}    ${1 + i * 6} ms    ${2 + i * 6} ms    ${1 + i * 6} ms  ${h}`));
  return ok(`\nTracing route to ${host} [${ip}] over a maximum of 30 hops\n\n${rows.join('\n')}\n\nTrace complete.`, name);
}

function ipconfig(m, args) {
  const a = m.net.adapter;
  const flag = (args[0] || '').toLowerCase();
  const head = '\nWindows IP Configuration\n';
  if (a.disabled) return ok(`${head}\nEthernet adapter ${a.name}:\n\n   Media State . . . . . . . . . . . : Media disconnected`, 'ipconfig');
  const block = () => `\nEthernet adapter ${a.name}:\n\n   IPv4 Address. . . . . . . . . . . : ${a.ip}\n   Subnet Mask . . . . . . . . . . . : ${a.mask}\n   Default Gateway . . . . . . . . . : ${a.gateway}`;
  if (!flag) return ok(head + block(), 'ipconfig');
  if (flag === '/all') {
    return ok(`${head}\n   Host Name . . . . . . . . . . . . : ${m.hostname}\n${block()}\n   Physical Address. . . . . . . . . : ${a.mac}\n   DHCP Enabled. . . . . . . . . . . : ${a.dhcp ? 'Yes' : 'No'}${a.dhcp && hasAddress(a) ? '\n   DHCP Server . . . . . . . . . . . : 192.168.1.1' : ''}\n   DNS Servers . . . . . . . . . . . : ${a.dns}`, 'ipconfig');
  }
  if (flag === '/flushdns') {
    m.net.dnsCache = {};
    return ok(`${head}\nSuccessfully flushed the DNS Resolver Cache.`, 'ipconfig');
  }
  if (flag === '/displaydns') {
    const rows = Object.entries(m.net.dnsCache).map(([n, ip]) => `    ${n}\n    ----------------------------------------\n    A (Host) Record . . . : ${ip}\n`);
    return ok(`${head}\n${rows.join('\n') || '    (the cache is empty)'}`, 'ipconfig');
  }
  if (flag === '/release' || flag === '/renew') {
    if (!a.dhcp) return fail(`${head}\nThe operation failed as no adapter is in the state permissible for this operation.`, 'ipconfig');
    if (flag === '/release') Object.assign(a, { ip: '0.0.0.0', mask: '0.0.0.0', gateway: '' });
    else if (m.net.dhcpAvailable) Object.assign(a, m.net.lease);
    else Object.assign(a, { ip: '169.254.23.8', mask: '255.255.0.0', gateway: '' });
    return ok(head + block(), 'ipconfig');
  }
  return fail('Error: unrecognized or incomplete command line.\n\nUSAGE: ipconfig [/all | /release | /renew | /flushdns | /displaydns]', 'ipconfig');
}

function nslookup(m, args) {
  const name = args.find(a => !a.startsWith('-'));
  if (!name) return fail('Usage: nslookup name [server]', 'nslookup');
  const server = args[1] || m.net.adapter.dns;
  const head = `Server:  ${server === '192.168.1.10' ? 'dc01.corp.local' : 'UnKnown'}\nAddress:  ${server}\n`;
  if (!hasAddress(m.net.adapter) || !m.net.dnsServers.includes(server)) return fail(`${head}\nDNS request timed out.\n    timeout was 2 seconds.\n*** Request to ${server} timed-out`, 'nslookup');
  const ip = m.net.records[name.toLowerCase()];
  if (!ip) return fail(`${head}\n*** ${server} can't find ${name}: Non-existent domain`, 'nslookup');
  return ok(`${head}\nName:    ${name}\nAddress:  ${ip}`, 'nslookup');
}

function netstat(m, args, admin) {
  const flags = args.join('').replace(/[-/]/g, '').toLowerCase();
  if (/[^anobr]/.test(flags)) return fail('Usage: netstat [-a] [-b] [-n] [-o] [-r]', 'netstat');
  if (flags.includes('b') && !admin) return fail('The requested operation requires elevation.', 'netstat');
  if (flags.includes('r')) return ok(`IPv4 Route Table\n===========================================================\nNetwork Destination      Netmask          Gateway\n        0.0.0.0          0.0.0.0      ${m.net.adapter.gateway}\n    192.168.1.0    255.255.255.0      On-link`, 'netstat');
  const rows = m.net.connections
    .filter(c => flags.includes('a') || c.state === 'ESTABLISHED')
    .map(c => {
      const proc = m.processes.find(p => p.pid === c.pid);
      return `  ${PAD(c.proto, 6)}${PAD(c.local, 23)}${PAD(c.foreign, 23)}${PAD(c.state, 13)}${flags.includes('o') ? c.pid : ''}${flags.includes('b') && proc ? `\n [${proc.name}]` : ''}`;
    });
  return ok(`\nActive Connections\n\n  Proto Local Address          Foreign Address        State        ${flags.includes('o') ? 'PID' : ''}\n${rows.join('\n')}`, 'netstat');
}

/* ---------- accounts, services, processes ---------- */

const findUser = (m, name) => m.users.find(u => ci(u.name, name || ''));
const findGroup = (m, name) => m.groups.find(g => ci(g, name || ''));
const findService = (m, name) => m.services.find(s => ci(s.name, name || '') || ci(s.display, name || ''));

function netCommand(m, args, admin) {
  const [verb = '', ...rest] = args;
  const v = verb.toLowerCase();
  const flags = rest.filter(a => a.startsWith('/')).map(a => a.toLowerCase());
  const words = rest.filter(a => !a.startsWith('/'));

  if (v === 'use') {
    if (!rest.length) {
      const rows = Object.entries(m.net.drives).map(([d, p]) => `OK           ${PAD(d, 10)}${p}`);
      return ok(`Status       Local     Remote\n-------------------------------------------\n${rows.join('\n') || 'There are no entries in the list.'}`, 'net use');
    }
    const letter = words[0]?.toUpperCase();
    if (flags.includes('/delete')) {
      if (!m.net.drives[letter]) return fail('The network connection could not be found.', 'net use');
      delete m.net.drives[letter];
      return ok(`${letter} was deleted successfully.`, 'net use');
    }
    const unc = words[1];
    if (!/^[A-Z]:$/.test(letter || '') || !unc) return fail('Usage: net use X: \\\\server\\share [/persistent:yes|no]\n       net use X: /delete', 'net use');
    if (m.net.drives[letter] || letter === 'C:') return fail('System error 85 has occurred.\n\nThe local device name is already in use.', 'net use');
    const server = unc.split('\\')[2];
    const ip = server && resolveName(m, server);
    if (!ip || !reachable(m, ip) || !m.net.shares.includes(unc.toLowerCase())) return fail('System error 53 has occurred.\n\nThe network path was not found.', 'net use');
    m.net.drives[letter] = unc;
    return ok('The command completed successfully.', 'net use');
  }

  if (v === 'user') {
    const [name, password] = words;
    if (!name) return ok(`\nUser accounts for \\\\${m.hostname}\n\n-------------------------------------------\n${m.users.map(u => u.name).join('   ')}\nThe command completed successfully.`, 'net user');
    const user = findUser(m, name);
    const changing = flags.length > 0 || password !== undefined;
    if (changing && !admin) return fail(DENIED, 'net user');
    if (flags.includes('/add')) {
      if (user) return fail('The account already exists.', 'net user');
      if (!/^[\w.-]{1,20}$/.test(name)) return fail('The user name could not be used.', 'net user');
      m.users.push({ name, fullName: '', enabled: true, groups: ['Users'] });
      return ok('The command completed successfully.', 'net user');
    }
    if (!user) return fail('The user name could not be found.', 'net user');
    if (flags.includes('/delete')) {
      if (ci(user.name, m.user)) return fail('You cannot delete the account you are signed in with.', 'net user');
      m.users.splice(m.users.indexOf(user), 1);
      return ok('The command completed successfully.', 'net user');
    }
    const active = flags.find(f => f.startsWith('/active:'));
    if (active) user.enabled = active.endsWith('yes');
    if (changing) return ok('The command completed successfully.', 'net user');
    return ok(`User name                    ${user.name}\nFull Name                    ${user.fullName}\nAccount active               ${user.enabled ? 'Yes' : 'No'}\nLocal Group Memberships      ${user.groups.map(g => `*${g}`).join(' ')}\nThe command completed successfully.`, 'net user');
  }

  if (v === 'localgroup') {
    const [groupName, member] = words;
    if (!groupName) return ok(`Aliases for \\\\${m.hostname}\n\n${m.groups.map(g => `*${g}`).join('\n')}`, 'net localgroup');
    const group = findGroup(m, groupName);
    if (!group) return fail('The specified local group does not exist.', 'net localgroup');
    if (!member) return ok(`Alias name     ${group}\nMembers\n\n-------------------------------------------\n${m.users.filter(u => u.groups.includes(group)).map(u => u.name).join('\n')}`, 'net localgroup');
    if (!admin) return fail(DENIED, 'net localgroup');
    const user = findUser(m, member);
    if (!user) return fail('There is no such global user or group.', 'net localgroup');
    if (flags.includes('/add')) {
      if (user.groups.includes(group)) return fail('The specified account name is already a member of the group.', 'net localgroup');
      user.groups.push(group);
    } else if (flags.includes('/delete')) user.groups = user.groups.filter(g => g !== group);
    else return fail('Usage: net localgroup group user /add | /delete', 'net localgroup');
    return ok('The command completed successfully.', 'net localgroup');
  }

  if (v === 'start' || v === 'stop') {
    const name = words.join(' ');
    if (!name) return ok(`These services are running:\n\n${m.services.filter(s => s.status === 'Running').map(s => `   ${s.display}`).join('\n')}`, 'net start');
    if (!admin) return fail(DENIED, 'net start');
    const s = findService(m, name);
    if (!s) return fail('The service name is invalid.', 'net start');
    if (v === 'start') {
      if (s.status === 'Running') return fail('The requested service has already been started.', 'net start');
      if (s.start === 'Disabled') return fail('System error 1058 has occurred.\n\nThe service cannot be started because it is disabled.', 'net start');
      s.status = 'Running';
      return ok(`The ${s.display} service was started successfully.`, 'net start');
    }
    if (s.status !== 'Running') return fail(`The ${s.display} service is not started.`, 'net start');
    s.status = 'Stopped';
    return ok(`The ${s.display} service was stopped successfully.`, 'net start');
  }

  return fail('The syntax of this command is:\n\nNET [ USE | USER | LOCALGROUP | START | STOP ]', 'net user');
}

function tasklist(m) {
  const rows = m.processes.map(p => `${PAD(p.name, 26)}${LPAD(p.pid, 8)} ${PAD(p.user, 10)}${LPAD(`${p.mem} MB`, 10)}${LPAD(`${p.cpu}%`, 6)}`);
  return ok(`\nImage Name                     PID User       Mem Usage   CPU\n========================= ======== ========== ========= =====\n${rows.join('\n')}`, 'tasklist');
}

function killProcess(m, match, admin, force) {
  const targets = m.processes.filter(match);
  if (!targets.length) return fail('ERROR: The process was not found.', 'taskkill');
  const lines = [];
  let success = true;
  for (const p of targets) {
    if (p.protected) { lines.push(`ERROR: The process "${p.name}" with PID ${p.pid} could not be terminated.\nReason: ${admin ? 'This is a critical system process.' : 'Access is denied.'}`); success = false; continue; }
    if (p.user !== m.user && !admin) { lines.push(`ERROR: Access is denied for PID ${p.pid}.`); success = false; continue; }
    if (p.hung && !force) { lines.push(`ERROR: The process "${p.name}" with PID ${p.pid} could not be terminated.\nReason: This process can only be terminated forcefully (/F).`); success = false; continue; }
    m.processes.splice(m.processes.indexOf(p), 1);
    m.net.connections = m.net.connections.filter(c => c.pid !== p.pid);
    lines.push(`SUCCESS: The process "${p.name}" with PID ${p.pid} has been terminated.`);
  }
  return success ? ok(lines.join('\n'), 'taskkill') : fail(lines.join('\n'), 'taskkill');
}

function taskkill(m, args, admin) {
  const lower = args.map(a => a.toLowerCase());
  const force = lower.includes('/f');
  const pid = lower.indexOf('/pid');
  const im = lower.indexOf('/im');
  if (pid >= 0 && args[pid + 1]) return killProcess(m, p => p.pid === Number(args[pid + 1]), admin, force);
  if (im >= 0 && args[im + 1]) return killProcess(m, p => ci(p.name, args[im + 1]), admin, force);
  return fail('ERROR: Invalid syntax.\nUsage: taskkill /PID processid [/F]\n       taskkill /IM imagename [/F]', 'taskkill');
}

/* ---------- repair and disk ---------- */

function sfc(m, args, admin) {
  const flag = (args[0] || '').toLowerCase();
  if (!['/scannow', '/verifyonly'].includes(flag)) return fail('Microsoft (R) Windows (R) Resource Checker (simulated)\n\nSFC /SCANNOW      Scan and repair protected system files\nSFC /VERIFYONLY   Scan without repairing', 'sfc');
  if (!admin) return fail('You must be an administrator running a console session in order to use the sfc utility.', 'sfc');
  const head = 'Beginning system scan. This process will take some time.\n\nVerification 100% complete.\n\n';
  if (!m.health.systemFilesCorrupt) return ok(`${head}Windows Resource Protection did not find any integrity violations.`, 'sfc');
  if (flag === '/verifyonly') return ok(`${head}Windows Resource Protection found integrity violations. (Nothing was repaired.)`, 'sfc');
  if (m.health.componentStoreCorrupt) return ok(`${head}Windows Resource Protection found corrupt files but was unable to fix some of them.`, 'sfc');
  m.health.systemFilesCorrupt = false;
  return ok(`${head}Windows Resource Protection found corrupt files and successfully repaired them.`, 'sfc', { repaired: true });
}

function dism(m, args, admin) {
  const flags = args.map(a => a.toLowerCase());
  const usage = 'Usage: DISM /Online /Cleanup-Image /CheckHealth | /ScanHealth | /RestoreHealth';
  if (!flags.includes('/online') || !flags.includes('/cleanup-image')) return fail(usage, 'dism');
  if (!admin) return fail('Error: 740\n\nElevated permissions are required to run DISM.', 'dism');
  const head = 'Deployment Image Servicing and Management tool (simulated)\nImage Version: 10.0.26100\n\n';
  if (flags.includes('/restorehealth')) {
    m.health.componentStoreCorrupt = false;
    return ok(`${head}[==========================100.0%==========================]\nThe restore operation completed successfully.\nThe operation completed successfully.`, 'dism');
  }
  if (flags.includes('/checkhealth') || flags.includes('/scanhealth')) {
    return ok(`${head}${m.health.componentStoreCorrupt ? 'The component store is repairable.' : 'No component store corruption detected.'}\nThe operation completed successfully.`, 'dism');
  }
  return fail(usage, 'dism');
}

export const volumes = m => m.disks.flatMap(d => d.parts.filter(p => p.letter).map(p => ({ ...p, disk: d.id })));

function chkdsk(m, args, admin) {
  const flags = args.filter(a => a.startsWith('/')).map(a => a.toLowerCase());
  const letter = (args.find(a => /^[a-z]:$/i.test(a)) || m.cwd[0]).toUpperCase()[0];
  const vol = volumes(m).find(v => v.letter === letter);
  if (!vol) return fail('The specified drive was not found.', 'chkdsk');
  if (!admin) return fail('Access Denied as you do not have sufficient privileges.\nYou have to invoke this utility running in elevated mode.', 'chkdsk');
  const fix = flags.includes('/f') || flags.includes('/r');
  const dirty = m.health.diskDirty && letter === 'C';
  if (fix && letter === 'C') {
    m.pending = { type: 'chkdsk' };
    return ok('The type of the file system is NTFS.\nCannot lock current drive.\n\nChkdsk cannot run because the volume is in use by another\nprocess. Would you like to schedule this volume to be\nchecked the next time the system restarts? (Y/N)', 'chkdsk');
  }
  const head = `The type of the file system is ${vol.fs}.\n\nStage 1: Examining basic file system structure ...\nStage 2: Examining file name linkage ...\nStage 3: Examining security descriptors ...\n${flags.includes('/r') ? 'Stage 4: Looking for bad clusters in user file data ...\nStage 5: Looking for bad, free clusters ...\n' : ''}`;
  if (dirty) return ok(`${head}\nErrors found.  CHKDSK cannot continue in read-only mode.`, 'chkdsk');
  return ok(`${head}\nWindows has scanned the file system and found no problems.`, 'chkdsk');
}

function shutdown(m, args) {
  const flags = args.map(a => a.toLowerCase());
  if (flags.includes('/r')) {
    let extra = '';
    if (m.health.chkdskScheduled) {
      m.health.chkdskScheduled = false;
      m.health.diskDirty = false;
      extra = '\nDuring startup: CHKDSK ran on C: and corrected file system errors.';
    }
    m.cwd = ['C:', 'Users', m.user];
    return ok(`(Simulated restart)${extra}\nThe virtual PC has restarted.`, 'shutdown');
  }
  if (flags.includes('/s')) return ok('(Simulated shutdown) The virtual PC would now power off.', 'shutdown');
  return fail('Usage: shutdown /r [/t seconds]  (restart)\n       shutdown /s [/t seconds]  (shut down)', 'shutdown');
}

function bootrec(m, args, admin) {
  if (!admin) return fail('The requested operation requires elevation.', 'bootrec');
  const flag = (args[0] || '').toLowerCase();
  if (flag === '/fixmbr') { m.bcd.mbrOk = true; return ok('The operation completed successfully.', 'bootrec'); }
  if (flag === '/fixboot') { m.bcd.bootOk = true; return ok('The operation completed successfully.', 'bootrec'); }
  if (flag === '/scanos') return ok('Scanning all disks for Windows installations.\n\nTotal identified Windows installations: 1\n[1]  C:\\Windows', 'bootrec');
  if (flag === '/rebuildbcd') { m.pending = { type: 'bcd' }; return ok('Scanning all disks for Windows installations.\n\nTotal identified Windows installations: 1\n[1]  C:\\Windows\nAdd installation to boot list? Yes(Y)/No(N)', 'bootrec'); }
  return fail('Usage: bootrec /fixmbr | /fixboot | /scanos | /rebuildbcd', 'bootrec');
}

/* ---------- diskpart sub-shell ---------- */

const gb = n => (n >= 1 ? `${Math.round(n)} GB` : `${Math.round(n * 1024)} MB`);
const freeOn = d => Math.max(0, d.size - d.parts.reduce((a, p) => a + p.size, 0));

function diskpart(m, args) {
  const [a = '', b = '', ...rest] = args.map(x => x.toLowerCase());
  const s = m.dp;
  const disk = () => m.disks.find(d => d.id === s.disk);
  const part = () => disk()?.parts[s.part];
  const need = what => fail(`There is no ${what} selected.\nSelect a ${what} and try again.`, 'diskpart');
  if (a === 'exit') { m.mode = null; m.dp = null; return ok('Leaving DiskPart...', 'diskpart'); }
  if (a === 'help' || a === '?') return ok('LIST DISK | VOLUME | PARTITION\nSELECT DISK n | VOLUME n | PARTITION n\nDETAIL DISK\nCLEAN\nCONVERT GPT | MBR\nCREATE PARTITION PRIMARY [SIZE=mb]\nFORMAT FS=NTFS [LABEL=name] [QUICK]\nASSIGN LETTER=x\nEXIT', 'diskpart');
  if (a === 'list' && b === 'disk') return ok(`  Disk ###  Status    Size     Free     Gpt\n  --------  --------  -------  -------  ---\n${m.disks.map(d => `${s.disk === d.id ? '*' : ' '} Disk ${d.id}    ${PAD(d.online ? 'Online' : 'Offline', 10)}${LPAD(gb(d.size), 7)}  ${LPAD(gb(freeOn(d)), 7)}   ${d.style === 'GPT' ? '*' : ''}`).join('\n')}`, 'diskpart');
  if (a === 'list' && b === 'volume') return ok(`  Volume ###  Ltr  Label        Fs     Size\n  ----------  ---  -----------  -----  -------\n${volumes(m).map((v, i) => `  Volume ${i}     ${PAD(v.letter, 5)}${PAD(v.label || '', 13)}${PAD(v.fs || 'RAW', 7)}${LPAD(gb(v.size), 7)}`).join('\n')}`, 'diskpart');
  if (a === 'list' && b === 'partition') {
    if (!disk()) return need('disk');
    if (!disk().parts.length) return ok('There are no partitions on this disk to show.', 'diskpart');
    return ok(`  Partition ###  Type       Size\n  -------------  ---------  -------\n${disk().parts.map((p, i) => `${s.part === i ? '*' : ' '} Partition ${i + 1}    ${PAD(p.kind, 11)}${LPAD(gb(p.size), 7)}`).join('\n')}`, 'diskpart');
  }
  if (a === 'select') {
    const n = Number(rest[0]);
    if (b === 'disk') { if (!m.disks.some(d => d.id === n)) return fail('The disk you specified is not valid.', 'diskpart'); s.disk = n; s.part = null; return ok(`Disk ${n} is now the selected disk.`, 'diskpart'); }
    if (b === 'volume') {
      const v = volumes(m)[n];
      if (!v) return fail('The volume you specified is not valid.', 'diskpart');
      s.disk = v.disk; s.part = disk().parts.findIndex(p => p.letter === v.letter);
      return ok(`Volume ${n} is the selected volume.`, 'diskpart');
    }
    if (b === 'partition') {
      if (!disk()) return need('disk');
      if (!disk().parts[n - 1]) return fail('The partition you specified is not valid.', 'diskpart');
      s.part = n - 1;
      return ok(`Partition ${n} is now the selected partition.`, 'diskpart');
    }
  }
  if (a === 'detail' && b === 'disk') {
    if (!disk()) return need('disk');
    return ok(`Disk ${disk().id}\nType   : SATA\nStyle  : ${disk().style || 'Not initialized'}\nSize   : ${gb(disk().size)}`, 'diskpart');
  }
  if (a === 'clean') {
    if (!disk()) return need('disk');
    if (disk().parts.some(p => p.protected)) return fail('Virtual Disk Service error:\nClean is not allowed on the disk containing the current boot, system, pagefile volume.', 'diskpart');
    if (disk().parts.some(p => p.used > 0)) m.flags.dataLost = true;
    disk().parts = []; s.part = null;
    return ok('DiskPart succeeded in cleaning the disk.', 'diskpart');
  }
  if (a === 'convert' && (b === 'gpt' || b === 'mbr')) {
    if (!disk()) return need('disk');
    if (disk().parts.length) return fail('The specified disk is not empty. Only empty disks can be converted.', 'diskpart');
    disk().style = b.toUpperCase(); disk().initialized = true;
    return ok(`DiskPart successfully converted the selected disk to ${b.toUpperCase()} format.`, 'diskpart');
  }
  if (a === 'create' && b === 'partition' && rest[0] === 'primary') {
    if (!disk()) return need('disk');
    const size = rest.find(x => x.startsWith('size='));
    const free = freeOn(disk());
    const wanted = size ? Number(size.slice(5)) / 1024 : free;
    if (!(wanted > 0) || wanted > free + 0.01) return fail('No usable free extent could be found. There may be insufficient free space.', 'diskpart');
    disk().initialized = true;
    disk().style = disk().style || 'MBR';
    disk().parts.push({ kind: 'Basic', size: wanted, fs: '', label: '' });
    s.part = disk().parts.length - 1;
    return ok('DiskPart succeeded in creating the specified partition.', 'diskpart');
  }
  if (a === 'format') {
    const all = [b, ...rest];
    if (!part()) return need('volume');
    if (part().protected) return fail('Virtual Disk Service error:\nThe operation is not allowed on the current boot or system volume.', 'diskpart');
    const fs = all.find(x => x.startsWith('fs='))?.slice(3);
    if (!['ntfs', 'fat32', 'exfat'].includes(fs)) return fail('Usage: format fs=ntfs|fat32|exfat [label=name] [quick]', 'diskpart');
    const label = all.find(x => x.startsWith('label='))?.slice(6);
    part().fs = fs === 'exfat' ? 'exFAT' : fs.toUpperCase();
    if (label !== undefined) part().label = label;
    if (part().used > 0) m.flags.dataLost = true;
    part().used = 0;
    return ok('  100 percent completed\n\nDiskPart successfully formatted the volume.', 'diskpart');
  }
  if (a === 'assign') {
    if (!part()) return need('volume');
    const letter = (b.startsWith('letter=') ? b.slice(7) : '').toUpperCase();
    if (letter && !/^[D-Z]$/.test(letter)) return fail('The drive letter is not valid.', 'diskpart');
    const used = volumes(m).map(v => v.letter);
    const next = letter || [...'DEFGHIJ'].find(l => !used.includes(l));
    if (used.includes(next)) return fail('The specified drive letter is not free to be assigned.', 'diskpart');
    part().letter = next;
    return ok('DiskPart successfully assigned the drive letter or mount point.', 'diskpart');
  }
  return fail('Microsoft DiskPart (simulated): unknown command. Type HELP.', 'diskpart');
}

/* ---------- system info ---------- */

function systeminfo(m) {
  return ok(`Host Name:                 ${m.hostname}\nOS Name:                   Microsoft ${m.os.name}\nOS Version:                10.0.${m.os.build}\nRegistered Owner:          ${m.user}\nSystem Type:               x64-based PC\nTotal Physical Memory:     16,192 MB\nDomain:                    ${m.workgroup}\nNetwork Card(s):           1 NIC(s) Installed.\n                           [01]: ${m.net.adapter.name} - ${m.net.adapter.ip}`, 'systeminfo');
}

function whoami(m, args, admin) {
  const flag = (args[0] || '').toLowerCase();
  const user = findUser(m, m.user);
  if (flag === '/groups') return ok(`GROUP INFORMATION\n-----------------\n${user.groups.map(g => `BUILTIN\\${g}`).join('\n')}\nMandatory Label\\${admin ? 'High' : 'Medium'} Mandatory Level`, 'whoami');
  if (flag === '/priv') return ok(`PRIVILEGES INFORMATION\n----------------------\n${(admin ? ['SeBackupPrivilege', 'SeRestorePrivilege', 'SeShutdownPrivilege', 'SeTakeOwnershipPrivilege'] : ['SeShutdownPrivilege', 'SeChangeNotifyPrivilege']).join('\n')}`, 'whoami');
  return ok(`${m.hostname.toLowerCase()}\\${m.user.toLowerCase()}`, 'whoami');
}

const GUI = {
  msconfig: 'System Configuration (boot options, services, startup)',
  'eventvwr.msc': 'Event Viewer', 'diskmgmt.msc': 'Disk Management', 'devmgmt.msc': 'Device Manager',
  'services.msc': 'Services', 'lusrmgr.msc': 'Local Users and Groups', 'gpedit.msc': 'Local Group Policy Editor',
  'taskschd.msc': 'Task Scheduler', 'perfmon.msc': 'Performance Monitor', 'certmgr.msc': 'Certificate Manager',
  msinfo32: 'System Information', resmon: 'Resource Monitor', regedit: 'Registry Editor', cleanmgr: 'Disk Cleanup',
  dfrgui: 'Optimize Drives', taskmgr: 'Task Manager', 'wf.msc': 'Windows Defender Firewall with Advanced Security'
};

// Executables that behave the same in both shells.
function native(m, name, args, admin) {
  switch (name) {
    case 'ipconfig': return ipconfig(m, args);
    case 'ping': return ping(m, args);
    case 'tracert': return tracert(m, args, false);
    case 'pathping': return tracert(m, args, true);
    case 'nslookup': return nslookup(m, args);
    case 'netstat': return netstat(m, args, admin);
    case 'net': return netCommand(m, args, admin);
    case 'tasklist': return tasklist(m);
    case 'taskkill': return taskkill(m, args, admin);
    case 'sfc': return sfc(m, args, admin);
    case 'dism': return dism(m, args, admin);
    case 'chkdsk': return chkdsk(m, args, admin);
    case 'shutdown': return shutdown(m, args);
    case 'bootrec': return bootrec(m, args, admin);
    case 'bcdboot':
      if (!admin) return fail('Access is denied.', 'bcdboot');
      if (!args[0] || !lookup(m, resolvePath(m, args[0]))) return fail('Usage: bcdboot C:\\Windows', 'bcdboot');
      m.bcd.bcdOk = true; m.bcd.bootOk = true;
      return ok('Boot files successfully created.', 'bcdboot');
    case 'diskpart':
      if (!admin) return fail('The requested operation requires elevation.', 'diskpart');
      m.mode = 'diskpart'; m.dp = { disk: null, part: null };
      return ok(`Microsoft DiskPart version 10.0 (simulated)\nOn computer: ${m.hostname}\nType HELP for commands, EXIT to leave.`, 'diskpart');
    case 'format': {
      const letter = (args.find(a => /^[a-z]:$/i.test(a)) || '').toUpperCase();
      if (!letter) return fail('Required parameter missing. Usage: format X: /fs:ntfs /q', 'format');
      if (!admin) return fail('Access Denied.', 'format');
      const vol = volumes(m).find(v => `${v.letter}:` === letter);
      if (!vol) return fail('The system cannot find the drive specified.', 'format');
      if (vol.protected) return fail('You cannot format the volume that Windows is using.', 'format');
      const fsArg = args.find(a => a.toLowerCase().startsWith('/fs:'));
      m.pending = { type: 'format', letter: vol.letter, fs: fsArg ? fsArg.slice(4).toUpperCase() : vol.fs || 'NTFS' };
      return ok(`WARNING, ALL DATA ON NON-REMOVABLE DISK\nDRIVE ${letter} WILL BE LOST!\nProceed with Format (Y/N)?`, 'format');
    }
    case 'gpupdate': return ok('Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.', 'gpupdate');
    case 'gpresult': {
      const f = (args[0] || '').toLowerCase();
      if (f === '/r') return ok(`RSOP data for ${m.hostname}\\${m.user}\n\nCOMPUTER SETTINGS\n    Applied Group Policy Objects\n        Default Domain Policy\n        Workstation Baseline\n${admin ? '' : '    (run elevated to see all computer settings)\n'}\nUSER SETTINGS\n    Applied Group Policy Objects\n        Drive Mappings`, 'gpresult');
      if (f === '/h' && args[1]) return ok(`(Simulated) An HTML report would be saved to ${args[1]}.`, 'gpresult');
      return fail('Usage: gpresult /r   or   gpresult /h report.html', 'gpresult');
    }
    case 'systeminfo': return systeminfo(m);
    case 'hostname': return ok(m.hostname, 'hostname');
    case 'whoami': return whoami(m, args, admin);
    case 'winver': return ok(`(Opens a window) About Windows\n${m.os.name}, version ${m.os.version} (OS build ${m.os.build})`, 'winver');
    case 'w32tm': {
      const f = (args[0] || '').toLowerCase();
      if (f === '/resync') {
        if (!admin) return fail('The following error occurred: Access is denied. (0x80070005)', 'w32tm');
        const s = findService(m, 'W32Time');
        if (s.status !== 'Running') return fail('The following error occurred: The service has not been started.', 'w32tm');
        m.clock.synced = true;
        return ok('Sending resync command to local computer\nThe command completed successfully.', 'w32tm');
      }
      if (f === '/query') return ok(`Source: ${m.clock.synced ? 'dc01.corp.local' : 'Local CMOS Clock'}\nLast Successful Sync: ${m.clock.synced ? 'moments ago' : 'unspecified'}`, 'w32tm');
      return fail('Usage: w32tm /resync | /query /status', 'w32tm');
    }
    default:
      if (GUI[name]) return ok(`(This opens a graphical tool on a real PC: ${GUI[name]}. Practise it in the PBQ simulator desktop.)`, name);
      return null;
  }
}

/* ---------- Command Prompt ---------- */

const CMD_HELP = `Commands available in this simulator:
  Files     cd, dir, md, rmdir, del, type, copy, ren, robocopy
  Network   ipconfig, ping, tracert, pathping, nslookup, netstat, net use
  Accounts  net user, net localgroup, whoami
  System    systeminfo, hostname, winver, tasklist, taskkill, net start, net stop
  Repair    sfc, DISM, chkdsk, bootrec, bcdboot, w32tm, shutdown
  Disks     diskpart, format
  Policy    gpupdate, gpresult
  Screen    cls, help`;

function runCmd(m, name, args, admin, raw) {
  if (/^cd(\.\.|\\)/i.test(name)) return changeDir(m, raw.slice(2).trim());
  switch (name) {
    case 'help': return ok(CMD_HELP, 'help');
    case 'cls': return ok('', 'cls', { clear: true });
    case 'ver': return ok(`Microsoft Windows [Version 10.0.${m.os.build}]`, 'winver');
    case 'cd': case 'chdir': return changeDir(m, args.filter(a => a.toLowerCase() !== '/d').join(' '));
    case 'dir': return listDir(m, args.find(a => !a.startsWith('/')), false);
    case 'md': case 'mkdir': return makeDir(m, args[0]);
    case 'rd': case 'rmdir': return removePath(m, args.find(a => !a.startsWith('/')), { recurse: args.some(a => a.toLowerCase() === '/s'), wantDir: true });
    case 'del': case 'erase': return removePath(m, args.find(a => !a.startsWith('/')), { wantDir: false });
    case 'type': {
      const f = args[0] && lookup(m, resolvePath(m, args[0]));
      return f && typeof f.node === 'string' ? ok(f.node, 'type') : fail('The system cannot find the file specified.', 'type');
    }
    case 'copy': {
      const src = args[0] && lookup(m, resolvePath(m, args[0]));
      if (!src || typeof src.node !== 'string' || !args[1]) return fail('Usage: copy source destination', 'copy');
      let dest = resolvePath(m, args[1]);
      const target = lookup(m, dest);
      if (target && typeof target.node === 'object') dest = [...target.names, src.names.at(-1)];
      const parent = lookup(m, dest.slice(0, -1));
      if (!parent) return fail('The system cannot find the path specified.', 'copy');
      parent.node[dest.at(-1)] = src.node;
      return ok('        1 file(s) copied.', 'copy');
    }
    case 'ren': case 'rename': {
      const src = args[0] && lookup(m, resolvePath(m, args[0]));
      if (!src || !args[1] || /[\\/:]/.test(args[1]) || src.names.length < 2) return fail('The syntax of the command is incorrect.\nUsage: ren oldname newname', 'ren');
      const parent = lookup(m, src.names.slice(0, -1)).node;
      if (Object.keys(parent).some(k => ci(k, args[1]))) return fail('A duplicate file name exists, or the file cannot be found.', 'ren');
      if (ci(src.names.at(-1), 'SoftwareDistribution')) {
        const busy = m.services.find(s => ci(s.name, 'wuauserv'));
        if (busy.status === 'Running') return fail('The process cannot access the file because it is being used by another process.', 'ren');
        if (!admin) return fail('Access is denied.', 'ren');
      }
      parent[args[1]] = src.node;
      delete parent[src.names.at(-1)];
      return ok('', 'ren');
    }
    case 'robocopy': return robocopy(m, args);
    default: return null;
  }
}

/* ---------- PowerShell ---------- */

// Returns the value following -Name (case-insensitive) or the first positional argument.
function param(args, name, positional = true) {
  const i = args.findIndex(a => ci(a, `-${name}`));
  if (i >= 0) return args[i + 1];
  if (!positional) return undefined;
  return args.find((a, k) => !a.startsWith('-') && !(k > 0 && args[k - 1].startsWith('-') && !SWITCHES.includes(args[k - 1].toLowerCase())));
}
const SWITCHES = ['-force', '-recurse', '-nopassword', '-online', '-restorehealth', '-scan', '-checkhealth', '-scanhealth'];
const hasSwitch = (args, name) => args.some(a => ci(a, `-${name}`));

const PS_ALIASES = { ls: 'get-childitem', dir: 'get-childitem', gci: 'get-childitem', cd: 'set-location', sl: 'set-location', pwd: 'get-location', gl: 'get-location', cls: 'clear-host', clear: 'clear-host', cat: 'get-content', type: 'get-content', gps: 'get-process', ps: 'get-process', kill: 'stop-process', gsv: 'get-service', md: 'mkdir', rm: 'remove-item', del: 'remove-item', rmdir: 'remove-item', help: 'get-help' };

const psDenied = cmd => fail(`${cmd} : Access is denied. Run PowerShell as administrator.`, cmd.toLowerCase());

const PS = {
  'get-help': (m, args) => (args[0]
    ? ok(`NAME\n    ${args[0]}\n\nSee the Reference tab for the syntax and examples of this command.`, 'get-help')
    : ok(`PowerShell cmdlets use Verb-Noun names. Available here:\n  ${Object.keys(PS).join('\n  ')}\nWindows tools such as ipconfig, ping, sfc and DISM also work.`, 'get-help')),
  'clear-host': () => ok('', 'cls', { clear: true }),
  'get-location': m => ok(`\nPath\n----\n${showPath(m.cwd)}`, 'cd'),
  'set-location': (m, args) => changeDir(m, param(args, 'Path')),
  'get-childitem': (m, args) => listDir(m, param(args, 'Path'), true),
  mkdir: (m, args) => makeDir(m, param(args, 'Path')),
  'new-item': (m, args) => (ci(param(args, 'ItemType', false) || '', 'Directory') ? makeDir(m, param(args, 'Path')) : fail('New-Item : In this simulator use  New-Item -ItemType Directory -Path name', 'md')),
  'remove-item': (m, args) => removePath(m, param(args, 'Path'), { recurse: hasSwitch(args, 'Recurse') }),
  'get-content': (m, args) => {
    const t = param(args, 'Path');
    const f = t && lookup(m, resolvePath(m, t));
    return f && typeof f.node === 'string' ? ok(f.node, 'type') : fail(`Get-Content : Cannot find path '${t ?? ''}'.`, 'type');
  },
  'get-process': (m, args) => {
    const name = param(args, 'Name');
    const list = m.processes.filter(p => !name || ci(p.name.replace(/\.exe$/i, ''), name));
    if (!list.length) return fail(`Get-Process : Cannot find a process with the name "${name}".`, 'get-process');
    return ok(`\n     Id   CPU%     Mem(MB)  ProcessName\n     --   ----     -------  -----------\n${list.map(p => `${LPAD(p.pid, 7)}${LPAD(p.cpu, 7)}${LPAD(p.mem, 12)}  ${p.name.replace(/\.exe$/i, '')}`).join('\n')}`, 'get-process');
  },
  'stop-process': (m, args, admin) => {
    const id = param(args, 'Id', false);
    const name = param(args, 'Name');
    if (!id && !name) return fail('Stop-Process : Provide -Id or -Name.', 'stop-process');
    const r = killProcess(m, p => (id ? p.pid === Number(id) : ci(p.name.replace(/\.exe$/i, ''), name)), admin, hasSwitch(args, 'Force'));
    return { ...r, out: r.ok ? '' : r.out, explain: 'stop-process' };
  },
  'get-service': (m, args) => {
    const name = param(args, 'Name');
    const list = m.services.filter(s => !name || ci(s.name, name));
    if (!list.length) return fail(`Get-Service : Cannot find any service with service name '${name}'.`, 'get-service');
    return ok(`\nStatus   Name            DisplayName\n------   ----            -----------\n${list.map(s => `${PAD(s.status, 9)}${PAD(s.name, 16)}${s.display}`).join('\n')}`, 'get-service');
  },
  'start-service': (m, args, admin) => serviceVerb(m, args, admin, 'Start-Service'),
  'stop-service': (m, args, admin) => serviceVerb(m, args, admin, 'Stop-Service'),
  'restart-service': (m, args, admin) => serviceVerb(m, args, admin, 'Restart-Service'),
  'get-netipconfiguration': m => ok(`\nInterfaceAlias       : ${m.net.adapter.name}\nIPv4Address          : ${m.net.adapter.ip}\nIPv4DefaultGateway   : ${m.net.adapter.gateway}\nDNSServer            : ${m.net.adapter.dns}`, 'get-netipconfiguration'),
  'get-netipaddress': m => ok(`\nIPAddress      : ${m.net.adapter.ip}\nInterfaceAlias : ${m.net.adapter.name}\nPrefixOrigin   : ${m.net.adapter.dhcp ? 'Dhcp' : 'Manual'}\n\nIPAddress      : 127.0.0.1\nInterfaceAlias : Loopback`, 'get-netipconfiguration'),
  'test-netconnection': (m, args) => {
    const host = param(args, 'ComputerName') || '8.8.8.8';
    const port = param(args, 'Port', false);
    const ip = resolveName(m, host);
    if (!ip) return fail(`WARNING: Name resolution of ${host} failed`, 'test-netconnection');
    const up = reachable(m, ip);
    const success = up && (!port || [80, 443, 445, 3389, 22, 53].includes(Number(port)));
    const report = `\nComputerName     : ${host}\nRemoteAddress    : ${ip}\n${port ? `RemotePort       : ${port}\nTcpTestSucceeded : ${success ? 'True' : 'False'}` : `PingSucceeded    : ${success ? 'True' : 'False'}`}`;
    return success ? ok(report, 'test-netconnection') : fail(report, 'test-netconnection');
  },
  'test-connection': (m, args) => {
    const r = ping(m, [param(args, 'ComputerName') || '']);
    return { ...r, explain: 'test-netconnection' };
  },
  'resolve-dnsname': (m, args) => {
    const name = param(args, 'Name');
    if (!name) return fail('Resolve-DnsName : Provide -Name.', 'resolve-dnsname');
    const ip = hasAddress(m.net.adapter) && m.net.dnsServers.includes(m.net.adapter.dns) && m.net.records[name.toLowerCase()];
    return ip ? ok(`\nName                     Type   TTL   IPAddress\n----                     ----   ---   ---------\n${PAD(name, 25)}A      300   ${ip}`, 'resolve-dnsname') : fail(`Resolve-DnsName : ${name} : DNS name does not exist or the server did not respond`, 'resolve-dnsname');
  },
  'clear-dnsclientcache': m => { m.net.dnsCache = {}; return ok('', 'clear-dnsclientcache'); },
  'get-dnsclientcache': m => ok(`\nEntry                    Data\n-----                    ----\n${Object.entries(m.net.dnsCache).map(([n, ip]) => `${PAD(n, 25)}${ip}`).join('\n')}`, 'clear-dnsclientcache'),
  'get-localuser': m => ok(`\nName       Enabled  Description\n----       -------  -----------\n${m.users.map(u => `${PAD(u.name, 11)}${PAD(u.enabled ? 'True' : 'False', 9)}${u.fullName}`).join('\n')}`, 'get-localuser'),
  'new-localuser': (m, args, admin) => {
    if (!admin) return psDenied('New-LocalUser');
    const name = param(args, 'Name');
    if (!name || !hasSwitch(args, 'NoPassword')) return fail('New-LocalUser : In this simulator use  New-LocalUser -Name username -NoPassword', 'new-localuser');
    if (findUser(m, name)) return fail(`New-LocalUser : User ${name} already exists.`, 'new-localuser');
    if (!/^[\w.-]{1,20}$/.test(name)) return fail('New-LocalUser : Invalid user name.', 'new-localuser');
    m.users.push({ name, fullName: param(args, 'FullName', false) || '', enabled: true, groups: [] });
    return ok(`\nName   Enabled\n----   -------\n${name}   True`, 'new-localuser');
  },
  'disable-localuser': (m, args, admin) => toggleUser(m, args, admin, false),
  'enable-localuser': (m, args, admin) => toggleUser(m, args, admin, true),
  'add-localgroupmember': (m, args, admin) => {
    if (!admin) return psDenied('Add-LocalGroupMember');
    const group = findGroup(m, param(args, 'Group'));
    const user = findUser(m, param(args, 'Member', false));
    if (!group || !user) return fail('Add-LocalGroupMember : Usage  Add-LocalGroupMember -Group "Users" -Member name', 'add-localgroupmember');
    if (!user.groups.includes(group)) user.groups.push(group);
    return ok('', 'add-localgroupmember');
  },
  'get-localgroupmember': (m, args) => {
    const group = findGroup(m, param(args, 'Group'));
    if (!group) return fail('Get-LocalGroupMember : Group not found.', 'add-localgroupmember');
    return ok(`\nObjectClass  Name\n-----------  ----\n${m.users.filter(u => u.groups.includes(group)).map(u => `User         ${m.hostname}\\${u.name}`).join('\n')}`, 'add-localgroupmember');
  },
  'get-computerinfo': m => ok(`\nWindowsProductName : ${m.os.name}\nOsVersion          : 10.0.${m.os.build}\nCsName             : ${m.hostname}\nCsWorkgroup        : ${m.workgroup}\nCsTotalPhysicalMemory : 16 GB`, 'systeminfo'),
  'get-volume': m => ok(`\nDriveLetter FileSystemLabel FileSystem HealthStatus      Size\n----------- --------------- ---------- ------------      ----\n${volumes(m).map(v => `${PAD(v.letter, 12)}${PAD(v.label || '', 16)}${PAD(v.fs || 'RAW', 11)}${PAD(m.health.diskDirty && v.letter === 'C' ? 'Warning' : 'Healthy', 18)}${gb(v.size)}`).join('\n')}`, 'get-volume'),
  'get-disk': m => ok(`\nNumber  OperationalStatus  Size     PartitionStyle\n------  -----------------  ----     --------------\n${m.disks.map(d => `${PAD(d.id, 8)}${PAD(d.online ? 'Online' : 'Offline', 19)}${PAD(gb(d.size), 9)}${d.style || 'RAW'}`).join('\n')}`, 'get-disk'),
  'repair-volume': (m, args, admin) => {
    if (!admin) return psDenied('Repair-Volume');
    const letter = (param(args, 'DriveLetter') || '').toUpperCase();
    if (!volumes(m).some(v => v.letter === letter)) return fail('Repair-Volume : Provide -DriveLetter.', 'repair-volume');
    return ok(m.health.diskDirty && letter === 'C' ? 'ScanNeeded\n(Schedule a fix with chkdsk C: /f and restart.)' : 'NoErrorsFound', 'repair-volume');
  },
  'repair-windowsimage': (m, args, admin) => {
    if (!admin) return psDenied('Repair-WindowsImage');
    if (!hasSwitch(args, 'Online')) return fail('Repair-WindowsImage : Use -Online with -CheckHealth, -ScanHealth or -RestoreHealth.', 'repair-windowsimage');
    if (hasSwitch(args, 'RestoreHealth')) m.health.componentStoreCorrupt = false;
    return ok(`\nImageHealthState : ${m.health.componentStoreCorrupt ? 'Repairable' : 'Healthy'}`, 'repair-windowsimage');
  }
};

function serviceVerb(m, args, admin, cmd) {
  if (!admin) return psDenied(cmd);
  const key = cmd.toLowerCase();
  const s = findService(m, param(args, 'Name'));
  if (!s) return fail(`${cmd} : Cannot find any service with that name.`, key);
  if (cmd !== 'Stop-Service' && s.start === 'Disabled') return fail(`${cmd} : Service '${s.display}' cannot be started because it is disabled.`, key);
  s.status = cmd === 'Stop-Service' ? 'Stopped' : 'Running';
  return ok('', key);
}

function toggleUser(m, args, admin, enabled) {
  const cmd = enabled ? 'Enable-LocalUser' : 'Disable-LocalUser';
  if (!admin) return psDenied(cmd);
  const user = findUser(m, param(args, 'Name'));
  if (!user) return fail(`${cmd} : User not found.`, cmd.toLowerCase());
  user.enabled = enabled;
  return ok('', cmd.toLowerCase());
}

/* ---------- entry point ---------- */

function answerPending(m, answer) {
  const p = m.pending;
  const yes = /^y(es)?$/i.test(answer);
  if (!yes && !/^n(o)?$/i.test(answer)) return fail('Please type Y or N.', p.type);
  m.pending = null;
  if (p.type === 'chkdsk') {
    if (yes) m.health.chkdskScheduled = true;
    return ok(yes ? 'This volume will be checked the next time the system restarts.' : '', 'chkdsk');
  }
  if (p.type === 'bcd') {
    if (yes) m.bcd.bcdOk = true;
    return ok(yes ? 'The operation completed successfully.' : 'No changes made.', 'bootrec');
  }
  if (p.type === 'format') {
    if (!yes) return ok('Format cancelled.', 'format');
    for (const d of m.disks) for (const part of d.parts) if (part.letter === p.letter) { if (part.used > 0) m.flags.dataLost = true; part.fs = p.fs; part.used = 0; }
    return ok('Format complete.', 'format');
  }
  return ok('', p.type);
}

/**
 * Runs one command line against the virtual machine.
 * Returns { out, ok, explain, clear? } and appends the command to machine.history.
 */
export function execute(m, line, { shell = 'cmd', admin = false } = {}) {
  const raw = String(line).trim().slice(0, 300);
  if (!raw) return { out: '', ok: true };
  const tokens = tokenize(raw);
  let name = (tokens[0] || '').toLowerCase().replace(/\.exe$/, '');
  let args = tokens.slice(1);
  let result;

  if (m.pending) result = answerPending(m, raw);
  else if (m.mode === 'diskpart') result = diskpart(m, tokens);
  else if (/[|&<>]/.test(raw)) result = fail('Pipes, redirection and command chaining are not supported in this simulator. Run one command at a time.');
  else if (args[0] === '/?' && shell === 'cmd') result = ok('Built-in /? help is not simulated. The command reference lists syntax and examples.', name);
  else {
    if (/^ipconfig\//.test(name)) { args = [name.slice(8), ...args]; name = 'ipconfig'; }
    if (shell === 'ps') {
      const key = PS_ALIASES[name] || name;
      result = PS[key] ? PS[key](m, args, admin) : (native(m, name, args, admin) || fail(`${tokens[0]} : The term '${tokens[0]}' is not recognized as the name of a cmdlet, function, script file, or operable program.`));
    } else {
      result = runCmd(m, name, args, admin, raw) || native(m, name, args, admin)
        || fail(`'${tokens[0]}' is not recognized as an internal or external command,\noperable program or batch file.${PS[name] ? '\n(Tip: that is a PowerShell cmdlet. Switch the shell to PowerShell.)' : ''}`);
    }
  }
  m.history.push({ cmd: raw.replace(/\s+/g, ' ').toLowerCase(), shell, admin, ok: result.ok });
  return result;
}

export const PS_COMMANDS = Object.keys(PS);
