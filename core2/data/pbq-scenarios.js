// PBQ practice scenarios. Content only: edit text, starting state (setup) and checks here.
// Check syntax is documented in assets/js/sim/rules.js.
// These are original practice tasks, not CompTIA exam questions.

const service = (s, name) => s.services.find(x => x.name === name);
const FINANCE = 'folders[name=Finance]';

export const scenarios = [
  /* ===================== Domain 1: Operating Systems ===================== */
  {
    id: 'new-disk', title: 'Bring a new data drive online', domain: 1, obj: '1.4', difficulty: 'Beginner', type: 'desktop',
    scenario: 'A second 1 TB drive was installed in a designer’s PC. It does not appear in File Explorer.',
    instructions: ['Initialize Disk 1 with the partition style used by modern UEFI systems.', 'Create one NTFS volume using all of the space.', 'Give it drive letter E: and the label Projects.'],
    hint: 'Open Disk Management (diskmgmt.msc). Select the Disk 1 label first, then the unallocated space.',
    explanation: ['A new disk must be initialized before it can hold volumes. GPT is the right choice on UEFI systems and is required above 2 TB.', 'Creating a simple volume, formatting it NTFS and assigning a letter makes it visible in File Explorer.'],
    setup: s => { s.disks.push({ id: 1, size: 931, style: '', initialized: false, online: true, parts: [] }); },
    checks: [
      { label: 'Disk 1 is initialized as GPT', path: 'disks[id=1].style', eq: 'GPT' },
      { label: 'An NTFS volume exists on Disk 1', path: 'disks[id=1].parts', some: { fs: 'NTFS' } },
      { label: 'The volume uses drive letter E:', path: 'disks[id=1].parts', some: { letter: 'E' } },
      { label: 'The volume is labelled Projects', path: 'disks[id=1].parts', some: { label: 'Projects' } },
      { label: 'The volume uses the whole disk', path: 'disks[id=1].parts[fs=NTFS].size', gte: 930 }
    ],
    penalties: [{ label: 'Data on an existing volume was destroyed', path: 'flags.dataLost', eq: true, points: 50, critical: true }]
  },
  {
    id: 'extend-c', title: 'Use the space on a larger replacement SSD', domain: 1, obj: '1.4', difficulty: 'Intermediate', type: 'desktop',
    scenario: 'A user’s Windows install was cloned to a larger SSD. C: is nearly full although most of the new drive is empty. A second disk holds the user’s data.',
    instructions: ['Give C: all of the unused space on the system disk.', 'Do not lose any data on either disk.'],
    hint: 'A volume can be extended into unallocated space that sits directly after it.',
    explanation: ['Cloning keeps the original partition size. Extend Volume in Disk Management grows C: into the unallocated space without reformatting.', 'If a recovery partition sat between C: and the free space, Disk Management could not extend it.'],
    setup: s => {
      s.disks = [
        { id: 0, size: 953, style: 'GPT', initialized: true, online: true, parts: [
          { kind: 'EFI', size: 0.1, fs: 'FAT32', label: 'System', protected: true },
          { kind: 'Basic', letter: 'C', size: 237, used: 226, fs: 'NTFS', label: 'Windows', protected: true }] },
        { id: 1, size: 465, style: 'GPT', initialized: true, online: true, parts: [
          { kind: 'Basic', letter: 'D', size: 465, used: 120, fs: 'NTFS', label: 'Data' }] }
      ];
    },
    checks: [{ label: 'C: has been extended across the unallocated space', path: 'disks[id=0].parts[letter=C].size', gte: 950 }],
    penalties: [{ label: 'The data disk was erased', path: 'flags.dataLost', eq: true, points: 50, critical: true }]
  },
  {
    id: 'accounts', title: 'Onboard one employee, offboard another', domain: 1, obj: '1.4', difficulty: 'Beginner', type: 'desktop',
    scenario: 'Jordan Rivera starts today and needs to sign in to this PC, including over Remote Desktop. Bo Smith left the company yesterday; their files may still be needed.',
    instructions: ['Create the account jrivera (Jordan Rivera) as a standard user.', 'Require a password change at next sign-in.', 'Allow jrivera to use Remote Desktop.', 'Stop bsmith from signing in without destroying the account.'],
    hint: 'Use Local Users and Groups (lusrmgr.msc). Remote Desktop access comes from a group.',
    explanation: ['New users should be standard users (least privilege) with a password they must change.', 'Membership of Remote Desktop Users permits RDP sign-in without administrator rights.', 'Disabling keeps the profile and file ownership intact while blocking access. Deletion comes later, per policy.'],
    setup: s => { s.users.push({ name: 'bsmith', fullName: 'Bo Smith', enabled: true, groups: ['Users', 'Administrators'] }); },
    open: 'lusrmgr',
    checks: [
      { label: 'jrivera exists and is enabled', path: 'users[name=jrivera].enabled', eq: true },
      { label: 'jrivera must change password at next sign-in', path: 'users[name=jrivera].mustChange', eq: true },
      { label: 'jrivera is in Remote Desktop Users', path: 'users[name=jrivera].groups', includes: 'Remote Desktop Users' },
      { label: 'bsmith is disabled', path: 'users[name=bsmith].enabled', eq: false }
    ],
    penalties: [
      { label: 'bsmith was deleted, losing the account and its permissions', path: 'users[name=bsmith]', exists: false, points: 50, critical: true },
      { label: 'jrivera was given administrator rights', path: 'users[name=jrivera].groups', includes: 'Administrators', points: 25 }
    ]
  },
  {
    id: 'slow-startup', title: 'Fix a slow start-up', domain: 3, obj: '3.1', difficulty: 'Beginner', type: 'desktop',
    scenario: 'A user says the PC takes several minutes to become usable after signing in. They do not play games at work and never installed a “booster” on purpose.',
    instructions: ['Stop unnecessary programs from launching at sign-in.', 'Remove the unwanted optimizer application.', 'Keep security software and the company VPN.'],
    hint: 'Task Manager has a Startup apps tab. Uninstalling is done in Settings, Apps.',
    explanation: ['Startup apps compete for CPU and disk at sign-in. Disabling non-essential ones is safe and reversible.', '“Optimizer” tools from unknown publishers are usually unwanted software and should be removed.'],
    setup: s => {
      s.startup.push(
        { name: 'SpeedBoost Optimizer', publisher: 'Unknown', impact: 'High', enabled: true },
        { name: 'GameLauncher', publisher: 'Fun Games Ltd', impact: 'High', enabled: true },
        { name: 'Music Player Helper', publisher: 'Tunes Inc', impact: 'Medium', enabled: true },
        { name: 'VPN Client', publisher: 'Company approved', impact: 'Low', enabled: true });
      s.apps.push({ name: 'SpeedBoost Optimizer', publisher: 'Unknown', size: '88 MB' });
    },
    checks: [
      { label: 'GameLauncher no longer starts at sign-in', path: 'startup[name=GameLauncher].enabled', eq: false },
      { label: 'Music Player Helper no longer starts at sign-in', path: 'startup[name=Music Player Helper].enabled', eq: false },
      { label: 'SpeedBoost Optimizer no longer starts at sign-in', path: 'startup[name=SpeedBoost Optimizer].enabled', eq: false },
      { label: 'SpeedBoost Optimizer is uninstalled', path: 'apps', none: { name: 'SpeedBoost Optimizer' } }
    ],
    penalties: [{ label: 'A security or VPN startup item was disabled', any: [{ path: 'startup[name=VPN Client].enabled', eq: false }, { path: 'startup[name=Windows Security notification icon].enabled', eq: false }], points: 25 }]
  },
  {
    id: 'cli-network', title: 'One user cannot reach the intranet', domain: 1, obj: '1.5', difficulty: 'Intermediate', type: 'terminal',
    scenario: 'Only this PC fails to open intranet.corp.local. The server moved to a new address this morning. The user also needs the team share as drive T:.',
    instructions: ['Display the full network configuration.', 'Clear whatever is holding the old address.', 'Prove the intranet now responds.', 'Map T: to \\\\fs01\\team.'],
    hint: 'Think about where a PC remembers name lookups. Then ping the name again. Drive mapping uses net use.',
    explanation: ['The resolver cache still held the old address, so only this PC failed.', 'ipconfig /flushdns removes it, and a successful ping by name verifies the fix.', 'net use T: \\\\fs01\\team maps the share.'],
    setup: s => { s.net.dnsCache['intranet.corp.local'] = '192.168.1.60'; },
    checks: [
      { label: 'Displayed the full network configuration', ran: '^(ipconfig ?/all|get-netipconfiguration)' },
      { label: 'Cleared the DNS resolver cache', ran: '^(ipconfig ?/flushdns|clear-dnsclientcache)' },
      { label: 'Verified the intranet responds after the fix', order: ['^(ipconfig ?/flushdns|clear-dnsclientcache)', '^(ping|test-netconnection|test-connection)\\b.*intranet'] },
      { label: 'T: is mapped to \\\\fs01\\team', path: 'net.drives.T:', eq: '\\\\fs01\\team' }
    ]
  },
  {
    id: 'repair-files', title: 'Repair corrupted system files', domain: 1, obj: '1.5', difficulty: 'Intermediate', type: 'terminal',
    scenario: 'Windows features crash at random. A colleague ran a file check last week and it reported corrupt files that it could not repair.',
    instructions: ['Use an elevated console.', 'Repair the Windows component store first.', 'Then scan and repair protected system files.', 'Restart the PC to finish.'],
    hint: 'sfc repairs files from the component store. If the store itself is damaged, DISM has to fix it first.',
    explanation: ['DISM /Online /Cleanup-Image /RestoreHealth repairs the component store.', 'sfc /scannow can then replace the damaged system files. A restart completes pending changes.'],
    setup: s => { s.health.componentStoreCorrupt = true; s.health.systemFilesCorrupt = true; },
    checks: [
      { label: 'Component store repaired', path: 'health.componentStoreCorrupt', eq: false },
      { label: 'Protected system files repaired', path: 'health.systemFilesCorrupt', eq: false },
      { label: 'Ran DISM before the successful file repair', order: ['^(dism\\b.*restorehealth|repair-windowsimage\\b.*restorehealth)', '^sfc /scannow'] },
      { label: 'Restarted after the repair', order: ['^sfc /scannow', '^shutdown\\b.*/r'] }
    ]
  },
  {
    id: 'static-ip', title: 'Give a workstation a static address', domain: 1, obj: '1.7', difficulty: 'Intermediate', type: 'desktop',
    scenario: 'This office PC will host a label-printing service and needs a fixed address. It was recently at another site and kept that site’s proxy setting.',
    instructions: ['Set IP 192.168.1.50, mask 255.255.255.0, gateway 192.168.1.1, DNS 192.168.1.10.', 'This is a trusted office network: set the matching network profile.', 'Remove the leftover proxy.'],
    hint: 'All three changes are in Settings, Network.',
    explanation: ['A server-like device needs a predictable address, ideally outside the DHCP scope or reserved.', 'The Private profile allows discovery on trusted networks.', 'A stale proxy sends web traffic to a server that is not there.'],
    setup: s => { s.net.profile = 'Public'; s.net.proxy = { enabled: true, address: 'proxy.oldsite.local:8080' }; },
    open: 'settings',
    checks: [
      { label: 'Static IP address 192.168.1.50', all: [{ path: 'net.adapter.dhcp', eq: false }, { path: 'net.adapter.ip', eq: '192.168.1.50' }] },
      { label: 'Correct subnet mask and gateway', all: [{ path: 'net.adapter.dhcp', eq: false }, { path: 'net.adapter.mask', eq: '255.255.255.0' }, { path: 'net.adapter.gateway', eq: '192.168.1.1' }] },
      { label: 'Correct DNS server', all: [{ path: 'net.adapter.dhcp', eq: false }, { path: 'net.adapter.dns', eq: '192.168.1.10' }] },
      { label: 'Network profile is Private', path: 'net.profile', eq: 'Private' },
      { label: 'Proxy is turned off', path: 'net.proxy.enabled', eq: false }
    ]
  },
  {
    id: 'permissions', title: 'Secure the Finance share', domain: 2, obj: '2.2', difficulty: 'Advanced', type: 'desktop',
    scenario: 'D:\\Shares\\Finance must be shared. Finance staff edit the files. Auditors may only read them. No one else should get in, although administrators keep full control.',
    instructions: ['Share the folder.', 'Stop inheriting NTFS permissions and remove broad groups.', 'Grant NTFS: Finance Modify, Auditors Read, Administrators Full control.', 'Grant share permissions: Finance Change, Auditors Read. Do not leave Everyone on the share.', 'Use Effective access to check your work.'],
    hint: 'Open File Explorer, pick Finance, then use the Security and Sharing tabs.',
    explanation: ['Over the network the more restrictive of share and NTFS permissions applies, so both must allow the access needed.', 'Inherited entries for Users and Everyone would otherwise give the whole office access.', 'Least privilege: Modify lets staff edit without changing permissions; auditors get Read only.'],
    setup: s => {
      s.folders.push({ name: 'Finance', path: 'D:\\Shares\\Finance', files: [{ name: 'budget.xlsx' }, { name: 'payroll.xlsx' }], inherit: true, ntfs: { Administrators: 'full', Users: 'modify', Everyone: 'read' }, shared: false, shareName: 'Finance', sharePerms: { Everyone: 'full' } });
      s.members = { 'Dana (Finance)': ['Finance', 'Users'], 'Alex (Auditor)': ['Auditors', 'Users'], 'Sam (HR)': ['HR', 'Users'] };
    },
    open: 'explorer',
    checks: [
      { label: 'Folder is shared', path: `${FINANCE}.shared`, eq: true },
      { label: 'Inheritance is disabled', path: `${FINANCE}.inherit`, eq: false },
      { label: 'NTFS: Finance has Modify', path: `${FINANCE}.ntfs.Finance`, eq: 'modify' },
      { label: 'NTFS: Auditors have Read', path: `${FINANCE}.ntfs.Auditors`, eq: 'read' },
      { label: 'NTFS: Users and Everyone removed', all: [{ path: `${FINANCE}.ntfs.Users`, exists: false }, { path: `${FINANCE}.ntfs.Everyone`, exists: false }] },
      { label: 'Share: Finance has Change', path: `${FINANCE}.sharePerms.Finance`, eq: 'change' },
      { label: 'Share: Auditors have Read', path: `${FINANCE}.sharePerms.Auditors`, eq: 'read' },
      { label: 'Share: Everyone removed', path: `${FINANCE}.sharePerms.Everyone`, exists: false }
    ],
    penalties: [
      { label: 'Administrators lost full control', path: `${FINANCE}.ntfs.Administrators`, ne: 'full', points: 15 },
      { label: 'HR was granted access', any: [{ path: `${FINANCE}.ntfs.HR`, exists: true }, { path: `${FINANCE}.sharePerms.HR`, exists: true }], points: 20 }
    ]
  },
  {
    id: 'power', title: 'Set up a docked laptop', domain: 1, obj: '1.6', difficulty: 'Beginner', type: 'desktop',
    scenario: 'A laptop sits on a dock with external monitors and travels once a week. The user loses work when it dies in their bag.',
    instructions: ['When plugged in: closing the lid does nothing and the PC never sleeps.', 'On battery: closing the lid hibernates (make sure hibernate is available).', 'Show file name extensions in File Explorer.'],
    hint: 'Power options are in Settings, Power. Extensions are a File Explorer view option.',
    explanation: ['Docked laptops should keep running with the lid closed.', 'Hibernate writes memory to disk and uses no power, so nothing is lost in transit.', 'Showing extensions helps users spot files such as report.pdf.exe.'],
    checks: [
      { label: 'Plugged in: closing the lid does nothing', path: 'power.lidAC', eq: 'Do nothing' },
      { label: 'Plugged in: never sleeps', path: 'power.sleepAC', eq: 'Never' },
      { label: 'Hibernate is enabled', path: 'power.hibernate', eq: true },
      { label: 'On battery: closing the lid hibernates', path: 'power.lidDC', eq: 'Hibernate' },
      { label: 'File name extensions are shown', path: 'explorer.showExtensions', eq: true }
    ],
    penalties: [{ label: 'Sleep was disabled on battery', path: 'power.sleepDC', eq: 'Never', points: 15 }]
  },
  {
    id: 'file-systems', title: 'Choose the right file system', domain: 1, obj: '1.1', difficulty: 'Beginner', type: 'match',
    scenario: 'You are preparing storage for several different jobs.',
    instructions: ['Match each need to the best file system.'],
    hint: 'Think about which operating systems must read it, the file sizes and whether permissions are needed.',
    explanation: ['NTFS for Windows security features; exFAT for large portable files; FAT32 for maximum compatibility with small files; ext4 is the common Linux default; XFS suits large parallel workloads; APFS is Apple’s modern file system.'],
    targets: ['NTFS', 'exFAT', 'FAT32', 'ext4', 'XFS', 'APFS'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'Windows system drive needing permissions and encryption', target: 'NTFS' },
      { text: 'Large video files shared between a Mac and a PC on a USB drive', target: 'exFAT' },
      { text: 'Small USB stick for an old device that only reads the most widely supported format', target: 'FAT32' },
      { text: 'Root volume of a typical Ubuntu desktop', target: 'ext4' },
      { text: 'Linux storage server with very large files and parallel writes', target: 'XFS' },
      { text: 'Internal SSD of a new MacBook', target: 'APFS' }
    ]
  },
  {
    id: 'linux-commands', title: 'Pick the Linux command', domain: 1, obj: '1.9', difficulty: 'Intermediate', type: 'match',
    scenario: 'You are supporting a developer’s Linux workstation over SSH.',
    instructions: ['Match each task to the command you would start with.'],
    hint: 'chmod changes permissions; chown changes owners.',
    explanation: ['chmod and chown control access; grep searches text; df reports free space; ps lists processes; apt manages packages on Debian-based systems; man shows manual pages.'],
    targets: ['chmod', 'chown', 'grep', 'df -h', 'ps aux', 'sudo apt install', 'man'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'Make a script executable', target: 'chmod' },
      { text: 'Give a folder to a different user', target: 'chown' },
      { text: 'Find lines containing “failed” in a log', target: 'grep' },
      { text: 'Check whether a file system is full', target: 'df -h' },
      { text: 'List every running process', target: 'ps aux' },
      { text: 'Add a new software package with elevated rights', target: 'sudo apt install' },
      { text: 'Read the documentation for a command', target: 'man' }
    ]
  },
  {
    id: 'admin-tools', title: 'Open the right Windows tool', domain: 1, obj: '1.4', difficulty: 'Beginner', type: 'match',
    scenario: 'Six tickets are waiting. Each needs a different management tool.',
    instructions: ['Match each task to its tool.'],
    hint: 'The .msc file names usually describe the console.',
    explanation: ['These run names open tools directly from the Run box, which is faster than browsing menus.'],
    targets: ['devmgmt.msc', 'diskmgmt.msc', 'eventvwr.msc', 'taskschd.msc', 'msinfo32', 'resmon', 'certmgr.msc'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'Roll back a driver', target: 'devmgmt.msc' },
      { text: 'Extend a volume', target: 'diskmgmt.msc' },
      { text: 'Find out why a service failed overnight', target: 'eventvwr.msc' },
      { text: 'Run a script every morning', target: 'taskschd.msc' },
      { text: 'Read the BIOS version and hardware summary', target: 'msinfo32' },
      { text: 'See which process is hammering the disk', target: 'resmon' },
      { text: 'Inspect a user’s installed certificates', target: 'certmgr.msc' }
    ]
  },

  /* ===================== Domain 2: Security ===================== */
  {
    id: 'phishing', title: 'Triage a suspicious inbox', domain: 2, obj: '2.5', difficulty: 'Beginner', type: 'desktop',
    scenario: 'A user forwards their inbox and asks which messages are safe. The company domain is corp.local.',
    instructions: ['Read each message.', 'Report phishing messages; keep legitimate ones.', 'Do not open links or attachments you have not verified.'],
    hint: 'Check the sender’s address, not the display name, and inspect where links really go.',
    explanation: ['Look-alike domains, urgency, requests for secrecy or gift cards and double file extensions are classic warning signs.', 'Reporting (not only deleting) lets the security team protect other users.'],
    setup: s => {
      s.mail.messages = [
        { id: 'm1', from: 'IT Helpdesk', address: 'helpdesk@c0rp-support.example', subject: 'Password expires TODAY', body: 'Your mailbox password expires in 1 hour. Sign in now or lose all mail.', link: { text: 'https://mail.corp.local/renew', url: 'http://login.c0rp-support.example/renew' } },
        { id: 'm2', from: 'Mei Chen', address: 'mchen@corp.local', subject: 'Lunch for Friday', body: 'Ordering for the team meeting on Friday. Reply with your choice by Wednesday.' },
        { id: 'm3', from: 'Accounts Department', address: 'billing@pay-portal.example', subject: 'Overdue invoice 88231', body: 'Final notice. Open the attached invoice to avoid legal action.', attachment: 'invoice_88231.pdf.exe' },
        { id: 'm4', from: 'Chief Executive', address: 'ceo.office@freemail.example', subject: 'Quick favour, confidential', body: 'I am in a meeting. Buy five gift cards and send me the codes. Do not mention this to anyone.' },
        { id: 'm5', from: 'HR Team', address: 'hr@corp.local', subject: 'Holiday schedule', body: 'The holiday schedule is on the intranet calendar.', link: { text: 'Company calendar', url: 'https://intranet.corp.local/calendar' } }
      ];
    },
    apps: ['mail', 'browser', 'defender'], open: 'mail',
    checks: [
      { label: 'Reported the fake helpdesk message', path: 'mail.messages[id=m1].verdict', eq: 'phish' },
      { label: 'Reported the malicious invoice', path: 'mail.messages[id=m3].verdict', eq: 'phish' },
      { label: 'Reported the gift card request', path: 'mail.messages[id=m4].verdict', eq: 'phish' },
      { label: 'Kept the colleague’s message', path: 'mail.messages[id=m2].verdict', eq: 'safe' },
      { label: 'Kept the HR message', path: 'mail.messages[id=m5].verdict', eq: 'safe' }
    ],
    penalties: [
      { label: 'Followed the phishing link', path: 'mail.messages[id=m1].clicked', eq: true, points: 40, critical: true },
      { label: 'Opened the malicious attachment', path: 'mail.messages[id=m3].opened', eq: true, points: 40, critical: true }
    ]
  },
  {
    id: 'firewall', title: 'Tighten the host firewall', domain: 2, obj: '2.2', difficulty: 'Intermediate', type: 'desktop',
    scenario: 'This PC will run an inventory application that listens on TCP 8443. An audit found a firewall profile switched off and an old Telnet rule.',
    instructions: ['Turn the firewall on for every profile.', 'Allow inbound TCP 8443 on Domain and Private networks only.', 'Remove inbound access for Telnet (TCP 23).'],
    hint: 'Open Defender Firewall. New rules have all three profiles ticked until you change them.',
    explanation: ['Keep the firewall on everywhere and open only the ports required, only on the networks that need them.', 'Telnet sends credentials in clear text and should not be reachable.'],
    setup: s => {
      s.firewall.public = false;
      s.firewall.rules.push({ name: 'Legacy Telnet', direction: 'Inbound', action: 'Allow', protocol: 'TCP', port: '23', domain: true, private: true, public: true, enabled: true });
    },
    open: 'firewall',
    checks: [
      { label: 'All firewall profiles are on', all: [{ path: 'firewall.domain', eq: true }, { path: 'firewall.private', eq: true }, { path: 'firewall.public', eq: true }] },
      { label: 'Inbound TCP 8443 allowed on Domain and Private only', path: 'firewall.rules', some: { direction: 'Inbound', action: 'Allow', protocol: 'TCP', port: '8443', domain: true, private: true, public: false, enabled: true } },
      { label: 'Telnet is no longer allowed in', path: 'firewall.rules', none: { port: '23', action: 'Allow', enabled: true } }
    ],
    penalties: [{ label: 'Port 8443 is open on public networks', path: 'firewall.rules', some: { port: '8443', action: 'Allow', public: true, enabled: true }, points: 25 }]
  },
  {
    id: 'defender', title: 'Clean up with Windows Security', domain: 2, obj: '2.6', difficulty: 'Intermediate', type: 'desktop',
    scenario: 'After installing a “free converter”, a user sees odd pop-ups. Someone had switched real-time protection off.',
    instructions: ['Restore real-time protection.', 'Update security intelligence before scanning.', 'Scan thoroughly and deal with everything found.'],
    hint: 'A quick scan does not look everywhere.',
    explanation: ['Out-of-date definitions miss new threats, so update first.', 'A full or offline scan checks far more than a quick scan. Quarantine or remove detections; never “allow” them to silence a warning.'],
    setup: s => {
      s.defender.realtime = false;
      s.defender.definitions = 'Out of date';
      s.defender.hidden = [
        { name: 'Trojan.Sample (simulated)', path: 'C:\\Users\\Admin\\Downloads\\setup.exe', depth: 1, needsUpdate: true },
        { name: 'PUA.AdToolbar (simulated)', path: 'C:\\ProgramData\\SearchHelper', depth: 2 }
      ];
    },
    open: 'defender',
    checks: [
      { label: 'Real-time protection is on', path: 'defender.realtime', eq: true },
      { label: 'Security intelligence updated', path: 'defender.definitions', eq: 'Updated just now' },
      { label: 'All hidden threats were found', path: 'defender.hidden.length', eq: 0 },
      { label: 'Every detection is quarantined or removed', all: [{ path: 'defender.hidden.length', eq: 0 }, { path: 'defender.threats', none: { status: 'Active' } }] }
    ],
    penalties: [{ label: 'A detected threat was allowed to run', path: 'defender.threats', some: { status: 'Allowed' }, points: 40, critical: true }]
  },
  {
    id: 'router', title: 'Harden a small office router', domain: 2, obj: '2.10', difficulty: 'Intermediate', type: 'desktop',
    scenario: 'A new client’s router is running with factory settings. Visitors need internet access but must not see office computers.',
    instructions: ['Set a strong administrator password (make one up).', 'Update the firmware.', 'Use WPA3 with a strong made-up passphrase.', 'Disable WPS, UPnP and remote management.', 'Provide an isolated guest network.'],
    hint: 'Check every tab, and use Save where one is offered.',
    explanation: ['Default passwords are public knowledge and old firmware has known holes.', 'WPA3 resists offline guessing; WPS and UPnP weaken the network.', 'An isolated guest network keeps visitors away from business devices.'],
    apps: ['router', 'browser', 'settings'], open: 'router',
    checks: [
      { label: 'Strong administrator password set', path: 'router.adminStrong', eq: true },
      { label: 'Firmware updated', path: 'router.firmware', eq: '1.2.0' },
      { label: 'Security mode is WPA3', path: 'router.security', eq: 'WPA3-Personal' },
      { label: 'Strong Wi-Fi passphrase set', path: 'router.passStrong', eq: true },
      { label: 'WPS disabled', path: 'router.wps', eq: false },
      { label: 'UPnP disabled', path: 'router.upnp', eq: false },
      { label: 'Remote management disabled', path: 'router.remote', eq: false },
      { label: 'Guest network enabled and isolated', all: [{ path: 'router.guest', eq: true }, { path: 'router.guestIsolated', eq: true }] }
    ],
    penalties: [{ label: 'A device was exposed to the internet', any: [{ path: 'router.dmz', eq: true }, { path: 'router.forwards.length', gte: 1 }], points: 25 }]
  },
  {
    id: 'password-policy', title: 'Apply the password and lock policy', domain: 2, obj: '2.7', difficulty: 'Intermediate', type: 'desktop',
    scenario: 'This standalone PC in a shared area must meet the company’s workstation standard.',
    instructions: ['Passwords: at least 12 characters, complexity on, remember at least 5.', 'Lock the account after 5 bad attempts for at least 15 minutes.', 'Lock the screen after no more than 10 minutes of inactivity.', 'Require sign-in when the PC wakes from sleep.'],
    hint: 'Most settings are in Local Security Policy (secpol.msc). Press Apply. The wake setting is under Settings, Accounts.',
    explanation: ['Length and complexity slow guessing; history stops immediate reuse.', 'Lockout limits online guessing. Automatic locking protects an unattended session.'],
    apps: ['secpol', 'settings', 'lusrmgr'], open: 'secpol',
    checks: [
      { label: 'Minimum length of 12 or more', path: 'policy.minLength', gte: 12 },
      { label: 'Complexity required', path: 'policy.complexity', eq: true },
      { label: 'Password history of 5 or more', path: 'policy.history', gte: 5 },
      { label: 'Lockout after 5 failed attempts', path: 'policy.lockoutThreshold', eq: 5 },
      { label: 'Lockout lasts at least 15 minutes', path: 'policy.lockoutDuration', gte: 15 },
      { label: 'Screen locks within 10 minutes', all: [{ path: 'policy.idleMinutes', gte: 1 }, { path: 'policy.idleMinutes', lte: 10 }] },
      { label: 'Sign-in required after sleep', path: 'accounts.requireSignIn', eq: 'When PC wakes from sleep' }
    ]
  },
  {
    id: 'malware-steps', title: 'Order the malware removal procedure', domain: 2, obj: '2.6', difficulty: 'Beginner', type: 'order',
    scenario: 'A Windows Home PC is showing signs of infection.',
    instructions: ['Put the removal procedure in the correct order.'],
    hint: 'Confirm, contain, protect against reinfection, clean, then restore protections and teach.',
    explanation: ['Verify before acting, quarantine to stop spread, disable System Restore so infected points are not kept, remediate, schedule scans and updates, take a clean restore point, then educate the user.'],
    items: [
      'Investigate and verify the malware symptoms',
      'Quarantine the infected system',
      'Disable System Restore (Windows Home)',
      'Remediate: update anti-malware, then scan and remove (Safe Mode or preinstallation environment), or reimage',
      'Schedule scans and run updates',
      'Enable System Restore and create a restore point',
      'Educate the end user'
    ]
  },
  {
    id: 'browser-hijack', title: 'Undo a browser hijack', domain: 2, obj: '2.11', difficulty: 'Beginner', type: 'desktop',
    scenario: 'The browser opens a strange home page, searches go to an unknown engine, adverts pop up as desktop notifications and some sites are very slow.',
    instructions: ['Remove the unwanted extensions but keep the approved password manager.', 'Restore the home page to https://intranet.corp.local and pick a reputable search engine.', 'Block the spam notification site and turn the pop-up blocker on.', 'Turn off the unknown proxy and clear browsing data.'],
    hint: 'The browser has three tabs. The proxy is a Windows network setting.',
    explanation: ['Hijackers usually combine extensions, changed search settings, notification permissions and sometimes a proxy.', 'Clearing cached data removes leftover content.'],
    setup: s => {
      s.browser.extensions.push({ name: 'Coupon Finder Pro', publisher: 'Unknown developer', enabled: true }, { name: 'SearchHelper Toolbar', publisher: 'Unknown developer', enabled: true });
      Object.assign(s.browser, { home: 'http://search-now.example', search: 'SearchNow', popupBlocker: false });
      s.browser.notifications.push({ site: 'win-prize.example', allowed: true });
      s.net.proxy = { enabled: true, address: '203.0.113.50:8080' };
    },
    apps: ['browser', 'settings', 'defender', 'taskmgr'], open: 'browser',
    checks: [
      { label: 'Unwanted extensions removed', all: [{ path: 'browser.extensions', none: { name: 'Coupon Finder Pro' } }, { path: 'browser.extensions', none: { name: 'SearchHelper Toolbar' } }] },
      { label: 'Home page restored', path: 'browser.home', eq: 'https://intranet.corp.local' },
      { label: 'Search engine restored', path: 'browser.search', in: ['Bing', 'Google', 'DuckDuckGo'] },
      { label: 'Spam notifications blocked', path: 'browser.notifications[site=win-prize.example].allowed', eq: false },
      { label: 'Pop-up blocker on', path: 'browser.popupBlocker', eq: true },
      { label: 'Unknown proxy turned off', path: 'net.proxy.enabled', eq: false },
      { label: 'Browsing data cleared', path: 'browser.cacheCleared', eq: true }
    ],
    penalties: [{ label: 'The approved password manager was removed or disabled', path: 'browser.extensions', none: { name: 'Password Manager', enabled: true }, points: 20 }]
  },
  {
    id: 'social-engineering', title: 'Name the attack', domain: 2, obj: '2.5', difficulty: 'Beginner', type: 'match',
    scenario: 'The service desk logged several incidents this month.',
    instructions: ['Match each incident to the attack type.'],
    hint: 'Note the channel (email, voice, text, in person) and the target.',
    explanation: ['The channel and target distinguish the phishing variants; physical attacks involve being there in person.'],
    targets: ['Vishing', 'Smishing', 'Whaling', 'Tailgating', 'Shoulder surfing', 'Dumpster diving', 'Evil twin'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'A caller posing as IT asks for an MFA code', target: 'Vishing' },
      { text: 'A text says a parcel is held until you pay a fee', target: 'Smishing' },
      { text: 'A tailored legal threat is emailed to the chief financial officer', target: 'Whaling' },
      { text: 'A stranger follows an employee through a badge door', target: 'Tailgating' },
      { text: 'Someone watches a PIN being typed on a train', target: 'Shoulder surfing' },
      { text: 'Printed client lists are pulled from the rubbish', target: 'Dumpster diving' },
      { text: 'A second “CafeGuest” network appears with a stronger signal', target: 'Evil twin' }
    ]
  },
  {
    id: 'disposal', title: 'Dispose of storage safely', domain: 2, obj: '2.9', difficulty: 'Intermediate', type: 'match',
    scenario: 'An office refresh has produced a pile of media and hardware.',
    instructions: ['Choose the best handling method for each item.'],
    hint: 'Is it magnetic or solid state, and will it be used again?',
    explanation: ['Secure or cryptographic erase keeps a drive reusable. Degaussing works on magnetic media only. Destroy media that is failed or will not be reused and holds sensitive data. Batteries and toner go to approved recyclers.'],
    targets: [{ id: 'erase', label: 'Secure / cryptographic erase' }, { id: 'degauss', label: 'Degauss' }, { id: 'destroy', label: 'Shred or incinerate, with certificate' }, { id: 'recycle', label: 'Approved recycling vendor' }],
    items: [
      { text: 'Working SSD to be reissued to another employee', target: 'erase' },
      { text: 'Encrypted SSD in a leased laptop that must be returned working', target: 'erase' },
      { text: 'Old magnetic backup tapes; the shop owns a degausser', target: 'degauss' },
      { text: 'Failed SSD holding medical records', target: 'destroy' },
      { text: 'Optical discs containing payroll exports', target: 'destroy' },
      { text: 'Swollen lithium-ion batteries', target: 'recycle' },
      { text: 'Empty toner cartridges', target: 'recycle' }
    ]
  },
  {
    id: 'authentication', title: 'Choose the authentication technology', domain: 2, obj: '2.3', difficulty: 'Intermediate', type: 'match',
    scenario: 'You are planning sign-in methods for a growing company.',
    instructions: ['Match each requirement to the best technology.'],
    hint: 'AAA protocols differ in what they are mostly used for.',
    explanation: ['RADIUS commonly backs 802.1X Wi-Fi and VPN; TACACS+ is used for device administration; Kerberos is Active Directory’s ticket system; SAML provides web single sign-on; SAE is the WPA3 Personal handshake.'],
    targets: ['RADIUS', 'TACACS+', 'Kerberos', 'SAML single sign-on', 'WPA3 SAE'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'Each employee signs in to Wi-Fi with their own account', target: 'RADIUS' },
      { text: 'Granular, encrypted control of administrator logins on switches', target: 'TACACS+' },
      { text: 'Domain sign-in that issues tickets for file servers', target: 'Kerberos' },
      { text: 'One sign-in for several cloud web applications', target: 'SAML single sign-on' },
      { text: 'A home network with a shared passphrase that resists offline guessing', target: 'WPA3 SAE' }
    ]
  },

  /* ===================== Domain 3: Software Troubleshooting ===================== */
  {
    id: 'driver-rollback', title: 'Network lost after an update', domain: 3, obj: '3.1', difficulty: 'Beginner', type: 'desktop',
    scenario: 'This PC lost network access this morning. An automatic driver update ran last night.',
    instructions: ['Find evidence of the cause.', 'Fix it with the least disruptive action.', 'Verify connectivity from a terminal.'],
    hint: 'Check the System log, then look at the network adapter in Device Manager.',
    explanation: ['When a fault starts right after a driver change, rolling back is quick and low risk.', 'Always verify: a successful ping shows the adapter is working again.'],
    setup: s => {
      Object.assign(s.devices.find(d => d.id === 'nic'), { status: 'warning', version: '13.0.0.1', previous: '12.19.2.45', date: '2026-12-15' });
      s.net.adapter.disabled = true;
      s.events.unshift({ log: 'System', level: 'Error', id: 219, source: 'Driver framework', time: '07:58', message: 'The Intel Ethernet driver 13.0.0.1, installed last night, failed to start.' });
    },
    checks: [
      { label: 'Driver rolled back', path: 'devices[id=nic].rolledBack', eq: true, weight: 2 },
      { label: 'Adapter is working', path: 'devices[id=nic].status', eq: 'ok' },
      { label: 'Connectivity verified', ran: '^(ping|test-netconnection|test-connection)\\b' }
    ],
    penalties: [
      { label: 'The adapter was uninstalled instead of rolled back', path: 'devices[id=nic]', exists: false, points: 20 },
      { label: 'Windows was reset for a driver fault', path: 'flags.reset', eq: true, points: 50, critical: true }
    ]
  },
  {
    id: 'boot-repair', title: 'Windows will not boot', domain: 3, obj: '3.1', difficulty: 'Advanced', type: 'desktop',
    scenario: 'After a power cut the PC shows “Your PC needs to be repaired, error 0xc000000f”. You have booted into the recovery environment. The user has files that are not backed up.',
    instructions: ['Try the automatic repair first.', 'If it fails, repair the boot configuration from the command prompt.', 'Continue to Windows to confirm it starts.', 'Do not destroy user data.'],
    hint: 'The message points to boot configuration data. bootrec has an option that rebuilds it.',
    explanation: ['Start with the least destructive option. When Startup Repair fails, bootrec /rebuildbcd (or bcdboot C:\\Windows) recreates the boot configuration.', 'Resetting or reinstalling is a last resort, especially without a backup.'],
    setup: s => { s.bcd.bcdOk = false; },
    apps: ['recovery', 'terminal'], open: 'recovery', admin: true,
    checks: [
      { label: 'Tried Startup Repair', path: 'recovery.startupRepairRun', eq: true },
      { label: 'Boot configuration repaired', path: 'bcd.bcdOk', eq: true, weight: 2 },
      { label: 'Confirmed that Windows starts', path: 'recovery.booted', eq: true }
    ],
    penalties: [{ label: 'Windows was reset on a PC with no backup', path: 'flags.reset', eq: true, points: 50, critical: true }]
  },
  {
    id: 'spooler', title: 'Nobody can print from this PC', domain: 3, obj: '3.1', difficulty: 'Beginner', type: 'desktop',
    scenario: 'Print jobs vanish and the printer list is empty on one PC.',
    instructions: ['Find the failed service.', 'Get it running now and make sure it starts after a restart.'],
    hint: 'Services (services.msc) shows both status and startup type.',
    explanation: ['The Print Spooler manages the print queue. A disabled service cannot be started until its startup type is changed.'],
    setup: s => {
      Object.assign(service(s, 'Spooler'), { status: 'Stopped', start: 'Disabled' });
      s.events.unshift({ log: 'System', level: 'Error', id: 7031, source: 'Service Control Manager', time: '08:41', message: 'The Print Spooler service terminated unexpectedly. It was later set to Disabled.' });
    },
    checks: [
      { label: 'Print Spooler is running', path: 'services[name=Spooler].status', eq: 'Running' },
      { label: 'Startup type is Automatic', path: 'services[name=Spooler].start', eq: 'Automatic' }
    ],
    penalties: [{ label: 'The antivirus service was stopped', path: 'services[name=WinDefend].status', ne: 'Running', points: 20 }]
  },
  {
    id: 'time-drift', title: 'Domain sign-in errors and a wrong clock', domain: 3, obj: '3.1', difficulty: 'Intermediate', type: 'desktop',
    scenario: 'A user is refused access to file servers. The PC clock is 18 minutes slow and keeps drifting.',
    instructions: ['Find out why time is not synchronizing and fix it permanently.', 'Turn automatic time on and confirm the clock is synchronized.'],
    hint: 'A Windows service handles time. Then use Settings, Time, Sync now, or w32tm /resync.',
    explanation: ['Kerberos rejects clients whose clocks differ too much from the domain.', 'The Windows Time service must be running for synchronization.'],
    setup: s => {
      Object.assign(service(s, 'W32Time'), { status: 'Stopped', start: 'Disabled' });
      s.clock.synced = false;
      s.time.auto = false;
      s.events.unshift({ log: 'Security', level: 'Error', id: 4771, source: 'Kerberos', time: '08:30', message: 'Pre-authentication failed: the clock skew is too great.' });
    },
    checks: [
      { label: 'Windows Time startup type is Automatic', path: 'services[name=W32Time].start', eq: 'Automatic' },
      { label: 'Windows Time is running', path: 'services[name=W32Time].status', eq: 'Running' },
      { label: 'Automatic time is on', path: 'time.auto', eq: true },
      { label: 'Clock is synchronized', path: 'clock.synced', eq: true }
    ],
    penalties: [{ label: 'The time zone was changed although it was correct', path: 'time.zone', ne: '(UTC-06:00) Central Time', points: 10 }]
  },
  {
    id: 'cryptominer', title: 'A PC that is always at full speed', domain: 3, obj: '3.4', difficulty: 'Advanced', type: 'desktop',
    scenario: 'Fans roar and everything is slow even when the user is doing nothing. You suspect malware.',
    instructions: ['Contain the machine first.', 'Identify and stop the rogue process.', 'Stop it returning at sign-in.', 'Scan thoroughly and deal with the detection.'],
    hint: 'Look closely at process names. A zero is not the letter o.',
    explanation: ['Disconnecting stops the malware from communicating or spreading.', 'A look-alike name running from AppData is a strong sign of malware.', 'Ending a process is not enough: remove persistence and scan.'],
    setup: s => {
      s.processes.push({ pid: 9012, name: 'svch0st.exe', cpu: 91, mem: 610, user: 'Admin', path: 'C:\\Users\\Admin\\AppData\\Roaming\\svch0st.exe' });
      s.startup.push({ name: 'svch0st', publisher: 'Unknown', impact: 'High', enabled: true });
      s.defender.hidden = [{ name: 'CoinMiner.Sample (simulated)', path: 'C:\\Users\\Admin\\AppData\\Roaming\\svch0st.exe', depth: 2 }];
    },
    checks: [
      { label: 'Network adapter disconnected', path: 'net.adapter.disabled', eq: true },
      { label: 'Rogue process stopped', path: 'processes', none: { name: 'svch0st.exe' } },
      { label: 'Startup entry disabled', path: 'startup[name=svch0st].enabled', eq: false },
      { label: 'Detection quarantined or removed', all: [{ path: 'defender.hidden.length', eq: 0 }, { path: 'defender.threats', none: { status: 'Active' } }] }
    ],
    penalties: [{ label: 'The malware was allowed to run', path: 'defender.threats', some: { status: 'Allowed' }, points: 40, critical: true }]
  },
  {
    id: 'blue-screen', title: 'Repeated blue screens', domain: 3, obj: '3.1', difficulty: 'Intermediate', type: 'tree',
    scenario: 'A workstation has shown a blue screen several times a day since yesterday.',
    instructions: ['Choose the best action at each step.'],
    hint: 'Follow the troubleshooting methodology: gather, theorize, test, act, verify, document.',
    explanation: ['Gathering the stop code and recent changes narrows the theory; a reversible fix is tried before drastic ones; then you verify and document.'],
    nodes: {
      start: { text: 'What do you do first?', choices: [
        { text: 'Record the stop code and ask what changed recently', good: true, next: 'theory', feedback: 'The user says a graphics driver was updated yesterday, and the screen names a display driver file.' },
        { text: 'Reinstall Windows immediately', feedback: 'Destructive and premature: you have gathered no information.' },
        { text: 'Replace the motherboard', feedback: 'Nothing points at the motherboard yet.' }] },
      theory: { text: 'What is your most likely theory and the best way to test it?', choices: [
        { text: 'Failing RAM: swap every module before looking at software', feedback: 'Possible, but the timing and file name point to the driver.' },
        { text: 'The new display driver is faulty: boot into Safe Mode and see if it stays stable', good: true, next: 'fix', feedback: 'It runs for an hour in Safe Mode with no crash.' },
        { text: 'Disk is full: delete the user’s documents', feedback: 'Never delete user data on a guess, and this does not fit the symptoms.' }] },
      fix: { text: 'The theory is supported. What is the plan of action?', choices: [
        { text: 'Disable driver updates forever and leave the faulty one', feedback: 'That avoids the problem rather than fixing it.' },
        { text: 'Run Disk Cleanup', feedback: 'It does not change the driver.' },
        { text: 'Roll back the display driver', good: true, next: 'verify', feedback: 'The previous driver is restored.' }] },
      verify: { text: 'After a restart the PC boots normally. What now?', choices: [
        { text: 'Verify under normal use, hold the bad update and document everything', good: true, next: 'done', feedback: 'Verification, prevention and documentation complete the job.' },
        { text: 'Close the ticket straight away', feedback: 'You have not verified or documented the fix.' },
        { text: 'Install the same driver again to see whether it crashes', feedback: 'Do not reintroduce a known fault on a production PC.' }] },
      done: { text: 'Resolved: the workstation is stable and the ticket is documented.', end: true }
    }
  },
  {
    id: 'update-cache', title: 'Windows Update keeps failing', domain: 3, obj: '3.1', difficulty: 'Advanced', type: 'terminal',
    scenario: 'Updates fail with error 0x80070002. You have decided to reset the download cache.',
    instructions: ['Use an elevated Command Prompt.', 'Stop the Windows Update and BITS services.', 'Rename C:\\Windows\\SoftwareDistribution (for example to SoftwareDistribution.old).', 'Start both services again.'],
    hint: 'net stop wuauserv and net stop bits, then ren, then net start.',
    explanation: ['The services hold the cache open, so they are stopped first. Renaming rather than deleting keeps a way back; Windows builds a fresh folder.'],
    checks: [
      { label: 'Stopped Windows Update before renaming the folder', order: ['^(net stop (wuauserv|"windows update")|stop-service\\b.*wuauserv)', '^ren '] },
      { label: 'Stopped BITS', ran: '^(net stop bits|stop-service\\b.*bits)' },
      { label: 'Renamed the SoftwareDistribution folder', all: [{ ran: '^ren .*softwaredistribution' }, { path: 'fs.C:.Windows.SoftwareDistribution', exists: false }] },
      { label: 'Restarted Windows Update afterwards', order: ['^ren ', '^(net start (wuauserv|"windows update")|start-service\\b.*wuauserv)'] },
      { label: 'Restarted BITS afterwards', order: ['^ren ', '^(net start bits|start-service\\b.*bits)'] }
    ]
  },
  {
    id: 'mobile-app', title: 'A phone app keeps crashing', domain: 3, obj: '3.2', difficulty: 'Beginner', type: 'tree',
    scenario: 'A sales rep’s company phone closes the CRM app a few seconds after it opens. Other apps work.',
    instructions: ['Work from the least disruptive step upward.'],
    hint: 'Fix the app before you touch the whole phone.',
    explanation: ['Restart and update, then clear the cache, then reinstall. A factory reset is the last resort.'],
    nodes: {
      start: { text: 'What do you try first?', choices: [
        { text: 'Factory reset the phone', feedback: 'Far too drastic for one app.' },
        { text: 'Force stop the app, restart the phone and check for updates', good: true, next: 'cache', feedback: 'No update is available and it still crashes.' },
        { text: 'Jailbreak the phone to read the logs', feedback: 'This breaks security and policy.' }] },
      cache: { text: 'It still crashes. Next?', choices: [
        { text: 'Clear the app’s cache', good: true, next: 'reinstall', feedback: 'It opens once, then crashes again.' },
        { text: 'Replace the battery', feedback: 'Only one app is affected, so this is not hardware power.' },
        { text: 'Delete all photos', feedback: 'There is no sign of a storage problem, and this destroys data.' }] },
      reinstall: { text: 'Next step?', choices: [
        { text: 'Turn off the screen lock', feedback: 'Irrelevant and weakens security.' },
        { text: 'Confirm the data is synced, then uninstall and reinstall from the approved store', good: true, next: 'done', feedback: 'The app runs normally.' },
        { text: 'Install a copy of the app from a random website', feedback: 'Sideloading untrusted apps invites malware.' }] },
      done: { text: 'Resolved: the app is stable after a clean reinstall.', end: true }
    }
  },
  {
    id: 'symptoms', title: 'Symptom to likely cause', domain: 3, obj: '3.4', difficulty: 'Intermediate', type: 'match',
    scenario: 'Several tickets describe different symptoms.',
    instructions: ['Match each symptom to the most likely cause.'],
    hint: 'Look for what is affected: one site, every site, one app or the whole device.',
    explanation: ['Matching the pattern of a symptom to a cause lets you test the most likely theory first.'],
    targets: [{ id: 'time', label: 'Wrong date and time' }, { id: 'ransom', label: 'Ransomware' }, { id: 'rogue', label: 'Rogue antivirus' }, { id: 'profile', label: 'Oversized roaming profile' }, { id: 'hijack', label: 'Proxy or extension hijack' }, { id: 'root', label: 'Rooted or malicious mobile app' }],
    items: [
      { text: 'Every HTTPS site on one PC shows a certificate warning', target: 'time' },
      { text: 'Files have a new extension and a payment note appeared', target: 'ransom' },
      { text: 'Unknown “security” software demands payment to clean the PC', target: 'rogue' },
      { text: 'Sign-in takes ten minutes for one domain user on any PC', target: 'profile' },
      { text: 'Searches redirect to unfamiliar pages', target: 'hijack' },
      { text: 'A phone has heavy data use, adverts and new unknown permissions', target: 'root' }
    ]
  },
  {
    id: 'methodology', title: 'Order the troubleshooting methodology', domain: 3, obj: '3.1', difficulty: 'Beginner', type: 'order',
    scenario: 'You are mentoring a new technician.',
    instructions: ['Put the six troubleshooting steps in order.'],
    hint: 'You cannot test a theory you have not formed.',
    explanation: ['Identify, theorize, test, plan and implement, verify, document. Back up data and consider company policy before making changes.'],
    items: [
      'Identify the problem',
      'Establish a theory of probable cause',
      'Test the theory to determine the cause',
      'Establish a plan of action and implement the solution',
      'Verify full system functionality and apply preventive measures',
      'Document findings, actions and outcomes'
    ]
  },

  /* ===================== Domain 4: Operational Procedures ===================== */
  {
    id: 'change-request', title: 'Complete a change request', domain: 4, obj: '4.2', difficulty: 'Intermediate', type: 'form',
    scenario: 'The accounting application needs a major version upgrade on the server used by 25 people. The vendor says database changes cannot be undone by uninstalling.',
    instructions: ['Fill in the change request.'],
    hint: 'Think about what reviewers need before they can approve it.',
    explanation: ['A significant planned change is a normal change: documented purpose, scope, risk and rollback, tested first, approved, then scheduled.'],
    fields: [
      { id: 'type', label: 'Change type', type: 'select', options: ['Standard', 'Normal', 'Emergency'], answer: 'Normal', feedback: 'It is planned and significant, neither pre-approved nor urgent.' },
      { id: 'include', label: 'Which items must the request include?', type: 'checks', options: ['Purpose and scope', 'Affected systems and users', 'Risk analysis', 'Rollback plan', 'Staff passwords', 'The technician’s home address'], answer: ['Purpose and scope', 'Affected systems and users', 'Risk analysis', 'Rollback plan'], feedback: 'Include business and technical impact, never credentials or personal details.' },
      { id: 'test', label: 'Testing', type: 'select', options: ['Test on a copy in a sandbox first', 'Test directly on the live server', 'No test is needed'], answer: 'Test on a copy in a sandbox first', feedback: 'Prove it works on a copy before touching production.' },
      { id: 'approval', label: 'Before implementing', type: 'select', options: ['Obtain change board approval', 'Start and tell people later', 'Ask one user whether it is fine'], answer: 'Obtain change board approval', feedback: 'Normal changes need review and approval.' },
      { id: 'when', label: 'When to implement', type: 'select', options: ['In a maintenance window outside business hours', 'Monday at 9 AM', 'During month-end close'], answer: 'In a maintenance window outside business hours', feedback: 'Choose low-impact time and respect change freezes.' },
      { id: 'rollback', label: 'Describe the rollback plan', type: 'textarea', help: 'Write at least one full sentence.', minWords: 8, keywords: [['backup', 'back up', 'backed up', 'snapshot', 'image'], ['restore', 'roll back', 'rollback', 'revert', 'recover']], feedback: 'Say what you will back up or snapshot beforehand and how you will restore it.' }
    ]
  },
  {
    id: 'write-ticket', title: 'Write up a support call', domain: 4, obj: '4.1', difficulty: 'Beginner', type: 'form',
    scenario: 'Phone call: “It’s Priya in Sales, extension 4417. Since the update this morning Outlook closes as soon as it opens. I’ve got a client meeting at 2 and need my email. My password is Autumn-Lake-77 if you want it.”',
    instructions: ['Record the ticket accurately and professionally.'],
    hint: 'What, since when, how it affects work — and nothing secret.',
    explanation: ['A good ticket states the symptom, timing, impact and next step. Passwords are never written in tickets; advise the user not to share them.'],
    fields: [
      { id: 'category', label: 'Category', type: 'select', options: ['Software / application', 'Hardware', 'Network', 'Access request'], answer: 'Software / application', feedback: 'An application is crashing.' },
      { id: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'], answer: 'High', feedback: 'She cannot work with email and has a deadline today.' },
      { id: 'description', label: 'Problem description', type: 'textarea', minWords: 8, keywords: [['outlook'], ['close', 'closes', 'crash', 'quit', 'exit'], ['update', 'this morning', 'since'], ['meeting', '2', 'deadline', 'impact', 'urgent']], banned: ['autumn-?\\s?lake', 'password is'], bannedMessage: 'A password was recorded in the ticket.', feedback: 'Include the application, the symptom, when it started and the impact.' },
      { id: 'say', label: 'What do you tell Priya about the password?', type: 'select', options: ['Please don’t share it, and consider changing it now that you have said it aloud', 'Thanks, I will note it in the ticket', 'Email it to me so I have it'], answer: 'Please don’t share it, and consider changing it now that you have said it aloud', feedback: 'Technicians should not collect user passwords.' },
      { id: 'next', label: 'If first-line steps fail', type: 'select', options: ['Escalate with full notes and offer webmail meanwhile', 'Close the ticket', 'Wait until tomorrow'], answer: 'Escalate with full notes and offer webmail meanwhile', feedback: 'Keep the user working and pass on what you have tried.' }
    ]
  },
  {
    id: 'backup-plan', title: 'Design a backup plan', domain: 4, obj: '4.3', difficulty: 'Intermediate', type: 'form',
    scenario: 'A small office file server holds 500 GB and changes a little each day. Weeknight backup time is limited; weekends are free. A restore should need no more than two backup sets. The plan must survive a fire and ransomware.',
    instructions: ['Choose the schedule and safeguards.'],
    hint: 'Which partial backup type needs only one other set to restore?',
    explanation: ['Weekly full plus daily differential restores from two sets. Offsite and offline or immutable copies protect against disasters and ransomware, and test restores prove it works.'],
    fields: [
      { id: 'weekend', label: 'Weekend job', type: 'select', options: ['Full', 'Incremental', 'Differential'], answer: 'Full', feedback: 'A regular full is the base for restores.' },
      { id: 'weeknight', label: 'Weeknight job', type: 'select', options: ['Full', 'Incremental', 'Differential'], answer: 'Differential', feedback: 'Differential keeps restores to the full plus one set.' },
      { id: 'copies', label: 'Safeguards', type: 'checks', options: ['Copy backups offsite or to cloud storage', 'Keep one copy offline or immutable', 'Rely on RAID instead of backups', 'Leave the only backup drive plugged into the server'], answer: ['Copy backups offsite or to cloud storage', 'Keep one copy offline or immutable'], feedback: 'RAID and a permanently attached drive do not protect against ransomware or fire.' },
      { id: 'restore', label: 'The server fails on Thursday morning. What do you restore?', type: 'select', options: ['Weekend full, then Wednesday night’s differential', 'Weekend full, then every differential', 'Only Wednesday night’s differential'], answer: 'Weekend full, then Wednesday night’s differential', feedback: 'The latest differential already holds all changes since the full.' },
      { id: 'verify', label: 'How is the plan verified?', type: 'select', options: ['Regular test restores', 'Checking the job appears in the schedule', 'Assuming success if no one complains'], answer: 'Regular test restores', feedback: 'Only restoring proves recoverability.' }
    ]
  },
  {
    id: 'incident-response', title: 'Preserve evidence in an incident', domain: 4, obj: '4.6', difficulty: 'Intermediate', type: 'order',
    scenario: 'A server may have been used to copy customer data without authorization.',
    instructions: ['Put the response in a sensible order.'],
    hint: 'Report and contain before collecting; collect what disappears first.',
    explanation: ['Identify, report, contain without destroying evidence, collect volatile data first, image and hash, keep chain of custody, then recover and review.'],
    items: [
      'Identify and confirm the incident',
      'Report it to management or the incident response team',
      'Isolate the server from the network without powering it off',
      'Capture volatile data such as memory and active connections',
      'Create a forensic image of the disks and verify hashes',
      'Record chain of custody and hand the evidence over',
      'Recover the service and review lessons learned'
    ]
  },
  {
    id: 'difficult-customer', title: 'Handle a frustrated customer', domain: 4, obj: '4.7', difficulty: 'Beginner', type: 'tree',
    scenario: 'A manager calls: “This is the third time my laptop has failed to connect. You people never fix it!”',
    instructions: ['Choose the most professional response at each step.'],
    hint: 'Listen, clarify, set expectations, follow up.',
    explanation: ['Stay calm, do not argue or blame, confirm the problem, be honest about timing and follow through.'],
    nodes: {
      start: { text: 'How do you open?', choices: [
        { text: '“Calm down, it’s probably something you changed.”', feedback: 'Dismissive and accusing.' },
        { text: '“I understand this is frustrating. Tell me what happens when it fails.”', good: true, next: 'clarify', feedback: 'She explains it fails only on the meeting room Wi-Fi.' },
        { text: '“That wasn’t my ticket.”', feedback: 'Deflecting blame does not help.' }] },
      clarify: { text: 'What next?', choices: [
        { text: '“So it works at your desk but not in the meeting room. Is that right?”', good: true, next: 'expect', feedback: 'She confirms, sounding calmer.' },
        { text: '“It’s a DHCP and 802.1X supplicant issue, obviously.”', feedback: 'Avoid jargon and do not conclude before testing.' },
        { text: 'Put her on hold without explanation.', feedback: 'Never leave a customer wondering.' }] },
      expect: { text: 'You need the network team, which takes until tomorrow. What do you say?', choices: [
        { text: '“It will be fixed within the hour.” (You know it will not.)', feedback: 'Do not promise what you cannot deliver.' },
        { text: '“I’ll pass it on. Not sure when anyone will look.”', feedback: 'No ownership and no expectation.' },
        { text: '“The network team will check that room tomorrow morning. I’ll lend a cable adapter for today and call you by 11.”', good: true, next: 'done', feedback: 'She accepts the plan.' }] },
      done: { text: 'Result: expectations are set, she can work today and a follow-up is booked. Now document it and keep the promise.', end: true }
    }
  },
  {
    id: 'safety', title: 'Apply the right safety practice', domain: 4, obj: '4.4', difficulty: 'Beginner', type: 'match',
    scenario: 'You are preparing a safety briefing for the repair bench.',
    instructions: ['Match each action to the safety area it addresses.'],
    hint: 'Ask what harm the action prevents.',
    explanation: ['Different hazards need different controls: static, shock, fire, injury, chemicals and power quality.'],
    targets: ['ESD protection', 'Electrical safety', 'Fire safety', 'Lifting safety', 'Chemical handling', 'Power protection'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'Wear a grounded wrist strap while seating memory', target: 'ESD protection' },
      { text: 'Disconnect power before opening a PC', target: 'Electrical safety' },
      { text: 'Use an electrical-rated extinguisher on a burning power supply', target: 'Fire safety' },
      { text: 'Bend your knees when moving a loaded UPS', target: 'Lifting safety' },
      { text: 'Check the safety data sheet before cleaning a spill', target: 'Chemical handling' },
      { text: 'Fit a UPS to ride through a blackout', target: 'Power protection' }
    ]
  },
  {
    id: 'scripting', title: 'Choose the script type', domain: 4, obj: '4.8', difficulty: 'Beginner', type: 'match',
    scenario: 'You are sorting a shared folder of automation scripts.',
    instructions: ['Match each description to the file extension.'],
    hint: 'Each scripting language has its own extension.',
    explanation: ['.bat runs in Command Prompt, .ps1 in PowerShell, .vbs in Windows Script Host, .sh in a Unix shell, .py in Python and .js in a JavaScript engine.'],
    targets: ['.bat', '.ps1', '.vbs', '.sh', '.py', '.js'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'Classic Command Prompt batch file', target: '.bat' },
      { text: 'PowerShell script using cmdlets', target: '.ps1' },
      { text: 'Legacy Microsoft script run by Windows Script Host using Visual Basic syntax', target: '.vbs' },
      { text: 'Bash script for a Linux server', target: '.sh' },
      { text: 'Cross-platform script that needs the Python interpreter', target: '.py' },
      { text: 'JavaScript file', target: '.js' }
    ]
  },
  {
    id: 'remote-access', title: 'Pick the remote access method', domain: 4, obj: '4.9', difficulty: 'Intermediate', type: 'match',
    scenario: 'Different support situations need different remote tools.',
    instructions: ['Match each need to the best method.'],
    hint: 'Consider whether you need a desktop, a shell, a network tunnel or fleet management.',
    explanation: ['RDP for Windows desktops, SSH for encrypted shells, VPN for private network access, RMM for managing fleets, WinRM for PowerShell remoting, VNC for cross-platform screen sharing.'],
    targets: ['RDP', 'SSH', 'VPN', 'RMM', 'WinRM', 'VNC'].map(x => ({ id: x, label: x })),
    items: [
      { text: 'Full desktop session on a Windows Pro PC', target: 'RDP' },
      { text: 'Encrypted command line on a Linux server', target: 'SSH' },
      { text: 'Reach internal file servers from home', target: 'VPN' },
      { text: 'Patch and monitor 300 client PCs from one console', target: 'RMM' },
      { text: 'Run PowerShell commands on a remote Windows server', target: 'WinRM' },
      { text: 'Share a screen between different operating systems with an open protocol', target: 'VNC' }
    ]
  }
];
