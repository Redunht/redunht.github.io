// Security Simulator content: the labs, their tasks and the sign-in methods.
// Task checks use the syntax in assets/js/sim/rules.js.

const task = (id, title, prompt, hint, checks, explanation) => ({ id, title, prompt, hint, checks, explanation });

export const authMethods = [
  { id: 'password', name: 'Password', factor: 'Something you know', phishingResistant: false, needsPhone: false, note: 'Easy to reuse, guess or phish.' },
  { id: 'pin', name: 'Device PIN (Windows Hello)', factor: 'Something you know', phishingResistant: false, needsPhone: false, note: 'Unlocks a key stored on this one device, so the PIN is never sent over the network. Counted here as a single factor.' },
  { id: 'fingerprint', name: 'Fingerprint', factor: 'Something you are', phishingResistant: false, needsPhone: false, note: 'Convenient; keep a fallback.' },
  { id: 'face', name: 'Face recognition', factor: 'Something you are', phishingResistant: false, needsPhone: false, note: 'Needs a suitable camera.' },
  { id: 'smartcard', name: 'Smart card', factor: 'Something you have', phishingResistant: true, needsPhone: false, note: 'Holds a certificate; needs a reader.' },
  { id: 'fido', name: 'Hardware security key (FIDO2)', factor: 'Something you have', phishingResistant: true, needsPhone: false, note: 'Bound to the real site, so fake sites cannot use it.' },
  { id: 'totp', name: 'Authenticator app code (TOTP)', factor: 'Something you have', phishingResistant: false, needsPhone: true, note: 'Works offline; a fake site can still relay a code.' },
  { id: 'sms', name: 'SMS code', factor: 'Something you have', phishingResistant: false, needsPhone: true, note: 'Exposed to SIM swapping.' }
];

export const labs = [
  {
    id: 'accounts', name: 'User accounts', app: 'lusrmgr',
    intro: 'Create, disable and group accounts the least-privilege way.',
    setup: s => { s.users.push({ name: 'intern', fullName: 'Summer Intern', enabled: true, groups: ['Users', 'Administrators'] }, { name: 'rlopez', fullName: 'Rosa Lopez', enabled: true, locked: true, groups: ['Users'] }); },
    tasks: [
      task('acc-priv', 'Remove excess rights', 'The intern should be a standard user.', 'Look at the intern’s group membership.', [{ label: 'intern is not an administrator', path: 'users[name=intern].groups', excludes: 'Administrators' }, { label: 'intern is still a standard user', path: 'users[name=intern].groups', includes: 'Users' }], 'Least privilege: ordinary work does not need administrator rights.'),
      task('acc-unlock', 'Help a locked-out user', 'rlopez is locked out. Unlock the account and set a temporary password.', 'Select the account. Verify identity first in real life.', [{ label: 'rlopez is unlocked', path: 'users[name=rlopez].locked', eq: false }, { label: 'A temporary password was set', path: 'users[name=rlopez].passwordReset', eq: true }, { label: 'Must change it at next sign-in', path: 'users[name=rlopez].mustChange', eq: true }], 'After verifying identity, unlock and issue a one-time password the user must replace.'),
      task('acc-guest', 'Create a backup operator', 'Create backupsvc and add it to Backup Operators, without making it an administrator.', 'Use New user, then Add to group.', [{ label: 'backupsvc is a Backup Operator', path: 'users[name=backupsvc].groups', includes: 'Backup Operators' }, { label: 'backupsvc is not an administrator', path: 'users[name=backupsvc].groups', excludes: 'Administrators' }], 'Built-in role groups grant just the rights a job needs.')
    ]
  },
  {
    id: 'passwords', name: 'Passwords & lockout', app: 'secpol',
    intro: 'Set policy, test made-up passwords against it and watch account lockout happen.',
    tasks: [
      task('pw-length', 'Set the password rules', 'Require at least 14 characters with complexity, and remember 10 passwords.', 'Press Apply policy.', [{ label: 'Minimum length 14 or more', path: 'policy.minLength', gte: 14 }, { label: 'Complexity on', path: 'policy.complexity', eq: true }, { label: 'History 10 or more', path: 'policy.history', gte: 10 }], 'Length matters most; history stops people cycling back to old passwords.'),
      task('pw-lock', 'See a lockout', 'Set the threshold to 3 for 30 minutes. Then fail sign-ins until the account locks.', 'Use the sign-in attempt simulator below the policy.', [{ label: 'Threshold is 3', path: 'policy.lockoutThreshold', eq: 3 }, { label: 'Duration is 30 minutes or more', path: 'policy.lockoutDuration', gte: 30 }, { label: 'The account locked', path: 'lockout.wasLocked', eq: true }], 'Lockout stops online guessing. A very low threshold can also let someone lock users out on purpose.'),
      task('pw-unlock', 'Recover from a lockout', 'With the account locked, unlock it as an administrator and sign in successfully.', 'Lock it first, then use the admin unlock button.', [{ label: 'An administrator unlocked the account', path: 'lockout.adminUnlocked', eq: true }, { label: 'Signed in successfully afterwards', path: 'lockout.signedInAfterUnlock', eq: true }], 'Users can wait out the duration or an administrator can unlock after checking identity.')
    ]
  },
  {
    id: 'ntfs', name: 'NTFS & share', app: 'explorer',
    intro: 'Change NTFS and share permissions and check the effective result for each user.',
    setup: s => {
      s.folders = [{ name: 'Projects', path: 'D:\\Shares\\Projects', files: [{ name: 'plan.docx' }, { name: 'draft.tmp', hidden: true }], inherit: false, ntfs: { Administrators: 'full', Users: 'read' }, shared: true, shareName: 'Projects', sharePerms: { Everyone: 'read' } }];
      s.principals = ['Everyone', 'Users', 'Administrators', 'Finance', 'HR', 'Contractors'];
      s.members = { 'Priya (Finance)': ['Finance', 'Users'], 'Lee (Contractor)': ['Contractors', 'Finance', 'Users'] };
    },
    tasks: [
      task('nt-modify', 'Let Finance edit over the network', 'Finance members need to change files through the share.', 'Both the NTFS and the share permission must allow it.', [{ label: 'NTFS allows Finance to modify', path: 'folders[name=Projects].ntfs.Finance', in: ['modify', 'full'] }, { label: 'Share allows change for Finance', any: [{ path: 'folders[name=Projects].sharePerms.Finance', in: ['change', 'full'] }, { path: 'folders[name=Projects].sharePerms.Everyone', in: ['change', 'full'] }] }], 'Over the network you get the more restrictive of the combined share and NTFS permissions.'),
      task('nt-deny', 'Keep contractors read-only', 'Lee is in both Finance and Contractors. Keep Finance able to edit, but stop contractors writing.', 'A deny entry overrides allows from other groups.', [{ label: 'Finance can still modify', path: 'folders[name=Projects].ntfs.Finance', in: ['modify', 'full'] }, { label: 'Contractors are denied write', path: 'folders[name=Projects].ntfs.Contractors', eq: 'deny-write' }], 'Explicit deny wins over allow. Use it sparingly; removing group membership is often cleaner.')
    ]
  },
  {
    id: 'firewall', name: 'Windows Firewall', app: 'firewall',
    intro: 'Write rules, then fire test connections at them.',
    setup: s => { s.firewall.rules.push({ name: 'Remote Desktop', direction: 'Inbound', action: 'Allow', protocol: 'TCP', port: '3389', domain: true, private: true, public: true, enabled: true }); },
    tasks: [
      task('fw-rdp', 'No Remote Desktop on public networks', 'Keep RDP for the domain, but not on public networks.', 'Delete the rule and create a narrower one.', [{ label: 'RDP allowed on the Domain profile', path: 'firewall.rules', some: { direction: 'Inbound', action: 'Allow', port: '3389', domain: true, enabled: true } }, { label: 'RDP not allowed on Public', path: 'firewall.rules', none: { direction: 'Inbound', action: 'Allow', port: '3389', public: true, enabled: true } }], 'Scope rules to the profiles that need them.'),
      task('fw-block', 'Block an outbound protocol', 'Stop this PC sending FTP (TCP 21) on any network.', 'Outbound is allowed by default, so you need a Block rule.', [{ label: 'Outbound TCP 21 blocked on every profile', path: 'firewall.rules', some: { direction: 'Outbound', action: 'Block', protocol: 'TCP', port: '21', domain: true, private: true, public: true, enabled: true } }], 'By default inbound is blocked and outbound allowed, so restrictions on outbound need explicit rules.')
    ]
  },
  {
    id: 'windows', name: 'Windows security', app: 'defender',
    intro: 'Antivirus, ransomware protection, User Account Control and drive encryption.',
    setup: s => {
      Object.assign(s.defender, { realtime: false, tamper: false, smartscreen: false, definitions: 'Out of date' });
      s.device = { uac: 'Never notify', bitlocker: false, keySaved: false };
    },
    tasks: [
      task('ws-av', 'Restore protection', 'Turn real-time protection, Tamper Protection and SmartScreen back on and update definitions.', 'All are in Windows Security.', [{ label: 'Real-time protection on', path: 'defender.realtime', eq: true }, { label: 'Tamper Protection on', path: 'defender.tamper', eq: true }, { label: 'SmartScreen on', path: 'defender.smartscreen', eq: true }, { label: 'Definitions updated', path: 'defender.definitions', eq: 'Updated just now' }], 'Layered protection: live scanning, protection against tampering and reputation checks.'),
      task('ws-enc', 'Protect a laptop that travels', 'Encrypt the system drive and make sure the recovery key is kept safe.', 'Save the recovery key before or right after enabling BitLocker.', [{ label: 'BitLocker on', path: 'device.bitlocker', eq: true }, { label: 'Recovery key saved away from the drive', path: 'device.keySaved', eq: true }], 'Without the recovery key an encrypted drive can become unrecoverable.'),
      task('ws-uac', 'Restore elevation prompts', 'Set User Account Control so people are warned before apps make changes.', 'Never notify is the unsafe option.', [{ label: 'UAC notifies again', path: 'device.uac', ne: 'Never notify' }], 'UAC stops programs silently gaining administrator rights.'),
      task('ws-cfa', 'Add ransomware protection', 'Stop unapproved apps changing protected folders.', 'Look for folder access.', [{ label: 'Controlled folder access on', path: 'defender.controlledFolders', eq: true }], 'Controlled folder access limits which apps can write to protected folders.')
    ]
  },
  {
    id: 'auth', name: 'Authentication', app: null,
    intro: 'Combine sign-in methods and see whether the result is really multifactor.',
    tasks: [
      task('au-mfa', 'True multifactor', 'Choose two methods that use different factor types.', 'A password and a PIN are both “something you know”.', [{ label: 'Exactly two methods chosen', path: 'auth.picked.length', eq: 2 }, { label: 'Two different factor types', path: 'auth.factorCount', gte: 2 }], 'MFA needs different categories, not just two steps.'),
      task('au-phish', 'Resist phishing without a phone', 'Some staff have no work phone. Choose MFA that resists fake sign-in pages.', 'Think of cards and keys.', [{ label: 'Multifactor', path: 'auth.factorCount', gte: 2 }, { label: 'Includes a phishing-resistant method', path: 'auth.phishingResistant', eq: true }, { label: 'No phone needed', path: 'auth.needsPhone', eq: false }, { label: 'No SMS', path: 'auth.picked', excludes: 'sms' }], 'Smart cards and FIDO2 keys are bound to the genuine service.')
    ]
  }
];
