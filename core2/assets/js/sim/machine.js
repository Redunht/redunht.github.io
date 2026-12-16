// The virtual Windows PC behind the simulators. Everything here is plain in-memory data:
// nothing reads or changes the visitor's computer, files or settings.

const clone = v => JSON.parse(JSON.stringify(v));
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// Objects merge key by key; arrays and plain values replace the default.
export function merge(base, over) {
  for (const [key, value] of Object.entries(over || {})) {
    if (isObject(value) && isObject(base[key])) merge(base[key], value);
    else base[key] = clone(value);
  }
  return base;
}

const DEFAULTS = {
  hostname: 'DESK-014',
  user: 'Admin',
  workgroup: 'WORKGROUP',
  os: { name: 'Windows 11 Pro', version: '24H2', build: '26100.2314' },
  cwd: ['C:', 'Users', 'Admin'],
  // Directories are objects, files are strings.
  fs: {
    'C:': {
      Users: {
        Admin: {
          Desktop: {},
          Documents: { 'notes.txt': 'Ticket 4821: user reports slow sign-in.', 'inventory.csv': 'tag,model\nIT-0042,Latitude' },
          Downloads: { 'setup.exe': '(binary)' }
        }
      },
      Reports: { '2026': { 'q1.txt': 'Quarter 1 summary', 'q2.txt': 'Quarter 2 summary' }, Archive: {} },
      Windows: { System32: {}, Temp: { 'install.log': 'log' }, SoftwareDistribution: { Download: { 'update.cab': '(partial)' } } }
    }
  },
  net: {
    adapter: { name: 'Ethernet', dhcp: true, ip: '192.168.1.44', mask: '255.255.255.0', gateway: '192.168.1.1', dns: '192.168.1.10', mac: '3C-52-82-1A-7F-09' },
    lease: { ip: '192.168.1.44', mask: '255.255.255.0', gateway: '192.168.1.1', dns: '192.168.1.10' },
    dhcpAvailable: true,
    dnsServers: ['192.168.1.10', '8.8.8.8'],
    records: {
      'intranet.corp.local': '192.168.1.75',
      'fs01': '192.168.1.20',
      'fs01.corp.local': '192.168.1.20',
      'www.example.com': '93.184.216.34'
    },
    reachable: ['192.168.1.1', '192.168.1.10', '192.168.1.20', '192.168.1.75', '8.8.8.8', '93.184.216.34'],
    dnsCache: {},
    shares: ['\\\\fs01\\team', '\\\\fs01\\projects', '\\\\fs01\\public'],
    drives: {},
    connections: [
      { proto: 'TCP', local: '0.0.0.0:135', foreign: '0.0.0.0:0', state: 'LISTENING', pid: 1044 },
      { proto: 'TCP', local: '0.0.0.0:445', foreign: '0.0.0.0:0', state: 'LISTENING', pid: 4 },
      { proto: 'TCP', local: '192.168.1.44:51514', foreign: '93.184.216.34:443', state: 'ESTABLISHED', pid: 6120 },
      { proto: 'TCP', local: '192.168.1.44:51602', foreign: '192.168.1.20:445', state: 'ESTABLISHED', pid: 4 },
      { proto: 'UDP', local: '0.0.0.0:5353', foreign: '*:*', state: '', pid: 6120 }
    ]
  },
  processes: [
    { pid: 4, name: 'System', cpu: 1, mem: 140, user: 'SYSTEM', protected: true },
    { pid: 1044, name: 'svchost.exe', cpu: 1, mem: 62, user: 'SYSTEM', protected: true },
    { pid: 2210, name: 'explorer.exe', cpu: 2, mem: 180, user: 'Admin' },
    { pid: 3388, name: 'MsMpEng.exe', cpu: 3, mem: 210, user: 'SYSTEM', protected: true },
    { pid: 6120, name: 'msedge.exe', cpu: 6, mem: 540, user: 'Admin' },
    { pid: 7004, name: 'OUTLOOK.EXE', cpu: 2, mem: 320, user: 'Admin' },
    { pid: 8120, name: 'notepad.exe', cpu: 0, mem: 18, user: 'Admin' }
  ],
  services: [
    { name: 'Spooler', display: 'Print Spooler', status: 'Running', start: 'Automatic' },
    { name: 'wuauserv', display: 'Windows Update', status: 'Running', start: 'Manual' },
    { name: 'BITS', display: 'Background Intelligent Transfer Service', status: 'Running', start: 'Manual' },
    { name: 'Dnscache', display: 'DNS Client', status: 'Running', start: 'Automatic' },
    { name: 'W32Time', display: 'Windows Time', status: 'Running', start: 'Manual' },
    { name: 'WinDefend', display: 'Microsoft Defender Antivirus Service', status: 'Running', start: 'Automatic' },
    { name: 'RemoteRegistry', display: 'Remote Registry', status: 'Stopped', start: 'Disabled' }
  ],
  users: [
    { name: 'Admin', fullName: 'Local Admin', enabled: true, groups: ['Administrators', 'Users'] },
    { name: 'Guest', fullName: '', enabled: false, groups: ['Guests'] },
    { name: 'mchen', fullName: 'Mei Chen', enabled: true, groups: ['Users'] }
  ],
  groups: ['Administrators', 'Users', 'Guests', 'Remote Desktop Users', 'Backup Operators'],
  health: { componentStoreCorrupt: false, systemFilesCorrupt: false, diskDirty: false, chkdskScheduled: false },
  bcd: { mbrOk: true, bootOk: true, bcdOk: true },
  clock: { synced: true },
  disks: [
    {
      id: 0, size: 476, style: 'GPT', initialized: true, online: true,
      parts: [
        { kind: 'EFI', size: 0.1, fs: 'FAT32', label: 'System', protected: true },
        { kind: 'Basic', letter: 'C', size: 475, used: 182, fs: 'NTFS', label: 'Windows', protected: true },
        { kind: 'Recovery', size: 0.9, fs: 'NTFS', label: 'Recovery', protected: true }
      ]
    }
  ],
  history: [],
  flags: {},
  mode: null,
  pending: null
};

export function createMachine(overrides) {
  return merge(clone(DEFAULTS), overrides);
}
