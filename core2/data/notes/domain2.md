# 2.1 Physical and logical security
## Physical security
Controls that stop someone reaching equipment or areas in person.

| Control | What it does |
|---|---|
| Bollards, fences | Stop vehicles and casual entry. |
| Access control vestibule | Two doors; the second opens only after the first closes, which defeats tailgating. |
| Badge reader, key fob, smart card, mobile digital key | Identify who may open a door and log it. |
| Door locks, equipment and cable locks | Slow theft. |
| Video surveillance, motion sensors, alarms | Detect and record. |
| Security guards, lighting | Deter and respond. |
| Magnetometer | Metal detector for screening. |

**Biometrics** use something you are: fingerprint, palm print, retina, face or voice.

## Logical security principles
- **Least privilege:** give only the access the job needs.
- **Zero Trust:** never trust a request just because of where it comes from; verify identity and device every time.
- **Access control list (ACL):** who may do what to a resource.
- **Just-in-time access:** elevated rights granted for a short window, then removed.
- **PAM** (privileged access management): vaults, controls and records administrator credentials.
- **IAM** (identity and access management) and **directory services:** central accounts and groups.
- **MDM:** manages and can wipe mobile devices. **DLP:** stops sensitive data leaving.
- **SSO:** one sign-in for many services. **SAML:** a standard that passes sign-in proof between an identity provider and a service.

## Multifactor authentication (MFA)
MFA combines **different** factor types: something you know (password, PIN), have (phone, token, card) or are (biometric).

| Method | Notes |
|---|---|
| Authenticator app (TOTP or push) | Strong and common. TOTP codes change every 30 seconds or so. |
| Hardware token or security key | Very strong; can resist phishing. |
| SMS or voice call | Better than nothing, but open to SIM swapping and interception. |
| Email code | Only as safe as the mailbox. |

## Exam traps
- Password plus PIN is **two of the same factor**, not MFA.
- A badge alone at a door does not stop someone walking in behind you; a vestibule does.
- SSO is convenient, but one stolen sign-in opens many doors, so pair it with MFA.

## Learn more
- [Four cybersecurity essentials (CISA)](https://www.cisa.gov/resources-tools/resources/four-cybersecurity-essentials-businesses)
- [Digital Identity Guidelines (NIST)](https://pages.nist.gov/800-63-4/sp800-63.html)

# 2.2 Windows security settings
## Built-in protection
- **Microsoft Defender Antivirus:** keep real-time protection on and definitions current. It steps aside when another antivirus is registered.
- **Windows Defender Firewall:** separate profiles for Domain, Private and Public networks. Allow by application or by port. Inbound connections are blocked unless a rule allows them.

## Users and groups
| Account | Meaning |
|---|---|
| Local account | Exists only on this PC. |
| Microsoft account | Online identity; can sync settings and store a recovery key. |
| Standard user | Daily use; cannot change system-wide settings without admin approval. |
| Administrator | Full control. |
| Guest | Very limited; disabled by default and best left that way. |
| Power Users | Legacy group kept for compatibility. |

**Sign-in options:** password, PIN, fingerprint, facial recognition, security key, SSO. A **Windows Hello** PIN is tied to that one device.

## NTFS and share permissions
| | NTFS permissions | Share permissions |
|---|---|---|
| Applies | Locally and over the network | Over the network only |
| Levels | Full control, Modify, Read and execute, List, Read, Write | Full Control, Change, Read |

- Within one type, permissions from all your groups **add up**, but an explicit **Deny** wins over an Allow.
- Over the network, compare the share result with the NTFS result and take the **more restrictive**.
- **Inheritance:** children receive the parent's permissions unless inheritance is disabled.
- A file **copied** takes the destination folder's permissions. A file **moved within the same NTFS volume** keeps its own.

Worked example: share gives Everyone *Read*; NTFS gives Sales *Modify*. A Sales user gets **Read** over the network, **Modify** when signed in locally.

## Elevation and encryption
- **Run as administrator** and **User Account Control (UAC)** require approval before system changes.
- **BitLocker:** encrypts whole volumes, normally unlocked by the TPM. **BitLocker To Go:** removable drives. Back up the recovery key.
- **EFS:** encrypts individual files for a particular user on NTFS.
- File **attributes:** read-only, hidden, system, archive, compressed, encrypted.

## Active Directory basics
- **Domain join** lets the PC use central accounts.
- **Organizational units (OUs)** hold users and computers so **Group Policy** can target them.
- **Security groups** grant access. **Login scripts**, **home folders** and **folder redirection** set up the user's environment.

## Exam traps
- Least privilege means day-to-day work on a standard account, even for technicians.
- EFS follows the *file and user*; BitLocker protects the *whole drive* when the PC is off.
- After a group membership change, the user must sign out and in again for it to apply.

## Learn more
- [BitLocker overview (Microsoft Learn)](https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/)

# 2.3 Wireless security and authentication
## Protocols and encryption
| Standard | Encryption | Verdict |
|---|---|---|
| WPA2 | AES (CCMP); TKIP allowed for old devices | Still acceptable with AES and a long passphrase. |
| WPA3 | AES based, with SAE key exchange for personal networks | Preferred. SAE resists offline password guessing. |
| TKIP | Older stopgap | Deprecated. Do not choose it. |

- **Personal** mode uses one shared passphrase.
- **Enterprise** mode (802.1X) authenticates each user against a server.

## Authentication servers
| Service | Transport | Typical use |
|---|---|---|
| RADIUS | UDP | Network access: Wi-Fi, VPN. Encrypts the password field only. |
| TACACS+ | TCP | Administering network devices; separates authentication, authorization and accounting and encrypts the whole body. |
| Kerberos | Tickets | Active Directory sign-in. Needs clocks closely in sync. |

**Multifactor** authentication can be layered on top, for example a certificate plus a password.

## Procedure: choose Wi-Fi security for an office
1. Use WPA3 Enterprise, or WPA2 Enterprise with AES, when a RADIUS server exists.
2. Otherwise use WPA3 Personal, or WPA2/WPA3 mixed mode for older clients.
3. Put guests on a separate isolated network.
4. Change the default router administrator password.

## Exam traps
- WEP and TKIP answers are wrong when "most secure" is asked.
- "Each employee uses their own username for Wi-Fi" points to Enterprise mode with RADIUS.
- Kerberos failures after a clock drifts are expected behaviour.

## Learn more
- [Securing your home Wi-Fi (CISA)](https://www.cisa.gov/audiences/high-risk-communities/projectupskill/module5)

# 2.4 Malware and protection tools
## Kinds of malware
| Type | Behaviour |
|---|---|
| Virus | Attaches to files and spreads when they run. |
| Trojan | Looks useful, hides something harmful. |
| Ransomware | Encrypts data and demands payment. |
| Spyware | Watches activity and sends it elsewhere. |
| Keylogger | Records keystrokes. |
| Rootkit | Hides deep in the OS to keep control and avoid detection. |
| Boot sector virus | Infects the startup code. |
| Cryptominer | Uses your CPU or GPU to mine currency. |
| Stalkerware | Secretly tracks a person through their device. |
| Fileless | Lives in memory and legitimate tools, leaving little on disk. |
| Adware / PUP | Unwanted adverts or bundled programs. |

## Tools and defences
| Tool | Purpose |
|---|---|
| Antivirus and anti-malware | Detect and remove known threats. |
| EDR | Watches endpoint behaviour, investigates and isolates. |
| MDR | A provider that monitors and responds for you. |
| XDR | Correlates signals across endpoints, email, network and cloud. |
| Email security gateway | Filters phishing and malicious attachments before delivery. |
| Software firewall | Limits connections in and out of a host. |
| Recovery console / environment | Repair from outside the running OS. |
| User education and anti-phishing training | Stops many attacks at the source. |
| OS reinstallation | The reliable answer when a system cannot be trusted. |

## Exam traps
- High CPU when idle plus loud fans suggests a **cryptominer**.
- A tool that reports nothing does not prove a clean system when a **rootkit** is suspected; scan from outside the OS.
- Paying ransomware does not guarantee recovery. Restore from known-good backups.

## Learn more
- [Phishing guidance: stopping the attack cycle (CISA)](https://www.cisa.gov/sites/default/files/2023-10/Phishing%20Guidance%20-%20Stopping%20the%20Attack%20Cycle%20at%20Phase%20One_508c.pdf)

# 2.5 Social engineering, threats and vulnerabilities
## Social engineering
| Attack | How it works |
|---|---|
| Phishing | Fake email that gets the victim to click, sign in or pay. |
| Spear phishing | Phishing aimed at a particular person or team. |
| Whaling | Phishing aimed at executives. |
| Vishing / smishing | Voice calls / text messages. |
| QR code phishing | A code that leads to a malicious site. |
| Shoulder surfing | Watching someone type or read. |
| Tailgating | Following an authorised person through a door. |
| Impersonation | Pretending to be IT, a vendor or a manager. |
| Dumpster diving | Recovering information from rubbish. |

## Threats
| Threat | Meaning |
|---|---|
| DoS / DDoS | Overwhelm a service from one source or many. |
| Evil twin | A rogue access point copying a real network name. |
| On-path attack | Attacker sits between two parties. |
| Spoofing | Faking an address or identity. |
| Zero-day | A flaw with no patch available yet. |
| Brute force / dictionary | Trying every combination / a list of likely words. |
| SQL injection | Malicious input changes a database query. |
| Cross-site scripting (XSS) | Malicious script runs in other users' browsers. |
| Business email compromise (BEC) | A trusted or imitated mailbox requests money or data. |
| Supply chain attack | Compromise arrives through a vendor or update. |
| Insider threat | Someone with legitimate access misuses it. |

## Vulnerabilities
Non-compliant systems, unpatched software, unprotected systems (no antivirus or firewall), end-of-life products and unmanaged **BYOD** devices.

## Procedure: a user reports a suspicious message
```flow
Do not click or reply
Report it with the approved button or process
Verify requests through a known channel
If clicked or credentials entered, escalate at once
Reset passwords and revoke sessions
Document
```

## Exam traps
- Urgency, secrecy and a changed bank account are the classic BEC signals. Verify by phone using a number you already have.
- A familiar display name proves nothing; check the actual address and link destination.
- Tailgating is stopped by physical controls and training, not by antivirus.

## Learn more
- [Recognize and report phishing (CISA)](https://www.cisa.gov/secure-our-world/recognize-and-report-phishing)
- [Phishing guidance (CISA)](https://www.cisa.gov/sites/default/files/2023-10/Phishing%20Guidance%20-%20Stopping%20the%20Attack%20Cycle%20at%20Phase%20One_508c.pdf)

# 2.6 SOHO malware removal procedure
## The order matters
```flow
Investigate and verify symptoms
Quarantine the infected system
Disable System Restore (Windows Home)
Remediate: update anti-malware, then scan and remove
Reimage or reinstall if required
Schedule scans and run updates
Enable System Restore and create a restore point
Educate the end user
```

## Why each step is there
- **Verify** first, so a driver fault is not treated as an infection.
- **Quarantine** (disconnect wired and wireless) stops spread and contact with the attacker.
- **Disable System Restore** so infected restore points are not kept or reused.
- **Update then scan.** Old definitions miss new threats. Use **Safe Mode** or a **preinstallation environment** (boot media) for stubborn infections.
- **Reimage** when trust cannot be restored, for example a rootkit.
- **Re-enable protection** and take a **clean** restore point.
- **Educate** to prevent a repeat.

## Practical notes
- Download cleanup tools on a clean computer and move them by read-only or freshly formatted media.
- Change passwords from a clean device, not from the infected one.

## Exam traps
- Creating a restore point **before** cleaning preserves the infection.
- Education comes **last** in the procedure, but it is not optional.
- If the question asks for the **first** action after confirming infection, it is quarantine.

## Learn more
- [Remove malware or unsafe software on Android (Google)](https://support.google.com/accounts/answer/9924802)
- [Windows recovery options (Microsoft Support)](https://support.microsoft.com/en-us/windows/experience/backup-recovery/recovery-options-in-windows)

# 2.7 Workstation hardening
## Protect data and firmware
- **Data-at-rest encryption** (BitLocker, FileVault) protects stolen drives.
- Set **BIOS/UEFI passwords** and control the boot order so no one boots other media.

## Passwords
Think about length, character types, uniqueness, complexity and expiration.

> **Exam versus current guidance:** exam questions often treat complexity and expiry as good practice. NIST SP 800-63B-4 now favours long passphrases (15 or more characters when a password is the only factor), screening against known-bad passwords, and no forced composition rules or routine expiry. Follow your organisation's policy, and recognise both ideas.

A **password manager** lets every account have a unique password.

## Accounts
- Restrict permissions and **log-in times**.
- **Disable the guest account**.
- **Lock out** after repeated failed attempts.
- Require a **screen lock** after idle time.
- Set **account expiration** for contractors.
- Change default administrator names and passwords.

## The system
- Disable **AutoRun / AutoPlay** so inserted media does not launch code.
- Disable **unused services**.
- Keep the OS and applications patched.

## End-user habits
Lock the screen when leaving (**Windows+L**), log off shared machines, secure laptops, and keep PII and passwords off desks and screens.

## Exam traps
- A screensaver without a password requirement secures nothing.
- Lockout policy defends against online guessing; it does not help if the password hash is stolen.
- Removing admin rights from daily accounts blocks a large share of malware damage.

## Learn more
- [Digital Identity Guidelines, authentication (NIST SP 800-63B-4)](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-63B-4.pdf)

# 2.8 Mobile device security
## Baseline settings
- **Device encryption** (usually on once a screen lock is set).
- **Screen locks:** face, fingerprint, PIN, pattern or swipe. Swipe gives no security.
- **Failed log-in restrictions:** delays or wipe after repeated failures.
- **Patching** of the OS and apps.
- **Antivirus / anti-malware** where appropriate, and **content filtering**.

## Loss and recovery
| Feature | Purpose |
|---|---|
| Locator app | Find the device on a map or make it ring. |
| Remote lock | Stop use. |
| Remote wipe | Erase data. |
| Remote backup | Restore data to a replacement. |

## Managing fleets
- **MDM** enforces rules and pushes **configuration profiles** (Wi-Fi, VPN, email, restrictions).
- **Corporate-owned:** the organisation controls the whole device.
- **BYOD:** personal device used for work; management usually separates and can remove only work data.

## Procedure: a phone with company mail is lost
1. Report it through the ticket or incident process.
2. Lock it and try to locate it.
3. Revoke sessions and change the account password.
4. Wipe (selective wipe for BYOD) according to policy.
5. Document, then restore the replacement from backup.

## Exam traps
- Remote wipe only helps if the device is enrolled or signed in **before** it goes missing.
- For BYOD, choose a **selective** wipe over a full wipe.

## Learn more
- [Google Play Protect (Google)](https://support.google.com/android/answer/2812853)

# 2.9 Data destruction and disposal
## Pick a method that matches the media and the next owner
| Method | Reusable afterwards? | Notes |
|---|---|---|
| Drilling, shredding, incineration | No | Physical destruction. |
| Degaussing | No for hard drives and tapes | Magnetic media only; does **nothing** to SSDs or flash. |
| Erasing / wiping (overwrite) | Yes | Suits hard drives. |
| Secure erase / cryptographic erase | Yes | The practical choice for SSDs and self-encrypting drives. |
| Low-level format | Yes | Factory-level process. |
| Standard (full) format | Yes | Not enough on its own for sensitive data. |
| Quick format / delete | Yes | Data is usually recoverable. |

## Outsourcing and compliance
- Use a vetted **third-party vendor** and obtain a **certificate of destruction** or recycling.
- Keep an asset record of serial numbers and method.
- Follow regulations on data protection and e-waste.

## Exam traps
- "Donate the laptops" means **wipe**, not shred.
- "SSD" plus "degauss" is a wrong answer.
- A recycling receipt is not the same as a certificate of destruction.

## Learn more
- [Guidelines for Media Sanitization (NIST SP 800-88r2)](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-88r2.pdf)

# 2.10 SOHO network security
## Router and access point checklist
| Setting | Action |
|---|---|
| Default administrator password | Change it first. |
| Firmware | Update it. |
| SSID | Change the default name; avoid personal details. |
| SSID broadcast | Hiding it is optional and is **not** real protection. |
| Wireless encryption | WPA3, or WPA2 with AES. |
| Guest network | Separate and isolated from internal devices. |
| Secure management | Use HTTPS; turn off remote (WAN) administration unless required. |
| UPnP | Disable so devices cannot open ports on their own. |
| Port forwarding / mapping | Only what is needed, to one internal address. |
| Screened subnet (DMZ) | Put internet-facing servers apart from the LAN. |
| IP filtering, content filtering | Restrict who can reach what. |
| Unused ports | Disable them. |
| Physical placement | Lock the device away; place access points to limit signal outside. |

## Procedure: harden a new router
```flow
Change admin password
Update firmware
Set SSID and WPA3/WPA2-AES
Disable UPnP and remote admin
Create guest network
Back up the configuration
```

## Exam traps
- The **first** step with a new router is changing the default credentials.
- MAC filtering and hidden SSIDs are easy to bypass.
- A consumer router's "DMZ host" setting exposes one device completely; that is not the same as a properly screened subnet.

## Learn more
- [Home network security (CISA)](https://www.cisa.gov/news-events/news/home-network-security)
- [Securing your home Wi-Fi (CISA)](https://www.cisa.gov/audiences/high-risk-communities/projectupskill/module5)

# 2.11 Browser security
## Safe software and extensions
- Download browsers and add-ons from the vendor or official store.
- Verify downloads by comparing a published **hash** (for example SHA-256): `certutil -hashfile file.iso SHA256`.
- Install few **extensions**, review their permissions and remove ones you do not use.
- **Patch** the browser promptly.

## Settings to know
| Setting | Effect |
|---|---|
| Pop-up blocker | Stops unwanted windows. |
| Clear browsing data and cache | Removes stored files, cookies and history; fixes many display problems. |
| Private browsing | Does not keep local history or cookies afterwards. It does **not** hide you from your employer, provider or websites. |
| Sign-in / data sync | Copies bookmarks and passwords between devices. |
| Password manager | Unique strong passwords per site. |
| Ad blocker | Reduces malicious adverts. |
| Proxy | Routes traffic through a server. |
| Secure DNS | Encrypts DNS lookups. |
| Site permissions | Control notifications, camera, microphone and location. |

## Certificates
A valid certificate means the connection is encrypted to the named site. It does **not** mean the site is honest. A certificate warning can mean an expired certificate, a wrong computer clock, interception or a fake site. Do not click through on sites that handle sign-ins or payments.

## Exam traps
- A sudden flood of "virus" notifications often comes from a website granted **notification permission**.
- A changed home page or search engine suggests a hijacking extension or PUP.
- The padlock icon alone does not prove a site is legitimate.

## Learn more
- [Remove unwanted ads, pop-ups and malware in Chrome (Google)](https://support.google.com/chrome/answer/2765944)
